import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/data/admin/dbServer", () => ({ adminDb: vi.fn(() => ({})) }));
vi.mock("@/data/seo/strategy", () => ({
  createStrategyCandidate: vi.fn(), createStrategyPlan: vi.fn(), getStrategyCandidate: vi.fn(), openStrategyPlanContent: vi.fn(),
  reviewStrategyCandidate: vi.fn(), saveStrategyBrief: vi.fn(), saveStrategyCandidate: vi.fn(),
}));
vi.mock("@/data/seo/strategyWorkspace", () => ({ listStrategyPublicContent: vi.fn() }));

import { adminDb } from "@/data/admin/dbServer";
import { createStrategyCandidate, createStrategyPlan, getStrategyCandidate, openStrategyPlanContent } from "@/data/seo/strategy";
import { listStrategyPublicContent } from "@/data/seo/strategyWorkspace";
import { requireAdmin } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { researchAction, briefAction, candidateAction, contentEditorAction, followUpAction, planAction, reviewAction } from "./actions";

beforeEach(() => { vi.resetAllMocks(); });

it("리서치는 인증 전에 DB를 열지 않고 식별정보가 섞인 입력을 반사하지 않는다", async () => {
  const form = new FormData();
  form.set("field", "freediving");
  form.set("seeds", "sample@example.org");
  vi.mocked(requireAdmin).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(researchAction({}, form)).rejects.toThrow("NEXT_REDIRECT");
  vi.mocked(requireAdmin).mockResolvedValue({ userId: "test", name: "시험", email: "admin@example.test" });
  const result = await researchAction({}, form);
  expect(result.error).toContain("식별");
  expect(result.error).not.toContain("@");
  expect(adminDb).not.toHaveBeenCalled();
});

it("네이버 조회도 인증과 입력 검사를 먼저 거치고 기본 비활성 시 DB를 열지 않는다", async () => {
  const form = new FormData();
  form.set("source", "naver");
  form.set("field", "freediving");
  form.set("seeds", "보홀");
  vi.mocked(requireAdmin).mockRejectedValueOnce(new Error("NEXT_REDIRECT"));
  await expect(researchAction({}, form)).rejects.toThrow("NEXT_REDIRECT");
  vi.stubEnv("NAVER_TREND_ENABLED", "false");
  try {
    expect((await researchAction({}, form)).error).toContain("비활성");
    form.set("seeds", "sample@example.org");
    expect((await researchAction({}, form)).error).toContain("식별");
    expect(adminDb).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});

it("모든 쓰기 경로는 관리자 확인이 실패하면 DB에 접근하지 않는다", async () => {
  vi.mocked(requireAdmin).mockRejectedValue(new Error("NEXT_REDIRECT"));
  for (const action of [candidateAction, reviewAction, planAction, briefAction, contentEditorAction, followUpAction]) {
    await expect(action({}, new FormData())).rejects.toThrow("NEXT_REDIRECT");
  }
  expect(adminDb).not.toHaveBeenCalled();
});

it("공개 목록 밖의 콘텐츠는 저장에서 거부한다", async () => {
  vi.mocked(requireAdmin).mockResolvedValue({ userId: "test", name: "시험", email: "admin@example.test" });
  vi.mocked(listStrategyPublicContent).mockResolvedValue([]);
  const form = new FormData();
  form.set("targetContentId", "hidden-story");
  expect(await candidateAction({}, form)).toEqual({ error: "현재 공개된 콘텐츠를 선택해 주세요." });
  expect(createStrategyCandidate).not.toHaveBeenCalled();
});

it("재채택은 기존 기획을 열고 새 기획을 만들지 않는다", async () => {
  vi.mocked(requireAdmin).mockResolvedValue({ userId: "test", name: "시험", email: "admin@example.test" });
  vi.mocked(getStrategyCandidate).mockResolvedValue({ planId: "existing" } as Awaited<ReturnType<typeof getStrategyCandidate>>);
  await planAction({}, new FormData());
  expect(redirect).toHaveBeenCalledWith("/admin/seo-strategy?view=plans&plan=existing");
  expect(createStrategyPlan).not.toHaveBeenCalled();
});

it("기획을 열 때 서버에서 확인한 글의 편집기로 이동한다", async () => {
  const admin = { userId: "test", name: "시험", email: "admin@example.test" };
  vi.mocked(requireAdmin).mockResolvedValue(admin);
  const form = new FormData();
  form.set("id", "plan");
  form.set("version", "1");
  form.set("contentId", "other");
  form.set("intent", "publish");
  expect(await contentEditorAction({}, form)).toEqual({ error: "편집 작업을 확인해 주세요." });
  expect(openStrategyPlanContent).not.toHaveBeenCalled();

  form.set("intent", "open");
  vi.mocked(openStrategyPlanContent).mockResolvedValue({ contentId: "linked-story", created: false });
  await contentEditorAction({}, form);
  expect(openStrategyPlanContent).toHaveBeenCalledWith(expect.anything(), admin, "plan", 1, "open");
  expect(redirect).toHaveBeenCalledWith("/admin/contents/linked-story");
});

it("네이버를 선택하면 같은 요청의 그룹 순서로 0과 누락을 구분하고 Google DB를 열지 않는다", async () => {
  const form = new FormData();
  form.set("source", "naver");
  form.set("field", "freediving");
  form.set("seeds", "보홀\n보홀 다이빙");
  form.set("days", "7");
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("NAVER_TREND_ENABLED", "true");
  vi.stubEnv("NAVER_TREND_CLIENT_ID", "fixture-id");
  vi.stubEnv("NAVER_TREND_CLIENT_SECRET", "fixture-secret");
  vi.stubEnv("NAVER_TREND_REMAINING", "1");
  vi.stubEnv("NAVER_TREND_BUDGET", "1");
  const http = vi.fn(async (_url, options) => {
    const { startDate, endDate, timeUnit } = JSON.parse(options.body);
    return Response.json({ startDate, endDate, timeUnit, results: [
      { title: "보홀 다이빙", keywords: ["보홀 다이빙"], data: [] },
      { title: "보홀", keywords: ["보홀"], data: [{ period: endDate, ratio: 0 }] },
    ] });
  });
  vi.stubGlobal("fetch", http);
  try {
    const result = await researchAction({}, form);
    expect(result.trend?.dates).toHaveLength(7);
    expect(result.trend?.dates[0]?.values).toEqual([0, null]);
    expect(JSON.stringify(result)).not.toContain("fixture");
    expect(http).toHaveBeenCalledTimes(1);
    expect(adminDb).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
