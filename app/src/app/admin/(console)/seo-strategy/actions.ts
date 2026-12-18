"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resolveSiteUrl } from "@/config/env";
import type { AdminDb } from "@/data/admin/db";
import { adminDb } from "@/data/admin/dbServer";
import { ERROR_LABELS } from "@/data/seo/providers";
import { queryReport, queryRequest, type QueryReport } from "@/seo/strategy/research/queries";
import { fetchTrend } from "@/data/seo/research/naverServer";
import { trendRequest } from "@/seo/strategy/research/naver";
import { performanceDays } from "@/seo/strategy/performance";
import { readStrategyGoogleSnapshot, createStrategyCandidate, createStrategyFollowUp, createStrategyPlan, getStrategyCandidate, openStrategyPlanContent, reviewStrategyCandidate, saveStrategyBrief, saveStrategyCandidate } from "@/data/seo/strategy";
import { listStrategyPublicContent } from "@/data/seo/strategyWorkspace";
import { requireAdmin } from "@/lib/auth/session";
import type { AdminSession } from "@/lib/auth/types";
import { AppError, errorKindOf } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { canRecommend, STRATEGY_PATH, strategyHref } from "@/seo/strategy/view";

export interface StrategyFormState {
  error?: string;
  message?: string;
  href?: string;
}

function value(form: FormData, name: string) {
  const field = form.get(name);
  return typeof field === "string" ? field : "";
}

interface ResearchState {
  report?: QueryReport;
  trend?: { start: string; end: string; groups: string[]; dates: { day: string; values: (number | null)[] }[] };
  error?: string;
}

async function naverReport(req: ReturnType<typeof trendRequest>): Promise<ResearchState> {
  const result = await fetchTrend(req);
  if ("error" in result) {
    const messages = {
      disabled: "네이버 조회가 비활성화되어 있습니다.",
      denied: "네이버 API 사용 권한을 확인해 주세요.",
      busy: "다른 네이버 조회가 진행 중입니다.",
      limited: "네이버 조회 한도에 도달했습니다.",
      failed: "네이버 응답을 확인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.",
    };
    const retry = result.retryAt ? " 재시도 가능 시각 " +
      new Date(result.retryAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST" : "";
    return { error: messages[result.error] + retry };
  }
  const groups = req.keywordGroups.map(g => g.groupName);
  const byDay = new Map<string, Map<string, number>>();
  for (const row of result.data.rows) {
    const group = byDay.get(row.start) ?? new Map<string, number>();
    if (row.state === "observed" && typeof row.value === "number") group.set(row.original, row.value);
    byDay.set(row.start, group);
  }
  const dates = [...byDay].reverse().map(([day, values]) => ({ day, values: groups.map(g => values.get(g) ?? null) }));
  return { trend: { start: req.startDate, end: req.endDate, groups, dates } };
}

export async function researchAction(_: ResearchState, form: FormData): Promise<ResearchState> {
  const admin = await requireAdmin();
  const now = new Date();
  const days = performanceDays(value(form, "days"));
  let request: ReturnType<typeof queryRequest>;
  try {
    const seeds = value(form, "seeds").split(/\r?\n/).filter(line => line.trim());
    if (value(form, "source") === "naver") {
      return await naverReport(trendRequest(value(form, "field"), seeds, days, now));
    }
    request = queryRequest(value(form, "field"), seeds, days, now);
  } catch (error) {
    if (error instanceof AppError && error.kind === "validation") return { error: error.message };
    throw error;
  }
  try {
    const google = await readStrategyGoogleSnapshot(adminDb(), admin, days, now);
    const { errorCode } = google.state;
    const syncError = errorCode ? (Object.hasOwn(ERROR_LABELS, errorCode) ? ERROR_LABELS[errorCode]! : "연동 오류") : null;
    return { report: { ...queryReport(request, google.snapshot, google.state, now), syncError } };
  } catch (error) {
    logger.warn("seo.strategy.research.read", { outcome: "failed", errorKind: errorKindOf(error) });
    return { error: "저장된 검색어를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요." };
  }
}

async function perform<T>(write: (db: AdminDb, admin: AdminSession) => Promise<T>) {
  const admin = await requireAdmin();
  try {
    const result = await write(adminDb(), admin);
    revalidatePath(STRATEGY_PATH);
    return { ok: true as const, result };
  } catch (error) {
    logger.warn("seo.strategy.write", { outcome: "failed", errorKind: errorKindOf(error) });
    const message = error instanceof AppError && (error.kind === "validation" || error.kind === "not_found")
      ? error.message : "저장하지 못했습니다. 잠시 뒤 다시 시도해 주세요.";
    return { ok: false as const, error: message };
  }
}

async function publicIds(db: AdminDb, admin: AdminSession) {
  const origin = resolveSiteUrl(process.env).url.origin;
  return new Set((await listStrategyPublicContent(db, admin, origin)).map(item => item.id));
}

export async function candidateAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const saved = await perform(async (db, admin) => {
    const id = value(form, "id");
    const input = {
      field: value(form, "field"), title: value(form, "title"), question: value(form, "question"),
      action: value(form, "action"), source: value(form, "source"), evidence: value(form, "evidence"), checkedOn: value(form, "checkedOn"),
      targetContentId: value(form, "targetContentId"), relatedContentId: value(form, "relatedContentId"),
    };
    if (input.targetContentId || input.relatedContentId) {
      const allowed = await publicIds(db, admin);
      if ([input.targetContentId, input.relatedContentId].some(ref => ref && !allowed.has(ref))) {
        throw new AppError("validation", "현재 공개된 콘텐츠를 선택해 주세요.");
      }
    }
    const result = id
      ? { ...await saveStrategyCandidate(db, admin, id, Number(value(form, "version")), input), message: "후보를 수정했습니다. 근거를 다시 검토해 주세요." }
      : await createStrategyCandidate(db, admin, input).then(row => ({
        ...row, message: row.created ? "후보를 등록했습니다." : "같은 질문의 후보가 이미 있습니다.",
      }));
    return result;
  });
  if (!saved.ok) return { error: saved.error };
  return { message: saved.result.message, href: strategyHref("review") + "#candidate-" + saved.result.id };
}

export async function reviewAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const status = value(form, "status");
  const saved = await perform((db, admin) => reviewStrategyCandidate(db, admin, value(form, "id"), Number(value(form, "version")), {
    status, reason: value(form, "reason"), revisitOn: value(form, "revisitOn"),
  }));
  if (!saved.ok) return { error: saved.error };
  if (status === "held" || status === "excluded") redirect(strategyHref("review") + "#candidate-" + saved.result.id);
  return { message: status === "reviewed" ? "검토 결과를 저장했습니다." : "상태를 변경했습니다." };
}

export async function planAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const saved = await perform(async (db, admin) => {
    const id = value(form, "id");
    const row = await getStrategyCandidate(db, admin, id);
    if (!row) throw new AppError("not_found", "후보를 찾을 수 없습니다.");
    if (row.planId) return { id: row.planId };
    const { candidate } = row;
    if (candidate.action !== "new" && !canRecommend(candidate, await publicIds(db, admin))) {
      throw new AppError("validation", "현재 검토 상태와 대상 글을 확인해 주세요.");
    }
    const brief = "독자 질문\n" + candidate.question + "\n\n확인한 근거\n" + candidate.evidence;
    return createStrategyPlan(db, admin, id, Number(value(form, "version")), brief);
  });
  if (!saved.ok) return { error: saved.error };
  redirect(strategyHref("plans", "all", saved.result.id));
}

export async function briefAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const saved = await perform((db, admin) => saveStrategyBrief(db, admin, value(form, "id"), Number(value(form, "version")), value(form, "brief")));
  return saved.ok ? { message: "브리프를 저장했습니다." } : { error: saved.error };
}

export async function contentEditorAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const saved = await perform(async (db, admin) => {
    const intent = value(form, "intent");
    if (intent !== "open" && intent !== "create") throw new AppError("validation", "편집 작업을 확인해 주세요.");
    return openStrategyPlanContent(db, admin, value(form, "id"), Number(value(form, "version")), intent);
  });
  if (!saved.ok) return { error: saved.error };
  if (saved.result.created) revalidatePath("/admin/contents");
  redirect("/admin/contents/" + saved.result.contentId);
}

export async function followUpAction(_: StrategyFormState, form: FormData): Promise<StrategyFormState> {
  const saved = await perform(async (db, admin) => createStrategyFollowUp(
    db, admin, value(form, "id"), Number(value(form, "version")), {
      title: value(form, "title"), question: value(form, "question"), evidence: value(form, "evidence"),
    }, await publicIds(db, admin),
  ));
  if (!saved.ok) return { error: saved.error };
  if (saved.result.existingPlanId) {
    return { error: "같은 질문이 이미 기획에 등록돼 있습니다. 이번에 새로 확인할 질문을 입력해 주세요." };
  }
  const href = strategyHref("review") + "#candidate-" + saved.result.id;
  if (!saved.result.created) return { message: "같은 질문의 후보가 이미 있습니다.", href };
  redirect(href);
}
