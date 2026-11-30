import { publicReportUrl, type DiagnosticCheck, type DiagnosticReport } from "./report";
import { publicAsset, type PageAnalysis } from "./analysis";

export const RULE_SET_VERSION = "1.4.0";
export interface DocumentSnapshot {
  title: string; description: string; lang: string; h1: number; headingSkips: number;
  canonical: string[]; robots: string; og: Record<string, string>;
  missingAlt: number; emptyAlt: number; jsonBlocks: number; invalidJson: number;
  schemaMissing: number; unlinkedAuthors: number; links: string[]; linksTruncated: boolean;
  page?: PageAnalysis;
}

/** Standalone so Playwright can run the same extractor against the rendered document. */
export function snapshotDocument(doc: Document = document): DocumentSnapshot {
  const meta = (name: string) => Array.from(doc.querySelectorAll<HTMLMetaElement>(`meta[name="${name}"],meta[property="${name}"]`)).map(el => el.content).join(", ");
  let headingSkips = 0, previous = 0, invalidJson = 0, schemaMissing = 0, unlinkedAuthors = 0;
  for (const el of doc.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
    const level = Number(el.tagName[1]);
    if (previous && level > previous + 1) headingSkips++;
    previous = level;
  }
  const blocks = doc.querySelectorAll('script[type="application/ld+json"]');
  const schemaTypes = new Set<string>();
  const required: Record<string, string[]> = { Person: ["name", "url"], Article: ["headline", "datePublished", "author"], BlogPosting: ["headline", "datePublished", "author"], VideoObject: ["name", "thumbnailUrl", "uploadDate"], Event: ["name", "startDate", "location"] };
  for (const block of blocks) {
    try {
      const pending: unknown[] = [JSON.parse(block.textContent || "")];
      let visited = 0;
      while (pending.length) {
        if (++visited > 1000) { invalidJson++; break; }
        const value = pending.pop();
        if (Array.isArray(value)) { pending.push(...value); continue; }
        if (!value || typeof value !== "object") { invalidJson++; continue; }
        const entry = value as Record<string, unknown>;
        if (entry["@graph"]) pending.push(entry["@graph"]);
        const types = Array.isArray(entry["@type"]) ? entry["@type"] : [entry["@type"]];
        types.filter(t => typeof t === "string").forEach(t => schemaTypes.add(t.slice(0, 100)));
        for (const type of types) for (const field of required[String(type)] ?? []) {
          const fieldValue = entry[field];
          if (fieldValue == null || fieldValue === "" || (Array.isArray(fieldValue) && !fieldValue.length)) schemaMissing++;
        }
        const authors = Array.isArray(entry.author) ? entry.author : entry.author ? [entry.author] : [];
        for (const author of authors) if (!author || typeof author !== "object" || !("url" in author || "@id" in author)) unlinkedAuthors++;
      }
    } catch { invalidJson++; }
  }
  const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>("a[href]"));
  const headings = Array.from(doc.querySelectorAll("h1,h2,h3,h4,h5,h6"));
  const images = Array.from(doc.querySelectorAll("img"));
  const plain = (value: string, max = 500) => value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
  const dimension = (value: string | null) => value && /^\d+$/.test(value) && Number(value) <= 1_000_000 ? Number(value) : null;
  return {
    title: doc.title.trim(), description: meta("description").trim(), lang: doc.documentElement.lang,
    h1: doc.querySelectorAll("h1").length, headingSkips,
    canonical: Array.from(doc.querySelectorAll('link[rel="canonical"]')).map(el => el.getAttribute("href") || ""),
    robots: meta("robots"), og: Object.fromEntries(["title", "description", "url", "site_name", "locale", "image"].map(k => [k, meta(`og:${k}`)])),
    missingAlt: doc.querySelectorAll("img:not([alt])").length, emptyAlt: doc.querySelectorAll('img[alt=""]').length,
    jsonBlocks: blocks.length, invalidJson, schemaMissing, unlinkedAuthors,
    links: links.slice(0, 2000).map(el => el.getAttribute("href") || ""), linksTruncated: links.length > 2000,
    page: {
      title: plain(doc.title), description: plain(meta("description")), language: plain(doc.documentElement.lang, 40), canonical: plain(doc.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? ""), robots: plain(meta("robots")),
      headings: headings.slice(0, 40).map(el => ({ level: Number(el.tagName[1]), text: plain(el.textContent ?? "", 200) })),
      images: images.slice(0, 20).map(el => ({ src: plain(el.getAttribute("src") ?? "", 2048), alt: el.hasAttribute("alt") ? plain(el.getAttribute("alt") ?? "", 200) : null, width: dimension(el.getAttribute("width")), height: dimension(el.getAttribute("height")), loading: plain(el.getAttribute("loading") ?? "미지정", 40) })),
      imageCount: images.length, headingsTruncated: headings.length > 40, imagesTruncated: images.length > 20,
      links: { total: links.length, unique: new Set(links.map(el => el.getAttribute("href"))).size, truncated: links.length > 2000 },
      sharing: { title: plain(meta("og:title")), description: plain(meta("og:description")), image: plain(meta("og:image"), 2048) }, schemaTypes: [...schemaTypes].sort().slice(0, 50),
    },
  };
}

export function documentChecks(snapshot: DocumentSnapshot, url: string, indexing: boolean, xRobots = ""): DiagnosticCheck[] {
  const checks: DiagnosticCheck[] = [];
  const add = (ruleId: string, outcome: DiagnosticCheck["outcome"], summary: string) => checks.push({ ruleId, outcome, summary, evidenceUrl: url });
  const check = (id: string, ok: boolean, summary: string, level: "fail" | "warn" = "fail") => add(id, ok ? "pass" : level, summary);
  check("document.language", snapshot.lang === "ko", "한국어 문서 lang=ko 확인", "warn");
  check("heading.h1", snapshot.h1 === 1, `H1 ${snapshot.h1}개. 권장 구조 확인이며 개수만으로 색인 실패를 판단하지 않음`, "warn");
  check("heading.hierarchy", !snapshot.headingSkips, `제목 단계 건너뜀 ${snapshot.headingSkips}개`, "warn");
  check("meta.title", !!snapshot.title, "검색 제목 존재 확인");
  check("meta.description", !!snapshot.description, "검색 설명 존재 확인");
  check("meta.description.length", snapshot.description.length >= 40 && snapshot.description.length <= 160, `설명 ${snapshot.description.length}자. 40~160자는 편집 권장 범위`, "warn");
  let canonicalMatches = false;
  try { canonicalMatches = snapshot.canonical.length === 1 && new URL(snapshot.canonical[0]!, url).href === url; } catch { /* Invalid canonical becomes an explicit failed check. */ }
  check("link.canonical", canonicalMatches, "canonical 1개와 검사 대상 URL 일치 확인");
  const blocked = /\bnoindex\b|\bnone\b/i.test(`${snapshot.robots},${xRobots}`);
  check("indexing.directives", indexing ? !blocked : blocked, `robots meta와 X-Robots-Tag 기준 기대 색인 ${indexing ? "허용" : "차단"}. 실제 색인 여부는 별도`);
  for (const name of ["title", "description", "url", "site_name", "locale", "image"]) check(`meta.og.${name}`, !!snapshot.og[name], `og:${name} 존재 확인`, "warn");
  check("image.alt", !snapshot.missingAlt, `alt 속성 누락 ${snapshot.missingAlt}개`, "warn");
  add("image.alt.meaning", "unknown", `빈 alt ${snapshot.emptyAlt}개. 장식·중복 이미지일 수 있으며 의미 적합성은 수동 확인`);
  check("schema.syntax", !snapshot.invalidJson, `JSON-LD ${snapshot.jsonBlocks}블록, 파싱/구조 오류 ${snapshot.invalidJson}개`);
  add("schema.fields", snapshot.jsonBlocks ? snapshot.schemaMissing ? "warn" : "pass" : "unknown", `선택된 구조화 데이터의 기본 필드 누락 ${snapshot.schemaMissing}개. 전체 Schema 검증·리치 결과 자격 검사는 아님`);
  check("schema.author", !snapshot.unlinkedAuthors, `프로필 연결 없는 작성자 ${snapshot.unlinkedAuthors}개`, "warn");
  add("schema.visible-content", "unknown", "구조화 데이터와 실제 콘텐츠 의미 일치는 수동 검토 필요");
  return checks;
}

export function documentReport(snapshot: DocumentSnapshot, options: { url: string; runId: string; source: "server-html" | "rendered-dom"; indexing: boolean; checkedAt?: string; xRobots?: string }): DiagnosticReport {
  const page = snapshot.page;
  return { schemaVersion: 2, toolId: `site-seo-${options.source}`, runId: options.runId, checkedAt: options.checkedAt ?? new Date().toISOString(), targetUrl: options.url, source: options.source, ruleSetVersion: RULE_SET_VERSION, checks: documentChecks(snapshot, options.url, options.indexing, options.xRobots),
    ...(page ? { analysis: { page: { ...page, images: page.images.map(i => ({ ...i, src: publicAsset(i.src, options.url) })), sharing: { ...page.sharing, image: publicAsset(page.sharing.image, options.url) } } } } : {}),
  };
}

export interface PageObservation { report: DiagnosticReport; snapshot: DocumentSnapshot | null; status: number | null }
export function compareDocuments(server: DocumentSnapshot, rendered: DocumentSnapshot, url: string): DiagnosticCheck {
  const fields = ["title", "description", "lang", "canonical", "robots", "og", "h1", "headingSkips", "missingAlt", "emptyAlt", "jsonBlocks", "invalidJson", "schemaMissing", "unlinkedAuthors"] as const;
  const changed = fields.filter(field => JSON.stringify(server[field]) !== JSON.stringify(rendered[field]));
  return { ruleId: "render.comparison", outcome: changed.length ? "warn" : "pass", summary: `서버 HTML과 렌더링 DOM의 검색 정보 차이 ${changed.length}개${changed.length ? ` (${changed.join(", ")})` : ""}. 전체 본문·이미지 의미 비교는 아님`, evidenceUrl: url };
}
/** Uses only observed sitemap pages; links never expand the network crawl. */
export function addSiteChecks(pages: PageObservation[], complete: boolean) {
  const observed = new Map(pages.map(page => [page.report.targetUrl, page]));
  for (const page of pages) {
    const { snapshot, report } = page;
    if (!snapshot) continue;
    for (const field of ["title", "description"] as const) {
      const duplicates = snapshot[field] ? pages.filter(other => other !== page && other.snapshot?.[field] === snapshot[field]).length : 0;
      report.checks.push({ ruleId: `meta.${field}.duplicate`, outcome: duplicates ? "warn" : complete && snapshot[field] ? "pass" : "unknown", summary: `검사된 페이지 중 동일 ${field} ${duplicates}개. ${complete ? "사이트맵 범위 검사" : "부분 검사이므로 전체 중복 여부 미확인"}`, evidenceUrl: report.targetUrl });
    }
    let broken = 0, unknown = snapshot.linksTruncated ? 1 : 0;
    for (const href of new Set(snapshot.links)) {
      try {
        const target = new URL(href, report.targetUrl);
        if (target.origin !== new URL(report.targetUrl).origin || target.search) continue;
        target.hash = "";
        const url = publicReportUrl(target.href, report.targetUrl);
        const linked = observed.get(url);
        if (!linked || linked.status === null) unknown++;
        else if (linked.status !== 200) broken++;
      } catch { /* Non-public, mail and malformed links do not become crawl targets. */ }
    }
    report.checks.push({ ruleId: "link.internal", outcome: broken ? "warn" : unknown ? "unknown" : "pass", summary: `관측된 내부 링크 비정상 응답 ${broken}개, 미검사 ${unknown}개. 링크 추가 수집·고립 페이지 확정은 하지 않음`, evidenceUrl: report.targetUrl });
  }
}
