import { expect, test } from "@playwright/test";

for (const query of ["", "?view=research", "?view=review", "?view=plans", "?view=performance", "?view=routines&run=weekly", "?view=routines&run=monthly"]) {
  test("SEO 콘텐츠 전략 비로그인 접근 차단 " + query, async ({ page }) => {
    await page.goto("/admin/seo-strategy" + query);
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByRole("heading", { level: 1, name: "로그인" })).toBeVisible();
  });
}
