import { CONTENT_COLLECTIONS, NAVIGATION_LIMITS } from "@/config/contentNavigation";
export type ContentSection = "story" | "films";
export interface NavigationItem { slug: string; title: string; tags: string[]; summary: string; publishedAtIso: string }
export interface ContentCollection { id: string; section: ContentSection; title: string; description: string; href: string; items: NavigationItem[] }
const normalize = (tag: string) => tag.normalize("NFKC").trim().toLowerCase();
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
/** 입력은 data/ 계층이 반환한 공개 목록뿐이다. 제목만 보고 새 시리즈를 추측하지 않는다. */
export function collectionsFor(section: ContentSection, published: readonly NavigationItem[]): ContentCollection[] {
  const unique = [...new Map(published.map(item => [item.slug, item])).values()];
  return CONTENT_COLLECTIONS.filter(c => c.section === section).flatMap(c => {
    let items: NavigationItem[];
    if ("slugs" in c) {
      items = c.slugs.flatMap(slug => unique.find(item => item.slug === slug) ?? []);
    } else {
      const episode = (item: NavigationItem) => Number(item.title.match(/EP\.?\s*(\d+)/i)?.[1]);
      items = unique.filter(item => item.tags.some(tag => normalize(tag) === normalize(c.tag)) && item.title.startsWith(c.title) && Number.isSafeInteger(episode(item)) && episode(item) > 0)
        .sort((a, b) => episode(a) - episode(b) || compare(a.slug, b.slug));
    }
    return items.length >= NAVIGATION_LIMITS.minimumCollection ? [{ id: c.id, section, title: c.title, description: c.description, href: `/${section}/series/${c.id}`, items }] : [];
  });
}
export function collectionFor(section: ContentSection, current: string, published: readonly NavigationItem[]) {
  return collectionsFor(section, published).find(c => c.items.some(i => i.slug === current));
}
export function collectionNeighbors(collection: ContentCollection, slug: string) {
  const index = collection.items.findIndex(item => item.slug === slug);
  return index < 0 ? {} : { previous: collection.items[index - 1], next: collection.items[index + 1] };
}
/** 동일 분야 안에서만 태그 교집합/합집합으로 비교한다. 최신순으로 무관한 글을 채우지 않는다. */
export function relatedItems(current: NavigationItem, published: readonly NavigationItem[], excluded: readonly string[] = []): NavigationItem[] {
  const tags = new Set(current.tags.map(normalize).filter(Boolean));
  if (!tags.size) return [];
  const excludedSet = new Set([current.slug, ...excluded]);
  return [...new Map(published.map(item => [item.slug, item])).values()].filter(item => !excludedSet.has(item.slug)).map(item => {
    const other = new Set(item.tags.map(normalize).filter(Boolean));
    const common = [...tags].filter(tag => other.has(tag)).length;
    return { item, score: common / new Set([...tags, ...other]).size };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score || compare(b.item.publishedAtIso, a.item.publishedAtIso) || compare(a.item.slug, b.item.slug)).slice(0, NAVIGATION_LIMITS.related).map(r => r.item);
}
