import { expect, test, vi } from "vitest";
import { auditOrigin, runSiteAudit } from "./audit";
import { parseAuditHtml, parseAuditSitemap } from "./html";
import { documentReport, addSiteChecks, compareDocuments, type PageObservation } from "./document";
import { parseDiagnosticReport } from "./report";
import { readAuditResource } from "./transport";
import { parseRobots } from "./robots";

const origin = "https://example.com";
const html = (path = "/", extra = "") => `<html lang="ko"><head><title>${path} 검색 제목</title><meta name="description" content="각 페이지 목적에 맞춰 작성한 충분한 길이의 검색 설명입니다. 프리다이빙과 영상 작품을 소개합니다."><link rel="canonical" href="${origin}${path}"></head><body><h1>제목</h1>${extra}</body></html>`;
const xml = (urls: string[]) => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url => `<url><loc>${url}</loc></url>`).join("")}</urlset>`;
function fixture(urls = [`${origin}/`, `${origin}/films`], override: Record<string, Response | (() => Response)> = {}) {
  const fetcher = vi.fn<typeof fetch>(async input => {
    const path = new URL(String(input)).pathname;
    const replacement = override[path];
    if (replacement) return typeof replacement === "function" ? replacement() : replacement;
    const text = path === "/robots.txt" ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml` : path === "/sitemap.xml" ? xml(urls) : html(path);
    const type = path === "/robots.txt" ? "text/plain" : path === "/sitemap.xml" ? "application/xml" : "text/html";
    return new Response(text, { headers: { "Content-Type": type } });
  });
  return { origin, indexing: true, snapshot: parseAuditHtml, sitemap: parseAuditSitemap, fetcher };
}
const check = (report: ReturnType<typeof documentReport>, id: string) => report.checks.find(c => c.ruleId === id)!;

test("large multilingual pages retain bounded facts and whole-document ALT checks", () => {
  const content = `${Array.from({ length: 120 }, () => `<h2>${"가".repeat(500)}</h2><img src="/${"a".repeat(2000)}" alt="${"나".repeat(1000)}">`).join("")}<img src="/missing-alt">`;
  const snapshot = parseAuditHtml(html("/", content));
  const report = documentReport(snapshot, { url: `${origin}/`, runId: "bounded", source: "server-html", indexing: true });
  expect(report.analysis?.page).toMatchObject({ imageCount: 121, imagesTruncated: true, headingsTruncated: true });
  expect(report.analysis?.page?.images).toHaveLength(20);
  expect(check(report, "image.alt").summary).toContain("누락 1개");
  expect(parseDiagnosticReport(JSON.stringify(report), origin)).toEqual(report);
});

test("full run emits validated per-page reports, explicit coverage and no private content", async () => {
  const opts = fixture();
  const result = await runSiteAudit(opts);
  expect(result.status).toBe("complete");
  expect(result.coverage).toMatchObject({ discovered: 2, attempted: 2, checked: 2, failed: 0, skipped: 0 });
  expect(new Set(result.diagnostics.map(r => `${r.toolId}:${r.runId}`)).size).toBe(3);
  for (const report of result.diagnostics) expect(parseDiagnosticReport(JSON.stringify(report), origin)).toEqual(report);
  expect(result.diagnostics[1]!.analysis?.page?.description).toContain("각 페이지 목적");
  expect(JSON.stringify(result)).not.toContain("<html");
  expect(result.notMeasured).toContain("actual-indexing");
  for (const [, options] of opts.fetcher.mock.calls) expect(options).toMatchObject({ redirect: "manual", credentials: "omit" });
});

test("collects series hubs from the sitemap and validates the resulting reports", async () => {
  const urls = [`${origin}/story/series/bohol-freediving`, `${origin}/films/series/brilliant-ordinary-days`];
  const result = await runSiteAudit(fixture(urls));
  expect(result.status).toBe("complete");
  expect(result.coverage).toMatchObject({ discovered: 2, eligible: 2, rejected: 0, checked: 2 });
  expect(result.diagnostics.slice(1).map(report => report.targetUrl)).toEqual(urls);
  expect(check(result.diagnostics[0]!, "sitemap.scope").outcome).toBe("pass");
  for (const report of result.diagnostics) expect(parseDiagnosticReport(JSON.stringify(report), origin)).toEqual(report);
});

test("rejects off-origin/private/credentialed/query sitemap URLs without requesting or echoing them", async () => {
  const bad = [`https://external.example/story/x`, `${origin}/admin`, `${origin}/api/auth`, `${origin}/films?token=PRIVATE_TOKEN`, `https://user:PRIVATE_TOKEN@example.com/`, `${origin}/story/%61`];
  const opts = fixture([`${origin}/`, ...bad]);
  const result = await runSiteAudit(opts);
  expect(result.status).toBe("partial");
  expect(result.coverage.rejected).toBe(bad.length);
  expect(opts.fetcher).toHaveBeenCalledTimes(3);
  expect(JSON.stringify(result)).not.toContain("PRIVATE_TOKEN");
});

test("deduplicates sitemap URLs and caps pages while preserving unknown overall uniqueness", async () => {
  const opts = fixture([`${origin}/`, `${origin}/`, `${origin}/films`, `${origin}/about`]);
  const result = await runSiteAudit({ ...opts, maxPages: 1 });
  expect(result.coverage).toMatchObject({ duplicates: 1, eligible: 3, planned: 1, attempted: 1, skipped: 2 });
  expect(result.status).toBe("partial");
  expect(result.diagnostics[1]!.checks.find(c => c.ruleId === "meta.title.duplicate")!.outcome).toBe("unknown");
  expect(opts.fetcher).toHaveBeenCalledTimes(3);
});

test.each(["<sitemapindex/>", "<urlset/>", "<urlset>", '<!DOCTYPE urlset SYSTEM "https://external.example/x"><urlset/>']) ("invalid/empty/index/DTD sitemap is failed and not followed: %s", async body => {
  const opts = fixture([], { "/sitemap.xml": new Response(body, { headers: { "Content-Type": "application/xml" } }) });
  const result = await runSiteAudit(opts);
  expect(result.status).toBe("failed");
  expect(result.coverage.checked).toBe(0);
  expect(opts.fetcher).toHaveBeenCalledTimes(2);
});

test.each([302, 404, 503])("HTTP %i does not become missing metadata or follow a redirect", async status => {
  const opts = fixture(undefined, { "/films": new Response("", { status, headers: { Location: "https://external.example/admin" } }) });
  const result = await runSiteAudit(opts);
  expect(result.status).toBe("partial");
  const page = result.diagnostics.find(r => r.targetUrl.endsWith("/films"))!;
  expect(check(page, "http.status").outcome).toBe("fail");
  expect(check(page, "document.read").outcome).toBe("unknown");
  expect(page.checks.some(c => c.ruleId === "meta.title")).toBe(false);
  expect(opts.fetcher).toHaveBeenCalledTimes(4);
});

test("network errors are unknown with no raw exception/secret leakage and later pages still run", async () => {
  const opts = fixture();
  const original = opts.fetcher.getMockImplementation()!;
  opts.fetcher.mockImplementation((input, init) => String(input).endsWith("/films") ? Promise.reject(new Error("token=PRIVATE_TOKEN")) : original(input, init));
  const result = await runSiteAudit(opts);
  expect(result.status).toBe("partial");
  expect(check(result.diagnostics[2]!, "http.status").outcome).toBe("unknown");
  expect(JSON.stringify(result)).not.toContain("PRIVATE_TOKEN");
});

test("X-Robots-Tag and multiple robots tags are honored; expected preview block passes", () => {
  const snapshot = parseAuditHtml(html("/", '<meta name="robots" content="index"><meta name="robots" content="noindex">'));
  expect(check(documentReport(snapshot, { url: `${origin}/`, source: "server-html", indexing: true, runId: "test" }), "indexing.directives").outcome).toBe("fail");
  expect(check(documentReport(parseAuditHtml(html()), { url: `${origin}/`, source: "server-html", indexing: false, xRobots: "noindex", runId: "test" }), "indexing.directives").outcome).toBe("pass");
});

test("H1 counts/description length are advice; empty alt is not a failure; malformed JSON does not hide other checks", () => {
  const snapshot = parseAuditHtml(html("/", '<h1>둘</h1><h3>건너뜀</h3><img alt=""><img><script type="application/ld+json">bad</script>'));
  const report = documentReport(snapshot, { url: `${origin}/`, source: "server-html", indexing: true, runId: "test" });
  expect(check(report, "heading.h1").outcome).toBe("warn");
  expect(check(report, "heading.hierarchy").outcome).toBe("warn");
  expect(check(report, "image.alt.meaning").outcome).toBe("unknown");
  expect(check(report, "image.alt").outcome).toBe("warn");
  expect(check(report, "schema.syntax").outcome).toBe("fail");
  expect(check(report, "meta.title").outcome).toBe("pass");
});

test("JSON-LD graph/type/author arrays and empty fields are checked without running scripts", () => {
  const data = { "@graph": [{ "@type": ["Article"], headline: "x", datePublished: "2026-11-29", author: [{ "@id": "#me" }] }, { "@type": "VideoObject", name: "x", thumbnailUrl: [], uploadDate: "2026-11-29" }] };
  const snapshot = parseAuditHtml(html("/", `<script>throw new Error('never execute')</script><script type="application/ld+json">${JSON.stringify(data)}</script>`));
  expect(snapshot.invalidJson).toBe(0);
  expect(snapshot.schemaMissing).toBe(1);
  expect(snapshot.unlinkedAuthors).toBe(0);
});
test("SSR/DOM comparison catches changed metadata even when both values are nonempty", () => {
  const server = parseAuditHtml(html());
  expect(compareDocuments(server, server, origin).outcome).toBe("pass");
  const comparison = compareDocuments(server, { ...server, title: "PRIVATE_CHANGED_TITLE" }, origin);
  expect(comparison.outcome).toBe("warn");
  expect(comparison.summary).toContain("title");
  expect(comparison.summary).not.toContain("PRIVATE_CHANGED_TITLE");
});

test("duplicates are reported on both pages and broken/unobserved internal links are distinguished", () => {
  const snapshot = parseAuditHtml(html("/", `<a href="/films">broken</a><a href="/about">unobserved</a><a href="https://external.example">external</a>`));
  const page = (path: string, status = 200): PageObservation => ({ snapshot, status, report: documentReport(snapshot, { url: origin + path, source: "rendered-dom", indexing: true, runId: path === "/" ? "one" : "two" }) });
  const pages = [page("/"), page("/films", 404)];
  addSiteChecks(pages, false);
  for (const item of pages) expect(check(item.report, "meta.title.duplicate").outcome).toBe("warn");
  expect(check(pages[0]!.report, "link.internal")).toMatchObject({ outcome: "warn", summary: expect.stringContaining("미검사 1개") });
});

test("robots groups do not leak agent-specific disallow; longest match and Allow tie win", () => {
  const robots = parseRobots("User-agent: Googlebot\nDisallow: /\nUser-agent: *\nDisallow: /films\nAllow: /films/open$\nDisallow: /films/open$");
  expect(robots.allowed("/")).toBe(true);
  expect(robots.allowed("/films/x")).toBe(false);
  expect(robots.allowed("/films/open")).toBe(true);
  expect(robots.allowed("/films/open/extra")).toBe(false);
  expect(robots.specificAgents).toBe(true);
});

test("robots partial-path blocking is detected for each page", async () => {
  const result = await runSiteAudit(fixture(undefined, { "/robots.txt": new Response(`User-agent: *\nDisallow: /films\nSitemap: ${origin}/sitemap.xml`, { headers: { "content-type": "text/plain" } }) }));
  expect(check(result.diagnostics[2]!, "robots.access").outcome).toBe("fail");
});
test("missing robots stays partial and unknown rather than allowed", async () => {
  const result = await runSiteAudit(fixture(undefined, { "/robots.txt": new Response("", { status: 503 }) }));
  expect(result.status).toBe("partial");
  expect(check(result.diagnostics[1]!, "robots.access").outcome).toBe("unknown");
});
test("total deadline leaves unvisited pages skipped, not checked", async () => {
  const opts = fixture();
  const original = opts.fetcher.getMockImplementation()!;
  opts.fetcher.mockImplementation(async (input, init) => {
    if (String(input) === `${origin}/`) await new Promise(resolve => setTimeout(resolve, 20));
    return original(input, init);
  });
  const result = await runSiteAudit({ ...opts, totalMs: 10 });
  expect(result.status).not.toBe("complete");
  expect(result.coverage.checked).toBe(0);
  expect(result.coverage.skipped).toBeGreaterThan(0);
  expect(opts.fetcher.mock.calls.some(([url]) => String(url) === `${origin}/films`)).toBe(false);
});
test("robots literal punctuation and wildcard suffix do not execute regex", () => {
  const rules = parseRobots("User-agent: *\nDisallow: /films/*/private$\nDisallow: /story/a.b");
  expect(rules.allowed("/films/x/private")).toBe(false);
  expect(rules.allowed("/films/x/private/extra")).toBe(true);
  expect(rules.allowed("/story/axb")).toBe(true);
  expect(rules.allowed("/story/a.b")).toBe(false);
});

test("stream size limit works without Content-Length and wrong MIME remains unknown", async () => {
  const fetcher = vi.fn<typeof fetch>(async () => new Response("x".repeat(40), { headers: { "content-type": "text/html" } }));
  expect((await readAuditResource(origin, "html", { fetcher, maxBytes: 20, signal: new AbortController().signal })).error).toBe("size");
  expect((await readAuditResource(origin, "xml", { fetcher, signal: new AbortController().signal })).error).toBe("content-type");
});

test("request timeout is bounded, unknown and does not retry", async () => {
  const fetcher = vi.fn<typeof fetch>((_input, init) => new Promise((_resolve, reject) => {
    init!.signal!.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
  }));
  expect((await readAuditResource(origin, "html", { fetcher, signal: new AbortController().signal, requestMs: 15 })).error).toBe("timeout");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

test("validates CLI origin and page cap before any request", async () => {
  for (const input of ["file:///tmp", "http://external.example", `${origin}/admin`, `${origin}?token=x`, "https://u:p@example.com"]) expect(() => auditOrigin(input)).toThrow();
  expect(auditOrigin("http://127.0.0.1:3100")).toBe("http://127.0.0.1:3100");
  const opts = fixture();
  await expect(runSiteAudit({ ...opts, maxPages: 101 })).rejects.toThrow();
  expect(opts.fetcher).not.toHaveBeenCalled();
});
