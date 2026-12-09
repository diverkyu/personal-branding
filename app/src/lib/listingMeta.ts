import { pageSeo, type SeoPagePath } from "@/config/pageSeo";
import { pageMeta } from "./seo";
import { parsePage, paginate } from "./paginate";
export type ListingProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export function listingMeta(path: SeoPagePath, total: number, search: Record<string, string | string[] | undefined>, size: number) {
  const tag = typeof search.tag === "string" ? search.tag : "";
  const requested = parsePage(typeof search.page === "string" ? search.page : null);
  const page = tag ? requested : paginate(Math.max(0, total - 1), requested, size).page;
  const query = new URLSearchParams();
  if (tag) query.set("tag", tag);
  if (page > 1) query.set("page", String(page));
  const suffix = query.size ? `?${query}` : "";
  const copy = pageSeo[path];
  return pageMeta(`${path}${suffix}`, { title: `${copy.title}${page > 1 ? ` · ${page}페이지` : ""}`, description: copy.description, ...(total === 0 || tag ? { robots: { index: false, follow: true } } : {}) });
}
