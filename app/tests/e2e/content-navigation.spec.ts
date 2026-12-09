import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
test("JavaScript 없이 Story 목록·다음 페이지를 탐색한다", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/story`);
  await expect(page.locator('main a[href^="/story/"]').first()).toBeVisible();
  const next = page.getByRole("link", { name: "2페이지", exact: true });
  await expect(next).toHaveAttribute("href", "/story?page=2");
  await next.click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${baseURL}/story?page=2`);
  await expect(page.locator('main a[href^="/story/"]').first()).toBeVisible();
  await context.close();
});
test("시리즈 현재 회차·접기·키보드·모바일 넘침", async ({ page }, info) => {
  await page.goto("/dev/content-navigation");
  await expect(page.locator('details [aria-current="page"]')).toContainText("EP2");
  await expect(page.getByRole("navigation", { name: "시리즈 이전·다음" }).getByRole("link")).toHaveCount(2);
  const summary = page.locator("summary");
  await summary.focus(); await page.keyboard.press("Enter");
  await expect(page.locator("details")).not.toHaveAttribute("open");
  await page.keyboard.press("Enter");
  await expect(page.locator("details")).toHaveAttribute("open");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await mkdir("artifacts/renewal", { recursive: true });
  await page.screenshot({ path: `artifacts/renewal/series-${info.project.name}.png`, fullPage: true });
});
test("없는 시리즈 허브는 빈 200 페이지 대신 404", async ({ request }) => {
  expect((await request.get("/story/series/not-a-series")).status()).toBe(404);
});
