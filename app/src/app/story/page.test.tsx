vi.mock("next/server", () => ({ connection: vi.fn(async () => undefined) }));
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { resolveSettings, STORY_SUBTITLE_DEFAULT } from "@/settings/registry";

const settings = vi.hoisted(() => vi.fn());
vi.mock("@/settings/read", () => ({ getSiteSettings: settings }));
vi.mock("@/data/stories", () => ({ listStories: async () => [], listStoryTags: async () => [] }));
import StoryPage from "./page";

async function header(stored: Record<string, string>) {
  settings.mockResolvedValue(resolveSettings(stored));
  return new JSDOM(renderToStaticMarkup(await StoryPage())).window.document.querySelector("header")!;
}

describe("Story 목록 소개 문구", () => {
  it("미설정은 기존 소개를 보존하고 입력한 문구는 안전한 텍스트로 표시한다", async () => {
    expect((await header({})).querySelector("p")?.textContent).toBe(STORY_SUBTITLE_DEFAULT);
    const custom = await header({ "story.subtitle": "<script>내 일상 기록</script>" });
    expect(custom.querySelector("p")?.textContent).toBe("<script>내 일상 기록</script>");
    expect(custom.querySelector("script")).toBeNull();
  });

  it("빈 문자열·공백 저장 시 설명과 빈 오른쪽 영역을 렌더하지 않고 제목은 유지한다", async () => {
    for (const value of ["", "   "]) {
      const node = await header({ "story.subtitle": value });
      expect(node.querySelector("p")).toBeNull();
      expect(node.querySelector("h1")?.textContent).toContain("한 호흡 사이에");
      expect(node.querySelector("h1")?.parentElement?.children).toHaveLength(1);
    }
  });

  it("배포 전 설정 캐시에 새 키가 없어도 기존 소개를 유지한다", async () => {
    settings.mockResolvedValue({});
    expect(renderToStaticMarkup(await StoryPage())).toContain(STORY_SUBTITLE_DEFAULT);
  });
});
