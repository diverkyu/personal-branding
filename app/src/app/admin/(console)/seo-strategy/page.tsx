import Link from "next/link";
import { resolveSiteUrl } from "@/config/env";
import { STATUS_LABELS } from "@/content/publish";
import { adminDb } from "@/data/admin/dbServer";
import { listStrategyCandidates, listStrategyPlans, readStrategyGoogleSnapshot } from "@/data/seo/strategy";
import { listStrategyPublicContent, type StrategyContentOption } from "@/data/seo/strategyWorkspace";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTimeKst } from "@/lib/format";
import { logger } from "@/lib/logger";
import { performanceDays, type PerformanceDays } from "@/seo/strategy/performance";
import { routineRun } from "@/seo/strategy/routines";
import {
  googleStrategyStatus, recommendations, STRATEGY_ACTIONS, STRATEGY_FIELDS, STRATEGY_SOURCES, STRATEGY_VIEWS,
  strategyFilter, strategyHref, strategyView, type StrategyFilter, type StrategyView,
} from "@/seo/strategy/view";
import adminStyles from "../../admin.module.css";
import tabs from "../AdminTabs.module.css";
import { BriefForm, CandidateButton, CandidateEditor, PlanEditorButton, ReviewDecision } from "./StrategyForms";
import { PerformancePanel } from "./PerformancePanel";
import { trendEnabled } from "@/data/seo/research/naverServer";
import { ResearchPanel } from "./ResearchPanel";
import { StrategyRoutines } from "./StrategyRoutines";
import styles from "./strategy.module.css";

export const metadata = { title: "SEO 콘텐츠 전략 · KYU 어드민" };

type Candidate = Awaited<ReturnType<typeof listStrategyCandidates>>[number]["candidate"];
type Plan = Awaited<ReturnType<typeof listStrategyPlans>>[number];
type Google = Awaited<ReturnType<typeof readStrategyGoogleSnapshot>>;

const reviewLabels: Record<string, string> = { pending: "확인 대기", reviewed: "검토 완료", held: "보류", excluded: "제외" };
const formatNumber = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const label = (labels: Record<string, string>, key: string) => labels[key] ?? "미분류";

function StrategyTabs({ view, field, counts = {} }: { view: StrategyView; field: StrategyFilter; counts?: Partial<Record<StrategyView, number>> }) {
  return <nav aria-label="콘텐츠 전략 메뉴" className={tabs.tabs}>
    {(Object.keys(STRATEGY_VIEWS) as StrategyView[]).map(key => <Link key={key} className={tabs.tab}
      href={strategyHref(key, field)} aria-current={view === key ? "page" : undefined}>
      {STRATEGY_VIEWS[key]} {counts[key] !== undefined && <span className={styles.count}>{counts[key]}</span>}
    </Link>)}
  </nav>;
}

function FieldLinks({ view, field }: { view: StrategyView; field: StrategyFilter }) {
  const fields = { all: "전체", ...STRATEGY_FIELDS };
  return <nav className={styles.filters} aria-label="콘텐츠 분야">
    {(Object.keys(fields) as StrategyFilter[]).map(key => <Link className={styles.button} href={strategyHref(view, key)}
      key={key} aria-current={field === key ? "page" : undefined}>{fields[key]}</Link>)}
  </nav>;
}

function GoogleStatus({ state }: { state: Google["state"] }) {
  const status = googleStrategyStatus(state);
  return <aside aria-label="Google 데이터 상태" className={styles.status}>
    <p><strong>Google 검색 성과 · {status}</strong> {state.lastSuccess && <>· 마지막 성공 {formatDateTimeKst(state.lastSuccess)} KST</>}</p>
    <p className={styles.note}>
      {state.latestDate && <>데이터 기준일 {state.latestDate} PT · </>}
      {status === "동기화 실패" ? "남아 있는 마지막 성공 자료를 보여줍니다." :
        status === "미연동" ? "연결 설정에서 Google 상태를 확인할 수 있습니다." :
          status === "자료 부족" ? "아직 성공적으로 저장된 자료가 없습니다." : "현재 속성의 저장된 자료를 사용합니다."}
      {" "}<Link href={status === "미연동" || status === "동기화 실패" ? "/admin/seo/connections" : "/admin/seo/performance"}>
        {status === "미연동" || status === "동기화 실패" ? "연동 상태 확인" : "검색 성과 보기"}
      </Link>
    </p>
  </aside>;
}

function Target({ item, fallback }: { item?: StrategyContentOption; fallback: string }) {
  return item ? <Link href={item.path} target="_blank" rel="noopener noreferrer">{item.title} <span aria-label="새 탭">↗</span></Link> : fallback;
}

function Recommendation({ candidate, origin, byId, google }: {
  candidate: Candidate; origin: string; byId: Map<string, StrategyContentOption>; google: Google;
}) {
  const target = byId.get(candidate.targetContentId ?? "");
  const related = byId.get(candidate.relatedContentId ?? "");
  const observed = target ? google.page(target.path, origin) : null;
  const metrics = observed?.metrics;
  return <article className={styles.recommendation} aria-labelledby={"recommendation-" + candidate.id}>
    <div className={styles.card}>
      <div className={styles.tags}><strong>{label(STRATEGY_ACTIONS, candidate.action)}</strong><span>{label(STRATEGY_FIELDS, candidate.field)}</span></div>
      <h3 id={"recommendation-" + candidate.id}>{candidate.title}</h3>
      <dl className={styles.details}>
        <div><dt>독자 질문</dt><dd>{candidate.question}</dd></div>
        <div><dt>대상 글</dt><dd><Target item={target} fallback="공개 글 확인 필요" /></dd></div>
        {related && <div><dt>연결할 글</dt><dd><Target item={related} fallback="공개 글 확인 필요" /></dd></div>}
      </dl>
      <div className={styles.actions}>
        <CandidateButton row={candidate} label="채택하고 기획에 등록" accept />
        <ReviewDecision row={candidate} title={candidate.title} decision="held" />
        <ReviewDecision row={candidate} title={candidate.title} decision="excluded" />
      </div>
    </div>
    <aside className={styles.card} aria-label="추천 근거">
      <h4>추천 근거</h4>
      <p className={styles.note}>{label(STRATEGY_SOURCES, candidate.source)} · {candidate.checkedOn} 확인</p>
      <p className={styles.copy}>{candidate.evidence}</p>
      <dl className={styles.details}>
        <div><dt>Google 페이지 관측</dt><dd>{metrics
          ? <>최근 28일 · 클릭 {formatNumber.format(metrics.clicks)} · 노출 {formatNumber.format(metrics.impressions)}
            {observed.latestPageDate && <> · 기준 {observed.latestPageDate}</>}
            {google.state.truncated && <> · 상위 행 일부</>}
          </>
          : "선택 기간의 페이지 자료 미확인"}</dd></div>
        <div><dt>연결 검색어 · 시장 검색량</dt><dd>미확인</dd></div>
      </dl>
    </aside>
  </article>;
}

function ReviewCard({ candidate, byId, items, today }: {
  candidate: Candidate; byId: Map<string, StrategyContentOption>; items: StrategyContentOption[]; today: string;
}) {
  const stopped = candidate.status === "held" || candidate.status === "excluded";
  return <article className={styles.card} id={"candidate-" + candidate.id} aria-labelledby={"review-" + candidate.id}>
    <div className={styles.tags}><strong>{label(reviewLabels, candidate.status)}</strong><span>{label(STRATEGY_FIELDS, candidate.field)}</span></div>
    <h3 id={"review-" + candidate.id}>{candidate.title}</h3>
    <dl className={styles.details}>
      <div><dt>독자 질문</dt><dd>{candidate.question}</dd></div>
      <div><dt>검토 근거</dt><dd>{candidate.evidence}<p className={styles.note}>{label(STRATEGY_SOURCES, candidate.source)} · {candidate.checkedOn} 확인</p></dd></div>
      {candidate.action !== "new" && <div><dt>대상 글</dt><dd><Target item={byId.get(candidate.targetContentId ?? "")} fallback="현재 공개 목록에 없음" /></dd></div>}
      {candidate.relatedContentId && <div><dt>관련 글</dt><dd><Target item={byId.get(candidate.relatedContentId)} fallback="현재 공개 목록에 없음" /></dd></div>}
      {candidate.followUpPlanId && <div><dt>이전 기획</dt><dd><Link href={strategyHref("performance", "all", candidate.followUpPlanId)}>이전 기획 성과 다시 보기</Link></dd></div>}
      {stopped && <div><dt>{candidate.status === "held" ? "보류" : "제외"} 이유</dt><dd>{candidate.reviewReason}</dd></div>}
      {candidate.revisitOn && <div><dt>다시 볼 날짜</dt><dd>{candidate.revisitOn}</dd></div>}
    </dl>
    <div className={styles.actions}>
      {stopped ? <CandidateButton key="reopen" row={candidate} status="pending" label="다시 검토" /> : <>
        {candidate.action === "new"
          ? <CandidateButton key="adopt" row={candidate} label="수동 기획에 등록" accept />
          : candidate.status === "pending" && <CandidateButton row={candidate} status="reviewed" label="검토 완료" />}
        <ReviewDecision row={candidate} title={candidate.title} decision="held" />
        <ReviewDecision row={candidate} title={candidate.title} decision="excluded" />
      </>}
    </div>
    {!stopped && <CandidateEditor items={items} today={today} candidate={candidate} />}
  </article>;
}

function PlanList({ plans, active, field, view, days }: {
  plans: Plan[]; active: Plan; field: StrategyFilter; view: "plans" | "performance"; days?: PerformanceDays;
}) {
  return <nav aria-label="등록한 기획" className={styles.planList}>
    {plans.map(item => <Link key={item.plan.id} href={strategyHref(view, field, item.plan.id, days)}
      aria-current={item.plan.id === active.plan.id ? "page" : undefined}>{item.title}</Link>)}
  </nav>;
}

function Plans({ plans, active, field, byId }: {
  plans: Plan[]; active?: Plan; field: StrategyFilter; byId: Map<string, StrategyContentOption>;
}) {
  if (!active) return <div className={styles.card}><h3>등록한 기획이 없습니다</h3>
    <p>추천을 채택하거나 확인 목록에서 새 주제를 수동 기획에 등록할 수 있습니다.</p>
    <Link className={styles.button} href={strategyHref("review", field)}>확인·보류 보기</Link>
  </div>;
  const { plan, title, field: area, action, question, linkedContent } = active;
  const publicTarget = linkedContent && !linkedContent.deletedAt ? byId.get(linkedContent.id) : undefined;
  const canCreate = action === "new" && !plan.everLinked && !linkedContent;
  return <div className={styles.planLayout}>
    <PlanList plans={plans} active={active} field={field} view="plans" />
    <article className={styles.card} aria-labelledby="plan-title">
      <div className={styles.tags}><strong>기획 등록</strong><span>{label(STRATEGY_FIELDS, area)}</span></div>
      <h3 id="plan-title">{title}</h3>
      <dl className={styles.details}>
        <div><dt>독자 질문</dt><dd>{question}</dd></div>
        <div><dt>대상</dt><dd>{publicTarget ? <Target item={publicTarget} fallback={publicTarget.title} />
          : linkedContent?.title ?? (canCreate ? "신규 Story 기획" : "연결된 글을 찾을 수 없습니다.")}</dd></div>
        {linkedContent && <div><dt>CMS 상태</dt><dd>{linkedContent.deletedAt
          ? "휴지통 · 복원 후 편집 가능"
          : label(STATUS_LABELS, linkedContent.status) + (publicTarget ? " · 공개" : "")}</dd></div>}
        <div><dt>등록 경로</dt><dd>{action === "new" ? "수동 기획 · 시장 검색량 미확인" : "기존 글 추천 채택"}</dd></div>
      </dl>
      <div className={styles.actions}>
        <Link className={styles.button} href={strategyHref("performance", field, plan.id)}>발행·수정 성과 보기</Link>
        {canCreate && <PlanEditorButton key={plan.id + "-create"} plan={plan} intent="create" label="새 Story 초안 만들기" />}
        {linkedContent && !linkedContent.deletedAt && <PlanEditorButton key={plan.id + "-open"} plan={plan} intent="open"
          label={action === "new" && linkedContent.status === "draft" ? "Story 초안 다시 열기" : "기존 글 편집 열기"} />}
      </div>
      <BriefForm key={plan.id} plan={plan} />
    </article>
  </div>;
}

export default async function SeoStrategyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const field = strategyFilter(params.field);
  const view = strategyView(params.view);
  const selected = typeof params.plan === "string" ? params.plan : undefined;
  const days = performanceDays(params.days);
  const origin = resolveSiteUrl(process.env).url.origin;
  const now = new Date();
  if (view === "research") return <>
    <h1 className={adminStyles.h1}>SEO 콘텐츠 전략</h1>
    <StrategyTabs view={view} field={field} />
    <ResearchPanel key={field} field={field} naver={trendEnabled()} />
  </>;
  if (view === "routines") return <>
    <h1 className={adminStyles.h1}>SEO 콘텐츠 전략</h1>
    <StrategyTabs view={view} field="all" />
    <StrategyRoutines run={routineRun(params.run)} admin={admin} origin={origin} now={now} />
  </>;
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  let result;
  try {
    const db = adminDb();
    result = await Promise.all([
      listStrategyCandidates(db, admin), listStrategyPlans(db, admin),
      listStrategyPublicContent(db, admin, origin, now), readStrategyGoogleSnapshot(db, admin, 28, now),
    ]);
  } catch {
    logger.warn("seo.strategy.read", { outcome: "failed" });
    return <><h1 className={adminStyles.h1}>SEO 콘텐츠 전략</h1>
      <p role="alert" className={styles.card}>자료를 열지 못했습니다. 잠시 뒤 이 화면을 다시 열어 주세요.</p></>;
  }

  const [rows, plans, items, google] = result;
  const byId = new Map(items.map(item => [item.id, item]));
  const publicIds = new Set(byId.keys());
  const matches = (key: string) => field === "all" || field === key;
  const recommended = recommendations(rows, publicIds, field);
  const queue = rows.filter(row => !row.planId && matches(row.candidate.field));
  const visiblePlans = plans.filter(row => matches(row.field));
  const activePlan = visiblePlans.find(row => row.plan.id === selected) ?? visiblePlans[0];
  const filterEmpty = field !== "all" && recommendations(rows, publicIds, "all").length > 0;
  const googleStatus = googleStrategyStatus(google.state);
  const noRecommendationTitle = filterEmpty ? "선택한 분야의 추천이 없습니다" : "지금 검토할 추천이 없습니다";
  const noRecommendationText = filterEmpty ? "전체 분야에서 확인할 수 있는 추천이 있습니다."
    : googleStatus === "동기화 실패" ? "마지막 성공 자료의 기준일과 연동 상태를 확인하거나 후보를 직접 검토할 수 있습니다."
      : !google.state.hasSnapshot ? "검색 표본이 부족합니다. 공개 글이나 직접 확인한 질문을 후보에 추가할 수 있습니다."
        : "확인·보류에서 근거를 보완하거나 등록한 기획을 이어 갈 수 있습니다.";

  return <>
    <h1 className={adminStyles.h1}>SEO 콘텐츠 전략</h1>
    <StrategyTabs view={view} field={field} counts={{
      recommendations: recommended.length, review: queue.length, plans: visiblePlans.length, performance: visiblePlans.length,
    }} />
    <section aria-labelledby="strategy-view-title" className={styles.workspace}>
      <header className={styles.sectionHead}><h2 id="strategy-view-title">{view === "recommendations" ? "검토할 추천" : STRATEGY_VIEWS[view]}</h2>
        <FieldLinks view={view} field={field} /></header>
      {view === "recommendations" && <>
        <GoogleStatus state={google.state} />
        {recommended.length
          ? <div className={styles.stack}>{recommended.map(({ candidate }) =>
            <Recommendation key={candidate.id} candidate={candidate} origin={origin} byId={byId} google={google} />)}</div>
          : <div className={styles.card}>
            <h3>{noRecommendationTitle}</h3>
            <p>{noRecommendationText}</p>
            <div className={styles.actions}>
              {filterEmpty && <Link className={styles.button} href={strategyHref()}>전체 분야 보기</Link>}
              <Link className={styles.primary} href={strategyHref("review", field)}>확인·보류 보기</Link>
              <Link className={styles.button} href={strategyHref("review") + "#add-candidate"}>후보 등록하기</Link>
            </div>
          </div>}
      </>}
      {view === "review" && <div className={styles.stack}>
        <CandidateEditor items={items} today={today} />
        {queue.length ? queue.map(({ candidate }) => <ReviewCard key={candidate.id} candidate={candidate} byId={byId} items={items} today={today} />)
          : <p className={styles.card}>이 분야에 확인하거나 보류한 후보가 없습니다.</p>}
      </div>}
      {view === "plans" && <Plans plans={visiblePlans} active={activePlan} byId={byId} field={field} />}
      {view === "performance" && <>
        <GoogleStatus state={google.state} />
        {activePlan ? <div className={styles.planLayout}>
          <PlanList plans={visiblePlans} active={activePlan} field={field} view="performance" days={days} />
          <PerformancePanel active={activePlan} target={byId.get(activePlan.plan.contentId ?? "")}
            field={field} days={days} snapshot={google.snapshot ?? undefined} origin={origin} now={now} />
        </div> : <p className={styles.card}>성과를 확인할 기획이 없습니다.</p>}
      </>}
    </section>
  </>;
}
