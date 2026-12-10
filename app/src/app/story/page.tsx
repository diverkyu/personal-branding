import { connection } from "next/server";
import { Breadcrumb, CollectionLinks } from "@/components/site/ContentNavigation";
import { collectionsFor } from "@/content/relationships";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FilteredList, type FilteredItem } from "@/components/site/FilteredList";
import { StoryCard } from "@/components/site/StoryCard";
import { storyCard } from "@/components/site/mappers";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { listStories, listStoryTags } from "@/data/stories";
import pages from "../pages.module.css";
import { listingMeta, type ListingProps } from "@/lib/listingMeta";
import { getSiteSettings } from "@/settings/read";
import { STORY_SUBTITLE_DEFAULT } from "@/settings/registry";
import { usesEditorialDesign } from "@/config/editorial";

/** 한 페이지에 보이는 글 수 (큰 카드 제외, SCREEN-SPEC STORY-05 제안값) */
const STORY_PAGE_SIZE = 9;

export async function generateMetadata({ searchParams }: ListingProps): Promise<Metadata> {
  return listingMeta("/story", (await listStories()).length, await searchParams, STORY_PAGE_SIZE);
}

/** 발행·취소·삭제 때 바로 갱신되고, 예약 시각은 최대 5분 안에 반영된다 */
export const revalidate = 300;

/** STORY 목록 (SCREEN-SPEC §5.3). 최신 글은 큰 카드, 나머지는 격자. 태그 필터는 URL(?tag=)에 남는다. */
export default async function StoryPage() {
  await connection(); // useSearchParams 목록도 초기 HTML에 렌더링한다. 데이터 캐시는 유지.
  const settings = await getSiteSettings();
  const editorial = usesEditorialDesign(process.env);
  const stories = await listStories();
  const tags = await listStoryTags();
  const items: FilteredItem[] = stories.map((s, i) => ({
    id: s.slug,
    values: s.tags,
    wide: i === 0,
    node: <StoryCard {...storyCard(s)} surface={i === 0 ? "dark" : "light"} featured={i === 0} headingLevel={2} />,
  }));

  return (
    <>
      <Section tone="light" sub className={pages.editorialListing}>
        {editorial ? <Breadcrumb items={[{ name: "Home", path: "/" }, { name: "Story", path: "/story" }]} /> : null}
        <SectionHeader
          surface="light"
          as="h1"
          size="h1"
          title={
            <>
              한 호흡 사이에
              <br />
              떠오른 생각들.
            </>
          }
          description={settings["story.subtitle"] ?? STORY_SUBTITLE_DEFAULT}
        />
        <CollectionLinks collections={collectionsFor("story", stories)} />
        <div className={pages.after}>
        {stories.length > 0 ? (
          <Suspense fallback={null}>
            <FilteredList
              label="스토리 태그"
              param="tag"
              options={tags.map((t) => ({ value: t, label: t }))}
              items={items}
              surface="light"
              listClassName={pages.grid4}
              pagination={{ mode: "pages", size: STORY_PAGE_SIZE }}
              empty={<p className={pages.emptyLight}>이 태그의 글이 없습니다.</p>}
            />
          </Suspense>
        ) : (
          <p className={pages.emptyLight}>아직 올린 글이 없습니다. 곧 첫 이야기를 올리겠습니다.</p>
        )}
        </div>
      </Section>
    </>
  );
}
