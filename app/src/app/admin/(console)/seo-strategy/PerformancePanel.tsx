import Link from "next/link";
import { adminDb } from "@/data/admin/dbServer";
import type { listStrategyPlans } from "@/data/seo/strategy";
import { readStrategyPublicChange } from "@/data/seo/strategyPerformance";
import type { StrategyContentOption } from "@/data/seo/strategyWorkspace";
import { formatDateTimeKst } from "@/lib/format";
import { logger } from "@/lib/logger";
import { OFFICIAL, type Snapshot } from "@/seo/model";
import { compareGooglePage, PERFORMANCE_DAYS, type GooglePageComparison, type PerformanceDays } from "@/seo/strategy/performance";
import { strategyHref, type StrategyFilter } from "@/seo/strategy/view";
import { FollowUpForm } from "./StrategyForms";
import styles from "./strategy.module.css";

type Plan = Awaited<ReturnType<typeof listStrategyPlans>>[number];
type Period = GooglePageComparison["before"];
const statusText: Record<Period["status"], string> = {
  complete: "기간 자료 확인",
  no_baseline: "발행 전 비교 기준 없음",
  previous_change: "기준 기간에 이전 공개 또는 수정 반영이 있습니다",
  open_period: "관측 기간 진행 중",
  no_snapshot: "저장된 Google 자료 없음",
  outside_snapshot: "현재 저장 범위보다 이전 기간",
  awaiting_data: "Google 자료 수집 대기",
  truncated: "저장된 상위 행만으로 기간 확인 불가",
  missing_dates: "일별 페이지 자료 부족",
};
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const signed = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const shown = (value: number | null | undefined, delta = false) => value == null ? "—" : (delta ? signed : number).format(value);

function PeriodSummary({ title, period, days }: { title: string; period: Period; days: PerformanceDays }) {
  return <div>
    <strong>{title} {days}일</strong>
    <p>{period.start} ~ {period.end}</p>
    <p className={styles.note}>{statusText[period.status]}{period.status !== "no_baseline" && <> · URL 자료 {period.observed}/{days}일</>}</p>
  </div>;
}

function Metrics({ comparison }: { comparison: GooglePageComparison }) {
  const { before, after, delta } = comparison;
  const rows = [
    { title: "클릭", before: before.metrics?.clicks, after: after.metrics?.clicks, delta: delta?.clicks },
    { title: "노출", before: before.metrics?.impressions, after: after.metrics?.impressions, delta: delta?.impressions },
    { title: "클릭률", before: before.metrics?.ctr == null ? null : before.metrics.ctr * 100,
      after: after.metrics?.ctr == null ? null : after.metrics.ctr * 100,
      delta: delta?.ctr == null ? null : delta.ctr * 100, unit: "%", deltaUnit: "%p" },
    { title: "평균 순위", before: before.metrics?.position, after: after.metrics?.position, delta: delta?.position },
  ];
  return <table className={styles.metrics} aria-label="Google 검색 성과 전후 비교">
    <thead><tr><th scope="col">지표</th><th scope="col">변경 전</th><th scope="col">변경 후</th><th scope="col">차이</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.title}><th scope="row">{row.title}</th>
      <td>{shown(row.before)}{row.before != null && row.unit}</td>
      <td>{shown(row.after)}{row.after != null && row.unit}</td>
      <td>{shown(row.delta, true)}{row.delta != null && row.deltaUnit}</td>
    </tr>)}</tbody>
  </table>;
}

export async function PerformancePanel({ active, target, field, days, snapshot, origin, now }: {
  active: Plan; target?: StrategyContentOption; field: StrategyFilter; days: PerformanceDays;
  snapshot?: Snapshot; origin: string; now: Date;
}) {
  const { plan, linkedContent, title } = active;
  const top = <>
    <h3 id="performance-title">{title}</h3>
    {target && <p><a href={target.path} target="_blank" rel="noreferrer">{target.title} ↗</a></p>}
    <Link href={strategyHref("plans", field, plan.id)}>기획과 브리프 열기</Link>
  </>;
  let change;
  try {
    change = target && linkedContent ? await readStrategyPublicChange(adminDb(), linkedContent, plan.createdAt, now) : null;
  } catch {
    logger.warn("seo.strategy.performance.read", { outcome: "failed" });
    return <article className={styles.card} aria-labelledby="performance-title">{top}<p role="alert">공개 이력을 불러오지 못했습니다. 잠시 뒤 다시 확인해 주세요.</p></article>;
  }
  return <article className={styles.card} aria-labelledby="performance-title">
    {top}
    {change && target ? <div className={styles.comparison}>
      <nav aria-label="비교 기간" className={styles.filters}>
        {PERFORMANCE_DAYS.map(span => <Link key={span} className={styles.button}
          href={strategyHref("performance", field, plan.id, span)} aria-current={days === span ? "page" : undefined}>{span}일</Link>)}
      </nav>
      <Comparison change={change} target={target} origin={origin} days={days} snapshot={snapshot} now={now} />
      <div><a href={OFFICIAL.google} target="_blank" rel="noreferrer">Google Search Console에서 원본 확인 ↗</a>
        <FollowUpForm key={plan.id} plan={plan} />
      </div>
    </div> : <p className={styles.copy}>{target ? "기획 등록 이후 확인된 공개 또는 수정 반영 이력이 없습니다."
      : linkedContent ? "현재 연결 글이 비공개입니다. 공개된 글의 이력이 확인되면 성과를 볼 수 있습니다."
        : "공개 성과를 확인하려면 기획에 Story를 연결해 주세요."}</p>}
  </article>;
}

function Comparison({ change, target, origin, days, snapshot, now }: {
  change: NonNullable<Awaited<ReturnType<typeof readStrategyPublicChange>>>; target: StrategyContentOption;
  origin: string; days: PerformanceDays; snapshot?: Snapshot; now: Date;
}) {
  const comparison = compareGooglePage(change, days, new URL(target.path, origin).href, snapshot, now);
  return <>
    <p><strong>{change.kind === "updated" ? "마지막 수정 반영" : "공개 시각"}</strong> {formatDateTimeKst(change.at)} KST</p>
    <p className={styles.note}>Google 웹 검색 · 동일 페이지 주소 · 태평양 시간(PT) 기준. 변경일 {comparison.eventDay}은 양쪽에서 제외합니다.</p>
    <div className={styles.periods}>
      <PeriodSummary title="변경 전" period={comparison.before} days={days} />
      <PeriodSummary title="변경 후" period={comparison.after} days={days} />
    </div>
    <Metrics comparison={comparison} />
    <p className={styles.note}>{comparison.delta ? "기간별 관측 차이입니다. 콘텐츠 변경의 효과와 문의 전환은 별도 근거가 필요합니다."
      : "‘—’는 자료 또는 비교 기준이 없는 값입니다. 실제 0은 숫자로 표시합니다."}</p>
  </>;
}
