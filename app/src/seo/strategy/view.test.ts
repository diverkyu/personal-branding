import { expect, it } from "vitest";
import { googleStrategyStatus, recommendations, strategyFilter, strategyHref, strategyView } from "./view";

function row(id: string, overrides: Partial<ReturnType<typeof candidate>> = {}, planId: string | null = null) {
  return { candidate: { ...candidate(id), ...overrides }, planId };
}

function candidate(id: string) {
  return {
    id, status: "reviewed", field: "freediving", action: "improve", source: "public_review", checkedOn: "2026-12-14",
    targetContentId: "public", relatedContentId: null as string | null, evidence: "공개 글에서 보완할 질문 확인",
  };
}

it("추천은 조건을 충족하는 공개 대상에서만 최대 5건을 고른다", () => {
  const published = new Set(["public"]);
  const eligible = ["f", "e", "d", "c", "b", "a"].map(id => row(id));
  const blocked = [
    row("0-held", { status: "held" }), row("0-draft", { targetContentId: "draft" }),
    row("0-new", { action: "new" }), row("0-manual", { source: "operator_question" }),
    row("0-plan", {}, "saved"), row("0-link", { action: "link", relatedContentId: "draft" }),
  ];
  expect(recommendations(blocked, published, "all")).toEqual([]);
  expect(recommendations(eligible.slice(0, 2), published, "all")).toHaveLength(2);
  expect(recommendations([...blocked, ...eligible], published, "all").map(item => item.candidate.id)).toEqual(["a", "b", "c", "d", "e"]);
  expect(recommendations(eligible, published, "ai")).toEqual([]);
});

it("검증된 화면 주소와 데이터 상태를 유지한다", () => {
  expect(strategyView("unknown")).toBe("recommendations");
  expect(strategyFilter(["ai"])).toBe("all");
  expect(strategyHref("plans", "ai", "id")).toBe("/admin/seo-strategy?view=plans&field=ai&plan=id");
  expect(googleStrategyStatus({ configured: false, errorCode: null, hasSnapshot: false })).toBe("미연동");
  expect(googleStrategyStatus({ configured: true, errorCode: null, hasSnapshot: false })).toBe("자료 부족");
  expect(googleStrategyStatus({ configured: true, errorCode: "auth", hasSnapshot: true })).toBe("동기화 실패");
});
