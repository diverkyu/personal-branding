import { Breadcrumb, SeriesNavigation, RelatedContent, navigationCopy } from "@/components/site/ContentNavigation";
import { collectionFor, relatedItems } from "@/content/relationships";
import { getSiteSettings } from "@/settings/read";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/site/JsonLd";
import { resolveSiteUrl } from "@/config/env";
import { usesEditorialDesign } from "@/config/editorial";
import { articleLd, breadcrumbLd } from "@/lib/structured";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { storyHref } from "@/components/site/mappers";
import { ContentBody } from "@/content/ContentBody";
import { articleOutline } from "@/content/outline";
import { Thumb } from "@/components/ui/Thumb";
import { getStory, getStoryNeighbors, listStories } from "@/data/stories";
import { formatDate } from "@/lib/format";
import pages from "../../pages.module.css";
import styles from "./page.module.css";
import { PAGE_AUTHORS, pageMeta } from "@/lib/seo";
import { AuthorByline } from "@/components/site/AuthorByline";

interface Props {
  params: Promise<{ slug: string }>;
}

/** 새로 발행된 글은 처음 열릴 때 만들어지고(dynamicParams), 발행·취소·삭제 때 캐시가 갱신된다. 최대 5분 안에는 반드시 새 내용을 읽는다 */
export const revalidate = 300;

export async function generateStaticParams() {
  return (await listStories()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const story = await getStory((await params).slug);
  return story ? pageMeta(`/story/${story.slug}`, {
    title: story.seoTitle || story.title, description: story.seoDescription || story.summary,
    authors: PAGE_AUTHORS,
    openGraph: { type: "article", publishedTime: story.publishedAtIso, modifiedTime: story.publishedAtIso, authors: ["/about"], ...(story.cover?.src ? { images: [{ url: story.cover.src, alt: story.cover.alt }] } : {}) },
  }) : {};
}

/** STORY 상세 (SCREEN-SPEC §5.4). 존재하지 않거나 비공개인 글은 404. 글 안에 투어·후기 광고를 넣지 않는다. */
export default async function StoryDetailPage({ params }: Props) {
  const story = await getStory((await params).slug);
  if (!story) notFound();
  const { newer, older } = await getStoryNeighbors(story.slug);
  const all = await listStories();
  const collection = collectionFor("story", story.slug, all);
  const related = relatedItems(story, all, [...(collection?.items.map(i => i.slug) ?? []), older?.slug ?? "", newer?.slug ?? ""]);
  const copy = navigationCopy(await getSiteSettings());
  const crumbs = [{ name: "Home", path: "/" }, { name: "Story", path: "/story" }, ...(collection ? [{ name: collection.title, path: collection.href }] : []), { name: story.title, path: `/story/${story.slug}` }];
  const origin = resolveSiteUrl(process.env).url.origin;
  const editorial = usesEditorialDesign(process.env);
  const media = new Map(story.media.map((item) => [item.id, item]));
  const first = story.doc.content[0];
  const coverRepeated = editorial && story.cover && first?.type === "image" && media.get(first.attrs.mediaId)?.url === story.cover.src;
  const doc = coverRepeated ? { ...story.doc, content: story.doc.content.slice(1) } : story.doc;
  const outline = editorial ? articleOutline(doc) : [];
  const headingIds = new Map(outline.map((entry) => [entry.index, entry.id]));

  return (
    <Section tone="light" sub className={styles.article}>
      <JsonLd data={articleLd(origin, story)} />
      <JsonLd data={breadcrumbLd(origin, crumbs)} />
      <Breadcrumb items={crumbs} />
      <div className={styles.heading}>
        {editorial ? <h1 className={styles.title}>{story.title}</h1> : null}
        {editorial && story.summary ? <p className={styles.deck}>{story.summary}</p> : null}
        <div className={styles.meta}>
          <time dateTime={story.publishedAt}>{formatDate(story.publishedAt)}</time>
          {story.tags.length > 0 ? <ul className={styles.tags} aria-label="태그">
            {story.tags.map((t) => (
              <li key={t}>
                <Link href={`/story?tag=${encodeURIComponent(t)}`}>#{t}</Link>
              </li>
            ))}
          </ul> : null}
        </div>
        {editorial ? null : <h1 className={styles.title}>{story.title}</h1>}
        <AuthorByline />
      </div>
      {editorial && story.cover ? <div className={styles.cover}>
        <Thumb height="clamp(210px, 42vw, 540px)" src={story.cover.src} alt={story.cover.alt} />
      </div> : null}
      <div className={styles.reading} data-outline={outline.length > 0 || undefined}>
        {outline.length > 0 ? <nav className={styles.outline} aria-label="본문 목차">
          <p>본문 목차</p>
          <ol>
            {outline.map((entry) => <li key={entry.id} data-level={entry.level}><a href={`#${entry.id}`}>{entry.title}</a></li>)}
          </ol>
        </nav> : null}
        <div className={pages.prose}>
          <ContentBody doc={doc} media={media} headingIds={headingIds} />
        </div>
      </div>
      <div className={styles.followup}>
        {story.questions.length > 0 ? (
          <details className={styles.questions}>
            <summary>이 글이 답하는 질문</summary>
            <ul>
              {story.questions.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </details>
        ) : null}
        {collection ? <SeriesNavigation collection={collection} current={story.slug} copy={copy} /> : (
          <nav className={styles.nav} aria-label="이전·다음 글">
            {older ? <TextLink href={storyHref(older)} surface="light" icon={null}>이전 글 · {older.title}</TextLink> : <span />}
            {newer ? <TextLink href={storyHref(newer)} surface="light" icon={null}>다음 글 · {newer.title}</TextLink> : null}
          </nav>
        )}
        <RelatedContent section="story" items={related} copy={copy} />
      </div>
    </Section>
  );
}
