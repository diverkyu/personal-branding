import type { Metadata } from "next";
import { Suspense } from "react";
import { AreaNav } from "@/components/site/AreaNav";
import { DiveFeature } from "@/components/site/DiveFeature";
import { FreedivingTabs } from "@/components/site/FreedivingTabs";
import { Breadcrumb } from "@/components/site/ContentNavigation";
import { Button } from "@/components/ui/Button";
import { usesEditorialDesign } from "@/config/editorial";
import { EquipmentCard } from "@/components/site/EquipmentCard";
import { FilteredList } from "@/components/site/FilteredList";
import { ReviewCard } from "@/components/site/ReviewCard";
import { TourArchiveCard } from "@/components/site/TourArchiveCard";
import { TourCard } from "@/components/site/TourCard";
import { TravelCard } from "@/components/site/TravelCard";
import { AFFILIATE_NOTICE, equipmentCard, reviewCard, tourArchiveCard, tourCard } from "@/components/site/mappers";
import { PageIntro } from "@/components/layout/PageIntro";
import { Section } from "@/components/ui/Section";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { TextLink } from "@/components/ui/TextLink";
import { listEquipment, listEquipmentCategories } from "@/data/equipment";
import { listFeaturedReviews, reviewTourOptions } from "@/data/reviews";
import { listPastTours, listUpcomingTours } from "@/data/tours";
import { listTravel } from "@/data/travel";
import { isStaleCheck } from "@/data/travelQueries";
import { kstDate } from "@/data/storyQueries";
import { travelConfig } from "@/config/travel";
import pages from "../pages.module.css";
import { sectionMeta } from "@/lib/seo";

export const metadata: Metadata = sectionMeta("/freediving");

/** 투어·장비는 어드민에서 발행·취소·마감할 때 바로 갱신되고, 종료 여부와 예약 시각은 최대 5분 안에 반영된다 */
export const revalidate = 300;

const UPCOMING_LIMIT = 4;
const PAST_LIMIT = 6;
const EQUIPMENT_LIMIT = 8;
const TRAVEL_LIMIT = 3;

/** FD 허브 (SCREEN-SPEC §5.5). 영역 이동 칩은 같은 페이지의 구역으로 이동한다. */
export default async function FreedivingPage() {
  const editorial = usesEditorialDesign(process.env);
  const upcoming = await listUpcomingTours();
  const past = await listPastTours();
  const equipment = (await listEquipment()).slice(0, EQUIPMENT_LIMIT);
  const equipmentCategories = await listEquipmentCategories();
  const reviews = await listFeaturedReviews(3);
  const tourOptions = await reviewTourOptions();
  // 공개된 여행 추천이 있을 때만 구역·칩이 보인다 (결정 T-2)
  const travel = (await listTravel()).slice(0, TRAVEL_LIMIT);
  const today = kstDate(new Date());
  const cover = [...upcoming, ...past].find((tour) => tour.cover?.src)?.cover;

  return (
    <>
      {editorial ? (
        <Section tone="light" sub className={pages.editorialListing}>
          <Breadcrumb items={[{ name: "Home", path: "/" }, { name: "Freediving", path: "/freediving" }]} />
          <FreedivingTabs current="/freediving" />
          <SectionHeader as="h1" size="h1" surface="light" title="Freediving." description="처음 물에 들어가는 날. 바다를 만나고, 새로운 감각을 발견하는 시간." />
          <div className={pages.after}>
            <DiveFeature id="dive-feature-title" reverse cover={cover} label="Dive with KYU" title={<>더 깊이보다,<br />더 가까이.</>} text={<>처음 만나는 물의 감각과 바다의 풍경.<br />그 순간을 함께합니다.</>}>
              <Button href="/freediving/tours">바다 여행 둘러보기</Button>
            </DiveFeature>
          </div>
          <div className={pages.chips}>
            <TextLink surface="light" href="/freediving/equipment">바다에 가져가는 장비</TextLink>
            <TextLink surface="light" href="/freediving/reviews">함께한 사람들의 후기</TextLink>
            <TextLink surface="light" href="/contact">프리다이빙 강습 문의</TextLink>
          </div>
        </Section>
      ) : <PageIntro
        title="처음 물에 들어가는 날."
        lead={
          <>
            바다를 만나고, 호흡에 집중하고,
            <br />
            물속에서 새로운 감각을 발견하는 시간.
          </>
        }
      >
        <AreaNav
          areas={[
            { id: "tours", label: "투어" },
            { id: "equipment", label: "장비 추천" },
            { id: "reviews", label: "수강 후기" },
            ...(travel.length > 0 ? [{ id: "travel", label: "여행 추천" }] : []),
          ]}
        />
      </PageIntro>}

      <Section tone="light" id="tours" labelledBy="fd-tours">
        <SectionHeader surface="light" titleId="fd-tours" title="투어" />
        {upcoming.length === 0 ? (
          <p className={pages.emptyLight}>다음 투어를 준비하고 있습니다. 소식이 궁금하시면 문의를 남겨주세요.</p>
        ) : (
          <ul className={pages.grid2} style={{ listStyle: "none", padding: 0 }}>
            {upcoming.slice(0, UPCOMING_LIMIT).map((t) => (
              <li key={t.slug}>
                <TourCard {...tourCard(t)} split />
              </li>
            ))}
          </ul>
        )}
        {past.length > 0 ? (
          <>
            <p className={pages.eyebrow} style={{ marginTop: 64 }}>
              지난 투어
            </p>
          <ul className={pages.grid3} style={{ listStyle: "none", padding: 0 }}>
            {past.slice(0, PAST_LIMIT).map((t) => (
              <li key={t.slug}>
                <TourArchiveCard {...tourArchiveCard(t)} />
              </li>
            ))}
          </ul>
          </>
        ) : null}
        {upcoming.length + past.length > UPCOMING_LIMIT ? (
          <div className={pages.after}>
            <TextLink href="/freediving/tours" surface="light">
              투어 전체 보기
            </TextLink>
          </div>
        ) : null}
      </Section>

      <Section tone="dark" id="equipment" labelledBy="fd-equipment">
        <SectionHeader titleId="fd-equipment" title="제가 추천하는 장비." />
        <div className={pages.after}>
          <Suspense fallback={null}>
            <FilteredList
              label="장비 카테고리"
              param="category"
              options={equipmentCategories.map((c) => ({ value: c, label: c }))}
              items={equipment.map((e) => ({ id: e.slug, values: [e.category], node: <EquipmentCard {...equipmentCard(e)} affiliateNotice={AFFILIATE_NOTICE} /> }))}
              listClassName={pages.grid4}
              empty={<p className={pages.empty}>준비 중입니다.</p>}
            />
          </Suspense>
        </div>
        {/* 장비가 없으면 빈 목록으로 보내지 않는다 (FD-10) */}
        {equipment.length > 0 ? (
          <div className={pages.after}>
            <TextLink href="/freediving/equipment" surface="dark">
              장비 전체 보기
            </TextLink>
          </div>
        ) : null}
      </Section>

      {reviews.length > 0 ? (
        <Section tone="light" id="reviews" labelledBy="fd-reviews">
          <SectionHeader
            surface="light"
            titleId="fd-reviews"
            title="함께 물에 들어간 사람들의 이야기."
            action={
              <TextLink href="/freediving/reviews" surface="light">
                후기 전체 보기
              </TextLink>
            }
          />
          <ul className={pages.grid3} style={{ listStyle: "none", padding: 0 }}>
            {reviews.map((r) => (
              <li key={r.id}>
                <ReviewCard {...reviewCard(r, tourOptions)} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {travel.length > 0 ? (
        <Section tone="dark" id="travel" labelledBy="fd-travel">
          <SectionHeader
            titleId="fd-travel"
            title="바다를 만나러 가는 길."
            action={
              <TextLink href="/freediving/travel" surface="dark">
                여행 추천 전체 보기
              </TextLink>
            }
          />
          <ul className={pages.grid3} style={{ listStyle: "none", padding: 0 }}>
            {travel.map((t) => (
              <li key={t.slug}>
                <TravelCard
                  href={`/freediving/travel/${t.slug}`}
                  title={t.title}
                  summary={t.summary || undefined}
                  region={t.region}
                  season={t.season}
                  level={t.level}
                  checkedAt={t.checkedAt}
                  stale={isStaleCheck(t.checkedAt, today, travelConfig.staleMonths) === true}
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {editorial ? <Section tone="light" sub labelledBy="dive-faq">
        <SectionHeader surface="light" titleId="dive-faq" title="처음이라면, 궁금한 것부터." />
        <div className={pages.prose}>
          <details>
            <summary>처음이라 무엇부터 물어봐야 할지 모르겠어요.</summary>
            <p>현재 경험과 만나보고 싶은 바다를 편하게 알려주세요.</p>
          </details>
          <details>
            <summary>투어 참가 조건과 비용은 어디에서 확인하나요?</summary>
            <p>참가 조건, 비용과 포함 사항은 투어별 안내에서 확인할 수 있습니다.</p>
          </details>
          <details>
            <summary>장비가 없어도 문의할 수 있나요?</summary>
            <p>가지고 있는 장비가 없어도 문의할 수 있습니다. 준비물과 대여 여부는 과정별로 안내합니다.</p>
          </details>
          <TextLink surface="light" href="/contact">프리다이빙 문의하기</TextLink>
        </div>
      </Section> : null}
    </>
  );
}
