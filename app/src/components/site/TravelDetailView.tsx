import Link from "next/link";
import { AuthorByline } from "./AuthorByline";
import { InfoRow } from "@/components/site/InfoRow";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SmartLink } from "@/components/ui/SmartLink";
import { travelConfig, travelMailto } from "@/config/travel";
import { ContentBody } from "@/content/ContentBody";
import { cx } from "@/lib/cx";
import { LEVEL_LABELS } from "@/content/travelFields";
import type { TravelDetail, TravelItem } from "@/data/travelQueries";
import { formatDate } from "@/lib/format";
import { TravelContextLink } from "./TravelContextLink";
import styles from "./TravelDetailView.module.css";

/**
 * 여행 추천 상세 본체 (SCREEN-SPEC §5.17). 공개 `/freediving/travel/[slug]` 와 어드민 미리보기가 함께 쓴다.
 * 순서는 고정: 경로 → 지역·장소·제목·한 줄 소개 → (정보 표 | 본문) → 이전·다음 → 여행 문의 띠.
 * `stale`(오래된 정보) 판단은 호출하는 쪽이 한다(true: 오래됨, false: 최신, null: 확인일 없음).
 */
export function TravelDetailView({ item, stale, newer, older, email, editorial = false }: { item: TravelDetail; stale: boolean | null; newer: TravelItem | null; older: TravelItem | null; email: string; editorial?: boolean }) {
  const info = [
    { label: "지역", value: item.region },
    { label: "장소", value: item.place },
    ...(item.season ? [{ label: "추천 시기", value: item.season }] : []),
    ...(item.level ? [{ label: "난이도", value: LEVEL_LABELS[item.level] }] : []),
    ...(item.budget ? [{ label: "예산(참고)", value: item.budget }] : []),
    ...(item.checkedAt ? [{ label: "정보 확인일", value: formatDate(item.checkedAt) }] : []),
  ];
  const warning = stale === true ? travelConfig.staleDetail : stale === null ? travelConfig.noCheckedAt : null;
  const note = warning ? <p className={styles.warn} role="note">{warning}</p> : null;
  const notice = <p className={styles.notice}>{travelConfig.notice}</p>;
  const c = travelConfig.inquiry;
  const NeighborLink = editorial ? TravelContextLink : SmartLink;
  const Facts = editorial ? "aside" : "div";
  return (
    <>
      <Section tone="light" sub className={editorial ? styles.editorial : undefined}>
        <nav className={styles.crumbs} aria-label={editorial ? "현재 위치" : "이동 경로"}>
          {editorial ? <>
            <Link href="/">Home</Link><span aria-hidden="true"> / </span>
            <TravelContextLink href="/freediving/travel">Travel</TravelContextLink>
          </> : <Link href="/freediving/travel">여행 추천</Link>}
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{item.title}</span>
        </nav>
        <header className={styles.header}>
          <div>
            <p className={styles.place}>{[item.region, item.place].filter(Boolean).join(" · ")}</p>
            <h1 className={styles.title}>{item.title}</h1>
            {!editorial ? <AuthorByline /> : null}
            {item.summary ? <p className={styles.summary}>{item.summary}</p> : null}
          </div>
          {editorial ? <div className={styles.byline}><AuthorByline /></div> : null}
        </header>
        {!editorial ? <>{note}{notice}</> : null}
        <div className={styles.cols} data-has-body={item.doc ? true : undefined}>
          <Facts className={styles.info} aria-labelledby={editorial ? "travel-info" : undefined}>
            {editorial ? <h2 id="travel-info">여행 정보</h2> : null}
            <InfoRow items={info} />
            {editorial ? <>{note}{notice}</> : null}
          </Facts>
          {item.doc ? (
            <div className={styles.prose}>
              <ContentBody doc={item.doc} media={new Map(item.media.map((m) => [m.id, m]))} />
            </div>
          ) : null}
        </div>
      </Section>

      {editorial || newer || older ? (
        <Section tone={editorial ? "light" : "dark"} sub className={editorial ? styles.editorialNeighbors : undefined}>
          <nav className={styles.neighbors} aria-label="이전·다음 글">
            {editorial ? <TravelContextLink href="/freediving/travel#travel-results" className={styles.back}>← 여행 추천 목록</TravelContextLink> : null}
            {older ? <NeighborLink href={`/freediving/travel/${older.slug}`}>{editorial ? "이전 글 · " : "← 이전 글 · "}{older.title}</NeighborLink> : !editorial ? <span /> : null}
            {newer ? <NeighborLink href={`/freediving/travel/${newer.slug}`}>다음 글 · {newer.title} →</NeighborLink> : !editorial ? <span /> : null}
          </nav>
        </Section>
      ) : null}

      <Section tone={editorial ? "dark" : "teal"} sub labelledBy="travel-inquiry-title" className={editorial ? styles.editorialInquiry : undefined}>
        <div className={styles.inquiry}>
          <div className={styles.inquiryText}>
            <h2 id="travel-inquiry-title" className={styles.inquiryTitle}>
              {c.title}
            </h2>
            {editorial ? <p className={styles.inquiryDescription}>{c.description}</p> : null}
          </div>
          <Button href={travelMailto(email)} variant="primary" size="M" icon="arrow-up-right">
            {c.button}
          </Button>
        </div>
      </Section>
    </>
  );
}
