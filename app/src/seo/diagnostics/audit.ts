import { randomUUID } from "node:crypto";
import { addSiteChecks, documentReport, RULE_SET_VERSION, type DocumentSnapshot, type PageObservation } from "./document";
import { parseDiagnosticReport, publicReportUrl, type DiagnosticReport } from "./report";
import { AUDIT_LIMITS, readAuditResource } from "./transport";
import { parseRobots } from "./robots";

export function auditOrigin(input: string) {
  const url = new URL(input);
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) throw new Error("Audit target must be a public origin without credentials, query or path");
  publicReportUrl(url.href, url.origin);
  return url.origin;
}
export function sitemapUrls(doc: Document): string[] {
  if (doc.querySelector("parsererror") || doc.documentElement.localName !== "urlset") throw new Error("Unsupported sitemap; expected urlset");
  return Array.from(doc.querySelectorAll("url > loc")).map(el => el.textContent?.trim() ?? "");
}
interface Options {
  origin: string; indexing: boolean; maxPages?: number; environment?: string;
  snapshot: (html: string) => DocumentSnapshot; sitemap: (xml: string) => string[];
  fetcher?: typeof fetch; totalMs?: number; requestMs?: number;
}

export async function runSiteAudit(options: Options) {
  const origin = auditOrigin(options.origin), root = `${origin}/`;
  const maxPages = options.maxPages ?? AUDIT_LIMITS.pages;
  if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > AUDIT_LIMITS.pages) throw new Error("maxPages must be 1..100");
  const runId = randomUUID(), startedAt = new Date().toISOString();
  const signal = AbortSignal.timeout(options.totalMs ?? AUDIT_LIMITS.totalMs);
  const read = (path: string, kind: "html" | "xml" | "robots") => readAuditResource(path, kind, { signal, fetcher: options.fetcher, requestMs: options.requestMs });
  const discovery: DiagnosticReport = { schemaVersion: 1, toolId: "site-seo-discovery", runId: `${runId}:discovery`, checkedAt: startedAt, source: "server-html", ruleSetVersion: RULE_SET_VERSION, targetUrl: root, checks: [] };
  const discoveryCheck = (ruleId: string, outcome: "pass" | "warn" | "fail" | "unknown", summary: string) => discovery.checks.push({ ruleId, outcome, summary, evidenceUrl: root });
  const robotsResult = await read(`${origin}/robots.txt`, "robots");
  const robots = robotsResult.text === null ? null : parseRobots(robotsResult.text);
  discoveryCheck("robots.read", robots ? "pass" : "unknown", robots ? "robots.txt 읽음. 일반 User-agent:* 그룹 기준" : `robots.txt 관측 불가 (${robotsResult.error}); 허용으로 추정하지 않음`);
  discoveryCheck("robots.sitemap", robots ? !options.indexing || robots.sitemaps.includes(`${origin}/sitemap.xml`) ? "pass" : "warn" : "unknown", "기대 검색 허용 시 운영 sitemap 선언 확인");
  discoveryCheck("robots.engine-groups", "unknown", robots?.specificAgents ? "특정 검색 로봇 그룹 존재. 엔진별 우선순위는 공식 도구에서 추가 확인" : "엔진별 실제 크롤링·색인은 별도 확인");
  const xml = await read(`${origin}/sitemap.xml`, "xml");
  let candidates: string[] = [], sitemapValid = false;
  if (xml.text !== null) {
    try {
      if (/<!DOCTYPE/i.test(xml.text)) throw new Error("DTD not allowed");
      candidates = options.sitemap(xml.text);
      sitemapValid = candidates.length > 0;
    } catch { sitemapValid = false; }
  }
  discoveryCheck("sitemap.read", sitemapValid ? "pass" : "unknown", sitemapValid ? `sitemap urlset ${candidates.length}행 읽음` : "사이트맵 읽기/파싱 실패 또는 비어 있음. 재귀 사이트맵 수집은 지원하지 않음");
  const unique = new Set<string>();
  let rejected = 0, duplicates = 0;
  for (const value of candidates) {
    try {
      const url = publicReportUrl(value, origin);
      if (unique.has(url)) duplicates++; else unique.add(url);
    } catch { rejected++; }
  }
  discoveryCheck("sitemap.scope", rejected ? "fail" : sitemapValid ? "pass" : "unknown", `허용된 공개 경로 밖 주소 ${rejected}개 거부. 원문 주소는 저장·요청하지 않음`);
  discoveryCheck("sitemap.duplicate", duplicates ? "warn" : sitemapValid ? "pass" : "unknown", `중복 URL ${duplicates}개, 한 번만 검사`);
  const selected = [...unique].slice(0, maxPages), pages: PageObservation[] = [];
  for (const [index, url] of selected.entries()) {
    if (signal.aborted) break;
    const result = await read(url, "html");
    let snapshot: DocumentSnapshot | null = null;
    if (result.text !== null) {
      try { snapshot = options.snapshot(result.text); } catch { /* Recorded below as an unavailable observation. */ }
    }
    const report: DiagnosticReport = snapshot ? documentReport(snapshot, { url, runId: `${runId}:${index}`, source: "server-html", indexing: options.indexing, xRobots: result.xRobots }) : {
      schemaVersion: 1, toolId: "site-seo-server-html", runId: `${runId}:${index}`, checkedAt: new Date().toISOString(), targetUrl: url, source: "server-html", ruleSetVersion: RULE_SET_VERSION, checks: [],
    };
    report.checks.unshift({ ruleId: "http.status", outcome: result.status === null ? "unknown" : result.status === 200 ? "pass" : "fail", summary: result.status === null ? "HTTP 응답 미확인" : `HTTP ${result.status}. 리디렉션은 따라가지 않음`, evidenceUrl: url });
    report.checks.push({ ruleId: "document.read", outcome: snapshot ? "pass" : "unknown", summary: snapshot ? "서버 HTML 파싱 완료. 페이지 스크립트 실행 없음" : `본문 관측 불가 (${result.error ?? "parse"}). 메타데이터가 없다고 판단하지 않음`, evidenceUrl: url });
    report.checks.push({ ruleId: "robots.access", outcome: robots ? robots.allowed(new URL(url).pathname) === options.indexing ? "pass" : "fail" : "unknown", summary: `일반 크롤러 robots 규칙과 기대 ${options.indexing ? "허용" : "차단"} 비교. 예고된 preview 차단은 오류 아님`, evidenceUrl: url });
    report.checks.push({ ruleId: "render.comparison", outcome: "unknown", summary: "서버 HTML 검사. 렌더링 DOM·모바일 성능·실사용자 지표는 별도 검사", evidenceUrl: url });
    pages.push({ report, snapshot, status: result.status });
  }
  const checked = pages.filter(page => page.snapshot).length;
  const coverage = { discovered: candidates.length, eligible: unique.size, rejected, duplicates, planned: selected.length, attempted: pages.length, checked, failed: pages.length - checked, skipped: unique.size - pages.length };
  const status = !checked ? "failed" : sitemapValid && robots && !rejected && !coverage.failed && !coverage.skipped ? "complete" : "partial";
  addSiteChecks(pages, status === "complete");
  const diagnostics = [discovery, ...pages.map(page => page.report)].map(report => parseDiagnosticReport(JSON.stringify({ ...report, schemaVersion: 2,
    analysis: { ...report.analysis, coverage: { status, scope: "sitemap", planned: unique.size, checked, failed: coverage.failed, skipped: coverage.skipped } },
  }), origin));
  return {
    schemaVersion: 1, runId, ruleSetVersion: RULE_SET_VERSION, source: "server-html", environment: options.environment ?? "operator-cli", targetOrigin: origin,
    startedAt, finishedAt: new Date().toISOString(), status, expectedIndexing: options.indexing, coverage,
    limits: { ...AUDIT_LIMITS, pages: maxPages },
    notMeasured: ["rendered-dom", "mobile-layout", "lighthouse", "field-core-web-vitals", "actual-indexing", "orphan-pages", "external-resources"],
    diagnostics,
  };
}
