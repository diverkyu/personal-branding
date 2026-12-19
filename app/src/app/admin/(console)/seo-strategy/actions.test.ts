import { beforeEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/data/admin/dbServer", () => ({ adminDb: vi.fn(() => ({})) }));
vi.mock("@/data/seo/strategy", () => ({
  createStrategyCandidate: vi.fn(), createStrategyPlan: vi.fn(), getStrategyCandidate: vi.fn(),
  reviewStrategyCandidate: vi.fn(), saveStrategyBrief: vi.fn(), saveStrategyCandidate: vi.fn(),
}));
vi.mock("@/data/seo/strategyWorkspace", () => ({ listStrategyPublicContent: vi.fn() }));

import { adminDb } from "@/data/admin/dbServer";
import { createStrategyCandidate, createStrategyPlan, getStrategyCandidate } from "@/data/seo/strategy";
import { listStrategyPublicContent } from "@/data/seo/strategyWorkspace";
import { requireAdmin } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { briefAction, candidateAction, planAction, reviewAction } from "./actions";

beforeEach(() => { vi.resetAllMocks(); });

it("모든 쓰기 경로는 관리자 확인이 실패하면 DB에 접근하지 않는다", async () => {
  vi.mocked(requireAdmin).mockRejectedValue(new Error("NEXT_REDIRECT"));
  for (const action of [candidateAction, reviewAction, planAction, briefAction]) {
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
