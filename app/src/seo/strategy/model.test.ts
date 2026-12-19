import { expect, it } from "vitest";
import { assertStrategyVersion, cleanStrategyBrief, cleanStrategyCandidate, cleanStrategyReview } from "./model";

it("후보 분야, 행동, 서울 확인일과 질문 정규화를 검증한다", () => {
  const input = { field: "ai", action: "new", source: "operator_question", title: " 제작기 ",
    question: " ＡＩ   영상 제작 과정 ", evidence: "질문을 직접 확인함", checkedOn: "2026-12-13" };
  const now = new Date("2026-12-12T16:00:00Z");
  expect(cleanStrategyCandidate(input, now)).toMatchObject({ title: "제작기", questionKey: "ai 영상 제작 과정" });
  expect(() => cleanStrategyCandidate({ ...input, checkedOn: "2026-12-14" }, now)).toThrow("날짜");
  expect(() => cleanStrategyCandidate({ ...input, field: "misc" }, now)).toThrow("분야");
  expect(() => cleanStrategyCandidate({ ...input, action: "improve" }, now)).toThrow("대상 글");
});

it("보류 사유, 날짜, 저장 버전과 브리프를 검증한다", () => {
  expect(() => cleanStrategyReview({ status: "held" })).toThrow("사유");
  expect(() => cleanStrategyReview({ status: "held", reason: "확인", revisitOn: "2026-02-30" })).toThrow("날짜");
  expect(() => cleanStrategyReview({ status: "reviewed", revisitOn: "2026-12-18" })).toThrow("날짜");
  expect(() => assertStrategyVersion("invalid", 1)).toThrow("버전");
  expect(() => cleanStrategyBrief("  ")).toThrow("브리프");
});
