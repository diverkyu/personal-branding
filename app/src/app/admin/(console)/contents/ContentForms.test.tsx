import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EMPTY_BODY } from "@/content/body";
import { EditForm, type EditInitial } from "./ContentForms";

vi.mock("../../contentActions", () => ({ saveContentAction: vi.fn() }));
vi.mock("@/editor/RichEditor", () => ({ RichEditor: () => null }));

const initial: EditInitial = {
  id: "test-id",
  type: "travel",
  version: 1,
  title: "시험 글",
  slug: "test-entry",
  slugLocked: false,
  summary: "",
  bodyDoc: EMPTY_BODY,
  tags: "",
  answers: "",
  seoTitle: "",
  seoDescription: "",
  origin: "manual",
  originNote: "",
};

describe("콘텐츠 편집 요약 라벨", () => {
  it.each([
    ["travel", "한 줄 소개 (160자 이하)"],
    ["video", "영상 설명 (160자 이하)"],
    ["equipment", "한 줄 추천 이유 (100자 이하)"],
    ["story", "요약 (160자 이하)"],
  ])("%s는 발행 가능한 글자 수를 표시한다", (type, label) => {
    const html = renderToStaticMarkup(<EditForm initial={{ ...initial, type }} media={[]} />);
    expect(html).toContain(label);
    expect(html).not.toContain("undefined자");
  });
});
