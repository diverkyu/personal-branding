/** Bounded public facts only; never store HTML, cookies or arbitrary nested objects. */
export interface PageAnalysis {
  title: string; description: string; language: string; canonical: string; robots: string;
  headings: { level: number; text: string }[];
  images: { src: string; alt: string | null; width: number | null; height: number | null; loading: string }[];
  imageCount: number; headingsTruncated: boolean; imagesTruncated: boolean;
  links: { total: number; unique: number; truncated: boolean };
  sharing: { title: string; description: string; image: string };
  schemaTypes: string[];
}
export interface LabAnalysis {
  lcpMs: number | null; cls: number | null; tbtMs: number | null;
  measured: number; expected: number; context: string; version: string; browser: string; settings: string;
}
export interface AuditCoverage {
  status: "complete" | "partial" | "failed";
  scope: "sitemap" | "selected-pages";
  planned: number; checked: number; failed: number; skipped: number;
}
export interface Analysis { page?: PageAnalysis; lab?: LabAnalysis; coverage?: AuditCoverage }
const obj = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Invalid analysis object");
  return v as Record<string, unknown>;
};
const text = (v: unknown, max = 2000) => {
  if (typeof v !== "string" || v.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)) throw new Error("Invalid analysis text");
  return v;
};
const num = (v: unknown, max = 1_000_000) => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max) throw new Error("Invalid analysis number");
  return v;
};
const count = (v: unknown) => { const n = num(v); if (!Number.isInteger(n)) throw new Error("Invalid count"); return n; };
const bool = (v: unknown) => { if (typeof v !== "boolean") throw new Error("Invalid flag"); return v; };
const list = (v: unknown, max = 100): unknown[] => { if (!Array.isArray(v) || v.length > max) throw new Error("Invalid analysis list"); return v; };
/** Media URLs are displayed as text, not fetched; strip credentials/query/hash at collection. */
export function publicAsset(value: string, origin: string) {
  if (!value.trim()) return "";
  try {
    const url = new URL(value, origin);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return "";
    url.search = ""; url.hash = "";
    return url.href.slice(0, 2048);
  } catch { return ""; }
}
export function parseAnalysis(value: unknown): Analysis {
  const input = obj(value), result: Analysis = {};
  if (input.page !== undefined) {
    const p = obj(input.page), links = obj(p.links), share = obj(p.sharing);
    result.page = {
      title: text(p.title), description: text(p.description), language: text(p.language, 40), canonical: text(p.canonical), robots: text(p.robots),
      headings: list(p.headings).map(v => { const h = obj(v), level = count(h.level); if (level < 1 || level > 6) throw new Error("Invalid heading"); return { level, text: text(h.text, 500) }; }),
      images: list(p.images).map(v => { const i = obj(v); return { src: text(i.src, 2048), alt: i.alt === null ? null : text(i.alt, 1000), width: i.width === null ? null : num(i.width), height: i.height === null ? null : num(i.height), loading: text(i.loading, 40) }; }),
      imageCount: count(p.imageCount), headingsTruncated: bool(p.headingsTruncated), imagesTruncated: bool(p.imagesTruncated),
      links: { total: count(links.total), unique: count(links.unique), truncated: bool(links.truncated) },
      sharing: { title: text(share.title), description: text(share.description), image: text(share.image, 2048) },
      schemaTypes: list(p.schemaTypes, 50).map(v => text(v, 100)),
    };
  }
  if (input.lab !== undefined) {
    const p = obj(input.lab);
    result.lab = { lcpMs: p.lcpMs === null ? null : num(p.lcpMs), cls: p.cls === null ? null : num(p.cls), tbtMs: p.tbtMs === null ? null : num(p.tbtMs),
      measured: count(p.measured), expected: count(p.expected), context: text(p.context, 200), version: text(p.version, 100), browser: text(p.browser, 500), settings: text(p.settings, 2000) };
  }
  if (input.coverage !== undefined) {
    const p = obj(input.coverage);
    if (typeof p.status !== "string" || !["complete", "partial", "failed"].includes(p.status) || typeof p.scope !== "string" || !["sitemap", "selected-pages"].includes(p.scope)) throw new Error("Invalid coverage");
    const planned = count(p.planned), checked = count(p.checked), failed = count(p.failed), skipped = count(p.skipped);
    if (checked + failed + skipped !== planned || (p.status === "complete" && (failed || skipped || !checked)) || (p.status === "failed" && checked)) throw new Error("Inconsistent coverage");
    result.coverage = { status: p.status as AuditCoverage["status"], scope: p.scope as AuditCoverage["scope"], planned, checked, failed, skipped };
  }
  return result;
}
