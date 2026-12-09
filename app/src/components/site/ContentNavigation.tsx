import Link from "next/link";
import { TextLink } from "@/components/ui/TextLink";
import { PHILIPPINES_REFERENCE, NAVIGATION_COPY } from "@/config/contentNavigation";
import { collectionNeighbors, type ContentCollection, type ContentSection, type NavigationItem } from "@/content/relationships";
import styles from "./ContentNavigation.module.css";
export type NavigationCopy = Record<string, string>;
export const navigationDefaults = NAVIGATION_COPY;
export function navigationCopy(settings: Record<string, string>): NavigationCopy {
  return Object.fromEntries(Object.entries(navigationDefaults).map(([key, value]) => [key, settings[`navigation.${key}`] || value]));
}
export function Breadcrumb({ items }: { items: { name: string; path: string }[] }) {
  return <nav aria-label="현재 위치"><ol className={styles.crumbs}>{items.map((item, i) => <li key={item.path}>{i === items.length - 1 ? <span aria-current="page">{item.name}</span> : <Link href={item.path}>{item.name}</Link>}</li>)}</ol></nav>;
}
export function CollectionLinks({ collections }: { collections: ContentCollection[] }) {
  if (!collections.length) return null;
  return <nav aria-label="주제별 모아보기" className={styles.panel}><ul className={styles.list}>{collections.map(c => <li key={c.href}><Link href={c.href}>{c.title} · {c.items.length}편 모아보기</Link></li>)}</ul></nav>;
}
export function SeriesNavigation({ collection, current, copy = navigationDefaults }: { collection: ContentCollection; current: string; copy?: NavigationCopy }) {
  const { previous, next } = collectionNeighbors(collection, current);
  return <div className={styles.panel}>
    <details open><summary>{copy.series} · {collection.title}</summary>
      <Link href={collection.href}>{collection.title} 전체 보기</Link>
      <ol className={styles.list}>{collection.items.map(item => <li key={item.slug}>{item.slug === current ? <span aria-current="page">{item.title}</span> : <Link href={`/${collection.section}/${item.slug}`}>{item.title}</Link>}</li>)}</ol>
    </details>
    <nav className={styles.neighbors} aria-label="시리즈 이전·다음">{previous ? <Link href={`/${collection.section}/${previous.slug}`}>{copy.previous} · {previous.title}</Link> : <span />}{next ? <Link href={`/${collection.section}/${next.slug}`}>{copy.next} · {next.title}</Link> : null}</nav>
  </div>;
}
export function RelatedContent({ items, section, copy = navigationDefaults }: { items: NavigationItem[]; section: ContentSection; copy?: NavigationCopy }) {
  if (!items.length) return null;
  return <section className={styles.panel} aria-label={copy.related}><h2>{copy.related}</h2><ul className={styles.list}>{items.map(item => <li key={item.slug}><Link href={`/${section}/${item.slug}`}>{item.title}</Link>{item.summary ? <p>{item.summary}</p> : null}</li>)}</ul></section>;
}
export function TravelReference({ copy = navigationDefaults }: { copy?: NavigationCopy }) {
  return <aside className={styles.panel} aria-label={copy.references}><h2>{copy.references}</h2><p>{PHILIPPINES_REFERENCE.description}</p><TextLink href={PHILIPPINES_REFERENCE.href} surface="light">{PHILIPPINES_REFERENCE.title}</TextLink></aside>;
}
