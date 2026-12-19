import Link from "next/link";
import { adminDb } from "@/data/admin/dbServer";
import { listStrategyCandidates, readStrategyGoogleSnapshot } from "@/data/seo/strategy";
import { listStrategyPublicContent } from "@/data/seo/strategyWorkspace";
import type { AdminSession } from "@/lib/auth/types";
import { formatDateTimeKst } from "@/lib/format";
import { logger } from "@/lib/logger";
import { OFFICIAL } from "@/seo/model";
import { monthlySummary, weeklyReview, type RoutineRun } from "@/seo/strategy/routines";
import { STRATEGY_FIELDS, STRATEGY_PATH, googleStrategyStatus, strategyHref, type StrategyField } from "@/seo/strategy/view";
import { CandidateButton } from "./StrategyForms";
import styles from "./strategy.module.css";

type Candidate = Awaited<ReturnType<typeof listStrategyCandidates>>[number]["candidate"];
type Google = Awaited<ReturnType<typeof readStrategyGoogleSnapshot>>;
const labels: Record<RoutineRun, { title: string; button: string }> = {
  weekly: { title: "주간 개선 후보 재검토", button: "주간 재검토 실행" },
  monthly: { title: "월간 Google 성과 요약", button: "월간 요약 실행" },
};
const statusText = {
  complete: "월간 자료 확인",
  no_snapshot: "저장된 Google 자료 없음",
  outside_snapshot: "저장 범위가 지난달 전체를 포함하지 않습니다",
  awaiting_data: "월말까지의 Google 자료 수집 대기",
  missing_dates: "일별 자료 부족",
};
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const fieldLabel = (field: string) => STRATEGY_FIELDS[field as StrategyField] ?? "미분류";

export function StrategyRoutines({ run, admin, origin, now }: {
  run: RoutineRun | null; admin: AdminSession; origin: string; now: Date;
}) {
  return <section className={styles.workspace} aria-labelledby="routine-title">
    <header className={styles.sectionHead}><h2 id="routine-title">정기 점검</h2></header>
    <div className={styles.periods}>
      {Object.entries(labels).map(([key, label]) => <form key={key} action={STRATEGY_PATH} method="get" className={styles.card}>
        <h3>{label.title}</h3>
        <p className={styles.note}>{key === "weekly" ? "다시 볼 날짜가 지난 보류와 현재 개선 후보를 확인합니다."
          : "Google에 마지막으로 저장한 자료에서 지난달 웹 검색 성과를 집계합니다."}</p>
        <input type="hidden" name="view" value="routines" />
        <div className={styles.actions}><button className={styles.primary} name="run" value={key} type="submit">{label.button}</button></div>
      </form>)}
    </div>
    {run && <RoutineResult run={run} admin={admin} origin={origin} now={now} />}
  </section>;
}

async function RoutineResult({ run, admin, origin, now }: { run: RoutineRun; admin: AdminSession; origin: string; now: Date }) {
  let result: { kind: "monthly"; google: Google } | { kind: "weekly"; review: ReturnType<typeof weeklyReview<Candidate>> };
  try {
    const db = adminDb();
    if (run === "monthly") {
      result = { kind: "monthly", google: await readStrategyGoogleSnapshot(db, admin, 90, now) };
    } else {
      const [candidates, content] = await Promise.all([listStrategyCandidates(db, admin), listStrategyPublicContent(db, admin, origin, now)]);
      result = { kind: "weekly", review: weeklyReview(candidates, new Set(content.map(row => row.id)), now) };
    }
  } catch {
    logger.warn("seo.strategy.routine.read", { run, outcome: "failed" });
    return <p role="alert" className={styles.card}>자료를 불러오지 못했습니다. 실행 버튼을 눌러 다시 시도해 주세요.</p>;
  }
  return result.kind === "monthly" ? <Monthly google={result.google} now={now} /> : <Weekly review={result.review} />;
}

function Weekly({ review }: { review: ReturnType<typeof weeklyReview<Candidate>> }) {
  const { period, due, evidence, ready, unavailable } = review;
  return <article className={styles.routineResult} aria-labelledby="weekly-result">
    <div className={styles.card}>
      <h3 id="weekly-result">주간 재검토 결과</h3>
      <p className={styles.note}>{period.start} ~ {period.end} KST · {period.asOf} 확인</p>
      {!due.length && !evidence.length && !ready.length && !unavailable.length && <p className={styles.copy}>지금 다시 검토할 개선 후보가 없습니다.</p>}
    </div>
    <CandidateGroup title="다시 볼 날짜가 된 보류" candidates={due} reopen />
    <CandidateGroup title="근거 확인이 필요한 후보" candidates={evidence} />
    <CandidateGroup title="추천 가능한 개선 후보" candidates={ready} />
    <CandidateGroup title="공개 대상을 확인할 후보" candidates={unavailable} />
  </article>;
}

function CandidateGroup({ title, candidates, reopen = false }: { title: string; candidates: Candidate[]; reopen?: boolean }) {
  if (!candidates.length) return null;
  return <section className={styles.card} aria-label={title}>
    <h4>{title} {candidates.length}건</h4>
    <ul className={styles.routineCandidates}>
      {candidates.map(candidate => <li key={candidate.id}>
        <div>
          <Link href={strategyHref("review") + "#candidate-" + candidate.id}>{candidate.title}</Link>
          <p className={styles.note}>{fieldLabel(candidate.field)} · 근거 확인일 {candidate.checkedOn}
            {candidate.revisitOn && <> · 다시 볼 날짜 {candidate.revisitOn}</>}</p>
        </div>
        {reopen && <CandidateButton row={candidate} label="다시 검토" status="pending" />}
      </li>)}
    </ul>
  </section>;
}

function Monthly({ google, now }: { google: Google; now: Date }) {
  const summary = monthlySummary(google.snapshot ?? undefined, now);
  const { metrics } = summary;
  const rows = [
    ["클릭", metrics?.clicks], ["노출", metrics?.impressions],
    ["클릭률", metrics?.ctr == null ? null : metrics.ctr * 100, "%"], ["평균 순위", metrics?.position],
  ] as const;
  return <article className={styles.routineResult} aria-labelledby="monthly-result">
    <div className={styles.card}>
      <h3 id="monthly-result">월간 성과 요약 결과</h3>
      <p className={styles.note}>{summary.start} ~ {summary.end} PT · Google 웹 검색 · 연결된 속성 전체</p>
      <dl className={styles.details}>
        <div><dt>Google 상태</dt><dd>{googleStrategyStatus(google.state)}
          {google.state.lastSuccess && <> · 마지막 성공 {formatDateTimeKst(google.state.lastSuccess)} KST</>}</dd></div>
        <div><dt>자료 상태</dt><dd><strong>{statusText[summary.status]}</strong> · {summary.observed}/{summary.days}일
          {summary.latestDate && <> · 자료 기준일 {summary.latestDate} PT</>}</dd></div>
        {rows.map(([name, value, suffix]) => <div key={name}><dt>{name}</dt><dd>{value == null ? "—" : number.format(value) + (suffix ?? "")}</dd></div>)}
        <div><dt>문의 전환</dt><dd>미확인</dd></div>
      </dl>
      {!metrics && <p className={styles.note}>‘—’는 자료 또는 계산 기준이 없는 값입니다. 저장된 실제 0은 숫자로 표시합니다.</p>}
      {google.state.errorCode && google.state.hasSnapshot && <p className={styles.note}>마지막 성공 저장본을 기준으로 계산했습니다.</p>}
      <div className={styles.actions}><a className={styles.button} href={OFFICIAL.google} target="_blank" rel="noreferrer">Google 원본 확인 ↗</a></div>
    </div>
  </article>;
}
