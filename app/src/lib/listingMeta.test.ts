import { expect, it } from "vitest";
import { listingMeta } from "./listingMeta";
it("목록의 두 번째 페이지는 자체 canonical, 필터는 noindex", () => {
  expect(listingMeta("/story", 20, { page: "2" }, 9).alternates?.canonical).toBe("/story?page=2");
  expect(listingMeta("/story", 20, { page: "-1" }, 9).alternates?.canonical).toBe("/story");
  expect(listingMeta("/story", 20, { tag: "바다" }, 9).robots).toEqual({ index: false, follow: true });
});
