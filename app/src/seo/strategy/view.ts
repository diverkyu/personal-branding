import type { PerformanceDays } from "./performance";

export const STRATEGY_PATH = "/admin/seo-strategy";

export const STRATEGY_FIELDS = {
  freediving: "프리다이빙", ai: "AI 영상", brand: "개인 브랜딩",
} as const;

export const STRATEGY_VIEWS = {
  recommendations: "추천", review: "확인·보류", plans: "콘텐츠 기획", performance: "성과 비교", routines: "정기 점검", research: "리서치",
} as const;

export const STRATEGY_ACTIONS = { improve: "기존 글 보완", link: "내부 링크 개선", new: "신규 글 검토" } as const;
export const STRATEGY_SOURCES = { public_review: "공개 글 검토", operator_question: "운영자 질문" } as const;

export type StrategyField = keyof typeof STRATEGY_FIELDS;
export type StrategyView = keyof typeof STRATEGY_VIEWS;
export type StrategyFilter = StrategyField | "all";

export function strategyFilter(value: unknown): StrategyFilter {
  return typeof value === "string" && Object.hasOwn(STRATEGY_FIELDS, value) ? value as StrategyField : "all";
}

export function strategyView(value: unknown): StrategyView {
  return typeof value === "string" && Object.hasOwn(STRATEGY_VIEWS, value) ? value as StrategyView : "recommendations";
}

export function strategyHref(view: StrategyView = "recommendations", field: StrategyFilter = "all", plan?: string, days?: PerformanceDays) {
  const params = new URLSearchParams();
  if (view !== "recommendations") params.set("view", view);
  if (field !== "all") params.set("field", field);
  if ((view === "plans" || view === "performance") && plan) params.set("plan", plan);
  if (view === "performance" && days) params.set("days", String(days));
  const query = params.toString();
  return query ? STRATEGY_PATH + "?" + query : STRATEGY_PATH;
}

export interface CandidateForRecommendation {
  id: string;
  status: string;
  field: string;
  action: string;
  source: string;
  checkedOn: string;
  evidence: string;
  targetContentId: string | null;
  relatedContentId: string | null;
}

export function canRecommend(candidate: CandidateForRecommendation, publicIds: ReadonlySet<string>) {
  return candidate.status === "reviewed" && candidate.source === "public_review" && !!candidate.evidence.trim() &&
    !!candidate.targetContentId && publicIds.has(candidate.targetContentId) &&
    (candidate.action === "improve" || (candidate.action === "link" && !!candidate.relatedContentId && publicIds.has(candidate.relatedContentId)));
}

export function recommendations<R extends { candidate: CandidateForRecommendation; planId: string | null }>(
  rows: readonly R[], publicIds: ReadonlySet<string>, field: StrategyFilter,
) {
  return rows
    .filter(row => !row.planId && (field === "all" || field === row.candidate.field) && canRecommend(row.candidate, publicIds))
    .sort((a, b) => b.candidate.checkedOn.localeCompare(a.candidate.checkedOn) || a.candidate.id.localeCompare(b.candidate.id))
    .slice(0, 5);
}

export function googleStrategyStatus(google: { configured: boolean; errorCode: string | null; hasSnapshot: boolean }) {
  if (!google.configured) return "미연동";
  if (google.errorCode) return "동기화 실패";
  return google.hasSnapshot ? "저장된 성과" : "자료 부족";
}
