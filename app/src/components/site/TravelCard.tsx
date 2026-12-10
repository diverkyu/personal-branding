import { SmartLink } from "@/components/ui/SmartLink";
import { travelConfig } from "@/config/travel";
import { LEVEL_LABELS, type TravelLevel } from "@/content/travelFields";
import { formatDate } from "@/lib/format";
import styles from "./TravelCard.module.css";

export interface TravelCardData {
  href: string;
  title: string;
  summary?: string;
  region: string;
  place?: string;
  season: string;
  level: TravelLevel;
  checkedAt: string;
  /** 정보 확인일이 오래됐는가. 색만이 아니라 글자로 알린다 (TRAVEL-06) */
  stale: boolean;
  headingLevel?: 2 | 3;
  editorial?: boolean;
}

/** 여행 카드 (TRAVEL-05). 제목이 링크이고 링크 영역을 카드 전체로 넓힌다. 이미지는 쓰지 않는다(결정 T-4). 값이 없는 항목은 그 줄에서 뺀다 */
export function TravelCard({ href, title, summary, region, place, season, level, checkedAt, stale, headingLevel = 3, editorial = false }: TravelCardData) {
  const Heading = `h${headingLevel}` as "h2" | "h3";
  const fields = [
    { label: "장소", value: editorial ? place : undefined },
    { label: "추천 시기", value: season },
    { label: "난이도", value: !editorial && level ? LEVEL_LABELS[level] : undefined },
    { label: editorial ? "정보 확인일" : "확인", value: checkedAt ? formatDate(checkedAt) : "" },
  ].filter(({ value }) => value);
  return (
    <article className={styles.card} data-travel-card={editorial || undefined}>
      <div>
        <div className={styles.cardTop}>
          <p className={styles.region}>{region}</p>
          {editorial && level ? <span className={styles.level}>{LEVEL_LABELS[level]}</span> : null}
        </div>
        <Heading className={styles.title}>
          <SmartLink href={href} className={styles.link}>{title}</SmartLink>
        </Heading>
        {summary ? <p className={styles.summary}>{summary}</p> : null}
      </div>
      {fields.length || stale || editorial ? <div className={styles.facts}>
        {fields.length > 0 && (editorial ? <dl className={styles.meta}>
          {fields.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl> : <p className={styles.meta}>{fields.map(({ label, value }) => `${label} ${value}`).join(" · ")}</p>)}
        {stale ? <p className={styles.stale}>{travelConfig.staleCard}</p> : null}
        {editorial ? <span className={styles.action} aria-hidden="true">여행 정보 보기 ↗</span> : null}
      </div> : null}
    </article>
  );
}
