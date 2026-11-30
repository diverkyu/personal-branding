import { test, expect } from "@playwright/test";

test("소셜 계정 3개 추가·제거·재추가와 공개 이름 표시", async ({ page }, testInfo) => {
  await page.goto("/dev/social");
  const form = page.locator("#social-fixture");
  await expect(form.locator('input[type="url"]')).toHaveCount(1);
  await form.getByRole("button", { name: /계정 추가/ }).click();
  await form.getByLabel("인스타그램 2 주소", { exact: true }).fill("https://instagram.com/example.second");
  await form.getByRole("button", { name: /계정 추가/ }).click();
  await form.getByLabel("인스타그램 3 주소", { exact: true }).fill("https://instagram.com/example.third");
  await expect(form.getByRole("button", { name: /계정 추가/ })).toBeDisabled();
  await form.getByRole("button", { name: "인스타그램 2 주소 제거" }).click();
  await expect(form.locator('[name="v_social.instagram2"]')).toHaveValue("");
  await expect(form.getByLabel("인스타그램 3 주소", { exact: true })).toHaveValue("https://instagram.com/example.third");
  await form.getByRole("button", { name: /계정 추가/ }).click();
  await expect(form.getByLabel("인스타그램 2 주소", { exact: true })).toHaveValue("");
  await expect(form.locator('[name="ver_social.instagram"]')).toHaveValue("1");
  for (const name of ["@example.dive", "@example.film", "@example.life", "페이스북", "링크드인"]) {
    await expect(page.locator('main [aria-label="SNS"]').first().getByRole("link").filter({ hasText: name })).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `artifacts/brand-ui/social-${testInfo.project.name}.png`, fullPage: true });
});
