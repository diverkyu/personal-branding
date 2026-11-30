import { expect, test } from "@playwright/test";

test("페이지 순서 탭, 입력 보존, Story 숨김 안내, 바로가기", async ({ page }) => {
  await page.goto("/dev/admin-navigation");
  const tabs = page.getByRole("tablist", { name: "사이트 설정 페이지" });
  await expect(tabs.getByRole("tab")).toHaveText(["Home", "About", "Story", "Freediving", "Films", "Contact", "푸터", "검색·공유"]);
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  const field = page.getByLabel("Story 목록 소개 문구", { exact: true });
  await field.fill("");
  await expect(page.getByText("비우고 저장하면 이 문구를 표시하지 않습니다.", { exact: false })).toBeVisible();
  await page.getByRole("tab", { name: "Contact", exact: true }).click();
  await expect(page.getByRole("button", { name: /계정 추가/ })).toBeVisible();
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(field).toHaveValue("");
  await field.fill("저장 전 문구");
  await page.getByRole("tab", { name: "About", exact: true }).click();
  await expect(page.getByRole("link", { name: "About 본문·사진 편집 (새 탭)" })).toHaveAttribute("href", "/admin/about");
  await page.getByRole("tab", { name: "Home", exact: true }).click();
  await expect(page.getByRole("link", { name: "홈 히어로 이미지 관리 (새 탭)" })).toHaveAttribute("href", "/admin/home-hero");
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(field).toHaveValue("저장 전 문구");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
});

test("키보드·직접 링크와 모바일 메뉴", async ({ page }, info) => {
  await page.goto("/dev/admin-navigation#g-story");
  const story = page.getByRole("tab", { name: "Story", exact: true });
  await expect(story).toHaveAttribute("aria-selected", "true");
  await story.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Freediving", exact: true })).toBeFocused();
  await page.getByRole("tab", { name: "Freediving", exact: true }).press("End");
  await expect(page.getByRole("tab", { name: "검색·공유", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "검색·공유", exact: true }).press("Home");
  await expect(page.getByRole("tab", { name: "Home", exact: true })).toBeFocused();
  if (info.project.name === "mobile-390") {
    await expect(page.getByRole("link", { name: "전체 콘텐츠", exact: true }).filter({ visible: true })).toHaveCount(0);
    await page.getByText("메뉴 · 사이트 설정", { exact: true }).click();
    await expect(page.getByRole("link", { name: "전체 콘텐츠", exact: true }).filter({ visible: true })).toBeVisible();
    await page.getByText("메뉴 · 사이트 설정", { exact: true }).click();
  }
  await page.getByTestId("admin-navigation-fixture").screenshot({ path: `artifacts/brand-ui/nav-settings-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test("SEO 상위 메뉴 하나와 활성 탭, 기존 상세 주소 유지", async ({ page }, info) => {
  await page.goto("/dev/admin-navigation?view=seo&section=diagnostics");
  const side = page.getByRole("navigation", { name: "어드민 메뉴", exact: true });
  await expect(side.getByRole("link", { name: "SEO 기술 진단", exact: true })).toHaveCount(0);
  if (info.project.name === "mobile-390") await page.getByText("메뉴 · SEO 현황", { exact: true }).click();
  await expect(side.getByRole("link", { name: "SEO 현황", exact: true }).filter({ visible: true })).toHaveAttribute("aria-current", "page");
  if (info.project.name === "mobile-390") await page.getByText("메뉴 · SEO 현황", { exact: true }).click();
  const tabs = page.getByRole("navigation", { name: "SEO 메뉴", exact: true });
  if (info.project.name === "mobile-390") expect((await side.boundingBox())!.height).toBeLessThan(100);
  await expect(tabs.getByRole("link")).toHaveCount(6);
  await expect(tabs.getByRole("link", { name: "SEO 기술 진단", exact: true })).toHaveAttribute("aria-current", "page");
  for (const link of await tabs.getByRole("link").all()) {
    const box = await link.boundingBox(); expect(box!.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByTestId("admin-navigation-fixture").screenshot({ path: `artifacts/brand-ui/nav-seo-${info.project.name}.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await tabs.getByRole("link", { name: "SEO 기술 진단", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
