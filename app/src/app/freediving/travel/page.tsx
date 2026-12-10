import { connection } from "next/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FreedivingTabs } from "@/components/site/FreedivingTabs";
import { Breadcrumb } from "@/components/site/ContentNavigation";
import { usesEditorialDesign } from "@/config/editorial";
import { TravelList } from "@/components/site/TravelList";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TextLink } from "@/components/ui/TextLink";
import { travelConfig, travelCopy } from "@/config/travel";
import { listTravel } from "@/data/travel";
import { isStaleCheck, levelsOf, regionsOf } from "@/data/travelQueries";
import { kstDate } from "@/data/storyQueries";
import { getSiteSettings } from "@/settings/read";
import pages from "../../pages.module.css";
import { sectionMeta } from "@/lib/seo";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  return sectionMeta("/freediving/travel", (await listTravel()).length);
}

/** 발행·취소·삭제 때 바로 갱신되고, 예약 시각은 최대 5분 안에 반영된다 */
export const revalidate = 300;

/**
 * TRAVEL 목록 (SCREEN-SPEC §5.16). 지역·난이도 필터는 URL(?region=, ?level=)에 남는다.
 * 공개된 글이 없으면 설정의 준비 문구를 보여 준다 (TRAVEL-09).
 */
export default async function TravelPage() {
  await connection();
  const travel = await listTravel();
  const settings = await getSiteSettings();
  const copy = travelCopy(settings);
  const editorial = usesEditorialDesign(process.env);
  const today = kstDate(new Date());
  const items = travel.map((t) => ({
    id: t.slug,
    href: `/freediving/travel/${t.slug}`,
    title: t.title,
    summary: t.summary || undefined,
    region: t.region,
    place: t.place,
    season: t.season,
    level: t.level,
    checkedAt: t.checkedAt,
    stale: isStaleCheck(t.checkedAt, today, travelConfig.staleMonths) === true,
  }));
  const title = copy.titleLines.map((line, i) => {
    const accent = editorial && i === copy.titleLines.length - 1 && line.endsWith(".");
    return <span key={i}>{i > 0 ? <br /> : null}{accent ? line.slice(0, -1) : line}{accent ? <span className={styles.period}>.</span> : null}</span>;
  });

  return (
    <>
      <Section tone={editorial ? "light" : "dark"} sub className={editorial ? styles.header : pages.editorialListing}>
        {editorial
          ? <Breadcrumb items={[{ name: "Home", path: "/" }, { name: "Travel", path: "/freediving/travel" }]} />
          : <FreedivingTabs current="/freediving/travel" />}
        {editorial ? <header className={styles.intro}>
          <h1>{title}</h1>
          <p>{copy.subtitle}</p>
        </header> : <SectionHeader as="h1" size="h1" title={title} description={copy.subtitle} />}
      </Section>

      <Section tone="light" sub className={editorial ? styles.catalog : undefined}>
        {travel.length === 0 ? (
          <p className={pages.emptyLight}>{copy.empty}</p>
        ) : (
          <>
            <Suspense fallback={null}>
              <TravelList
                regions={regionsOf(travel).map((r) => ({ value: r, label: r }))}
                levels={levelsOf(travel)}
                items={items}
                editorial={editorial}
                listClassName={pages.grid3}
                pageSize={travelConfig.pageSize}
                noMatch={travelConfig.noMatch}
                noMatchClassName={pages.emptyLight}
              />
            </Suspense>
            <p className={styles.notice}>{travelConfig.notice}</p>
          </>
        )}
        <div className={pages.after}>
          <TextLink href="/freediving" surface="light">
            Freediving 으로 돌아가기
          </TextLink>
        </div>
      </Section>
    </>
  );
}
