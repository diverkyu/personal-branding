import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { HeroImage } from "@/data/homeHeroQuery";
import type { StoryListItem } from "@/data/storyQueries";
import { resolveSettings } from "@/settings/registry";
import HomePage from "./page";

const { getPublicHero, listStories } = vi.hoisted(() => ({
  getPublicHero: vi.fn(),
  listStories: vi.fn(),
}));

vi.mock("@/data/homeHero", () => ({ getPublicHero }));
vi.mock("@/data/stories", () => ({ listStories }));
vi.mock("@/data/tours", () => ({ listOpenTours: async () => [], listPastTours: async () => [] }));
vi.mock("@/data/films", () => ({ listFilms: async () => [] }));
vi.mock("@/data/reviews", () => ({ listFeaturedReviews: async () => [], reviewTourOptions: async () => [] }));
vi.mock("@/settings/read", () => ({ getSiteSettings: async () => resolveSettings({}) }));

const photo: HeroImage = { url: "/hero.webp", alt: "시험용 히어로", width: 800, height: 600 };
const story: StoryListItem = {
  slug: "sample-story",
  title: "시험용 공개 글",
  summary: "글 소개",
  publishedAt: "2026-12-10",
  publishedAtIso: "2026-12-10T00:00:00Z",
  tags: [],
  thumbVariant: "sea-a",
};

async function home(images: HeroImage[], stories: StoryListItem[], rotate = false) {
  vi.stubEnv("VERCEL_ENV", "preview");
  getPublicHero.mockResolvedValue({ images, rotate });
  listStories.mockResolvedValue(stories);
  return new JSDOM(renderToStaticMarkup(await HomePage())).window.document;
}

afterEach(() => vi.unstubAllEnvs());

describe("홈 소개와 대표 Story", () => {
  it("공개 이미지와 글이 없어도 소개와 탐색을 제공한다", async () => {
    const page = await home([], []);
    expect(page.querySelector("[data-editorial-hero] h1")).not.toBeNull();
    expect(page.querySelector("[data-editorial-hero] img")).toBeNull();
    expect(page.querySelector("#home-featured")).toBeNull();
    expect(page.querySelector('a[href="/story"]')).not.toBeNull();
  });

  it("선택한 히어로와 별도의 글 표지를 각 영역에서 표시한다", async () => {
    const page = await home([photo], [{ ...story, cover: { src: "/story.webp", alt: "시험용 표지" } }]);
    expect(page.querySelector('[data-editorial-hero] img[src="/hero.webp"]')).not.toBeNull();
    expect(page.querySelector('section[aria-labelledby="home-featured"] img[src="/story.webp"]')).not.toBeNull();
  });

  it("전환 후보와 같은 표지를 생략해도 대표 글로 이동할 수 있다", async () => {
    const second = { ...photo, url: "/second.webp" };
    const page = await home([photo, second], [{ ...story, cover: { src: second.url, alt: second.alt } }], true);
    const feature = page.querySelector('section[aria-labelledby="home-featured"]');
    expect(page.querySelector('[aria-roledescription="캐러셀"]')).not.toBeNull();
    expect(feature?.querySelector("img")).toBeNull();
    expect(feature?.querySelector('a[href="/story/sample-story"]')?.textContent).toBe(story.title);
  });
});
