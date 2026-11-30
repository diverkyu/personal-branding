import { test, expect } from "@playwright/test";

test("히어로 후보 검색·추가·제거·순서와 대표 이미지", async ({ page }, testInfo) => {
  await page.goto("/dev/hero");
  const form = page.locator("#hero-fixture");
  const candidates = form.getByRole("list", { name: "히어로 후보", exact: true });
  const results = form.getByRole("list", { name: "미디어 검색 결과" });
  await expect(candidates.locator("li")).toHaveCount(1);
  await expect(results).toHaveCount(0);
  await expect(form.getByRole("checkbox")).toBeDisabled();
  await form.getByRole("button", { name: "미디어에서 후보 추가" }).click();
  await expect(results.locator("li")).toHaveCount(12);
  await form.getByRole("button", { name: "다음", exact: true }).click();
  await expect(results.locator("li")).toHaveCount(12);
  await expect(results.getByRole("button").first()).toHaveAccessibleName("시험 이미지 13 후보 추가");
  await form.getByLabel("이미지 설명 검색").fill("26");
  await form.getByLabel("이미지 설명 검색").press("Enter");
  await expect(results.locator("li")).toHaveCount(1);
  await results.getByRole("button", { name: "시험 이미지 26 후보 추가" }).click();
  await expect(candidates.locator("li")).toHaveCount(2);
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: "2번 후보 위로" }).click();
  await expect(candidates.locator("li").first()).toContainText("시험 이미지 26");
  await form.getByRole("button", { name: "1번 후보 대표로 선택" }).click();
  await expect(form.locator('[name="media"]')).toHaveValue(/000000000026$/);
  expect(await form.evaluate((node) => new FormData(node as HTMLFormElement).getAll("candidate"))).toEqual([
    "10000000-0000-4000-8000-000000000026", "10000000-0000-4000-8000-000000000001",
  ]);
  await form.getByLabel("이미지 설명 검색").fill("");
  await form.getByRole("button", { name: "검색", exact: true }).click();
  for (const n of [2, 3, 4]) await results.getByRole("button", { name: `시험 이미지 ${n} 후보 추가`, exact: true }).click();
  await expect(candidates.locator("li")).toHaveCount(5);
  await expect(results.getByRole("button", { name: "시험 이미지 5 후보 추가", exact: true })).toBeDisabled();
  await form.getByRole("button", { name: "1번 후보 제거" }).click();
  await expect(form.locator('[name="media"]')).toHaveValue(/000000000001$/);
  await expect(results.getByRole("button", { name: "시험 이미지 5 후보 추가", exact: true })).toBeEnabled();
  await form.getByRole("button", { name: "기본 일러스트 사용" }).click();
  await expect(form.locator('[name="media"]')).toHaveValue("");
  await expect(form.getByRole("checkbox")).not.toBeChecked();
  await expect(candidates.locator("li")).toHaveCount(4);
  await form.getByLabel("이미지 설명 검색").fill("실패");
  await form.getByRole("button", { name: "검색", exact: true }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.getByLabel("이미지 설명 검색").fill("없는 이미지");
  await form.getByRole("button", { name: "검색", exact: true }).click();
  await expect(form.getByText(/검색 결과가 없습니다/)).toBeVisible();
  await expect(form.getByRole("alert")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `artifacts/brand-ui/hero-picker-${testInfo.project.name}.png`, fullPage: true });
});

test("히어로 전환·일시정지·수동 탐색과 단일 이미지 요청", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  await page.goto("/dev/hero");
  const hero = page.getByRole("region", { name: "홈 히어로 이미지", exact: true });
  await hero.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(hero.getByRole("img")).toHaveCount(1);
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 1");
  await expect(hero.getByRole("img")).toHaveAttribute("fetchpriority", "high");
  await expect(hero.getByRole("group")).toHaveAttribute("aria-live", "off");
  await page.clock.fastForward(6100);
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 2");
  await expect(hero.getByRole("img")).toHaveAttribute("fetchpriority", "auto");
  await hero.getByRole("button", { name: "일시정지", exact: true }).click();
  await page.mouse.move(0, 0);
  await page.clock.fastForward(13000);
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 2");
  await hero.getByRole("button", { name: "다음 히어로 이미지" }).click();
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 3");
  await hero.getByRole("button", { name: "이전 히어로 이미지" }).click();
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 2");
  await expect(hero.getByRole("img")).toHaveCount(1);
});

test("동작 줄이기 설정은 자동 전환 없이 직접 탐색", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/dev/hero");
  const hero = page.getByRole("region", { name: "홈 히어로 이미지", exact: true });
  await hero.scrollIntoViewIfNeeded();
  await expect(hero.getByRole("button", { name: "자동 전환 꺼짐" })).toBeDisabled();
  await page.clock.fastForward(15000);
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 1");
  await hero.getByRole("button", { name: "다음 히어로 이미지" }).click();
  await expect(hero.getByRole("img")).toHaveAttribute("alt", "시험 이미지 2");
});

test("히어로 이미지 로딩 실패 시 기존 일러스트로 복구", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/images/kyu-share.png?fixture=*", (route) => route.abort());
  await page.goto("/dev/hero");
  const hero = page.getByRole("region", { name: "홈 히어로 이미지", exact: true });
  await hero.scrollIntoViewIfNeeded();
  await expect(hero.getByRole("img", { name: "깊은 바닷속으로 내려가는 다이버의 콘셉트 일러스트" })).toBeVisible();
  await expect(hero.locator("img")).toHaveCount(0);
});
