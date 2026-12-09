import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listCollections } from "@/data/collections";
import type { ContentSection } from "@/content/relationships";
import { pageMeta } from "@/lib/seo";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { JsonLd } from "./JsonLd";
import { breadcrumbLd } from "@/lib/structured";
import { resolveSiteUrl } from "@/config/env";
import { Breadcrumb, TravelReference, navigationCopy } from "./ContentNavigation";
import { getSiteSettings } from "@/settings/read";
import styles from "./ContentNavigation.module.css";
export async function collectionMeta(section: ContentSection, slug: string): Promise<Metadata> {
  const c = (await listCollections(section)).find(c => c.id === slug);
  return c ? pageMeta(c.href, { title: c.title, description: c.description }) : { robots: { index: false, follow: false } };
}
export async function CollectionPage({ section, slug }: { section: ContentSection; slug: string }) {
  const c = (await listCollections(section)).find(c => c.id === slug);
  if (!c) notFound();
  const crumbs = [{ name: "Home", path: "/" }, { name: section === "story" ? "Story" : "Films", path: `/${section}` }, { name: c.title, path: c.href }];
  const copy = navigationCopy(await getSiteSettings());
  return <Section tone="light" sub><JsonLd data={breadcrumbLd(resolveSiteUrl(process.env).url.origin, crumbs)} /><Breadcrumb items={crumbs} /><SectionHeader as="h1" size="h1" surface="light" title={c.title} description={c.description} />
    <ol className={styles.list}>{c.items.map(item => <li key={item.slug}><Link href={`/${section}/${item.slug}`}>{item.title}</Link>{item.summary ? <p>{item.summary}</p> : null}</li>)}</ol>
    {section === "story" && c.id === "bohol-freediving" ? <TravelReference copy={copy} /> : null}
  </Section>;
}
