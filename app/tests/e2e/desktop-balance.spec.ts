import { expect, test } from "@playwright/test";

test("큰 화면에서도 히어로·본문·헤더·푸터는 같은 중앙 폭을 쓴다", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1440", "큰 화면 폭 전용 검사");
  for (const width of [1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    const containers = [page.locator('main section[aria-label="소개"] > div'), page.locator('#contact > div'), page.getByRole('banner').locator(':scope > div').first(), page.getByRole('contentinfo').locator(':scope > div').first()];
    const boxes = await Promise.all(containers.map((el) => el.evaluate((node) => { const b=node.getBoundingClientRect(); return { x:b.x, width:b.width }; })));
    expect(boxes).toHaveLength(4);
    for (const box of boxes) {
      expect(box.width).toBeLessThanOrEqual(1297);
      expect(Math.abs(box.x - (width-box.width)/2)).toBeLessThan(1);
      expect(Math.abs(box.width-boxes[0]!.width)).toBeLessThan(1);
    }
  }
});

test("About 이미지와 Contact 연락처는 PC에서 오른쪽, 좁은 화면에서 아래에 배치된다", async ({ page }, testInfo) => {
  await page.goto("/about");
  const heading = page.locator("#about-title");
  const title = await heading.boundingBox();
  expect(title).not.toBeNull();
  const wide = (page.viewportSize()?.width ?? 0) > 1000;
  if (await page.locator("[data-about-editorial]").count()) {
    await expect(page.locator("main figure")).toHaveCount(0);
    expect(await heading.evaluate((element) => getComputedStyle(element).textAlign)).toBe("center");
  } else {
    const figure = await page.locator("main figure").boundingBox();
    expect(figure).not.toBeNull();
    if (wide) expect(figure!.x).toBeGreaterThan(title!.x + title!.width);
    else expect(figure!.y).toBeGreaterThan(title!.y + title!.height);
  }
  const contactTitle = await page.locator('#contact-title').boundingBox();
  const email = await page.locator('#contact a[href^="mailto:"]').first().boundingBox();
  if (wide) expect(email!.x).toBeGreaterThan(contactTitle!.x+contactTitle!.width);
  else expect(email!.y).toBeGreaterThan(contactTitle!.y+contactTitle!.height);
  await expect(page.getByRole('heading', {level:1})).toHaveCount(1);
  await page.screenshot({path:`artifacts/brand-ui/about-${testInfo.project.name}.png`,fullPage:true});
});
