import { describe, expect, it } from "vitest";
import { collectionsFor, collectionNeighbors, relatedItems, type NavigationItem } from "./relationships";
const item = (slug: string, tags: string[] = [], title = slug): NavigationItem => ({ slug, tags, title, summary: "", publishedAtIso: "2026-12-01T00:00:00Z" });
describe("공개 콘텐츠 탐색", () => {
  it("회차는 발행일이나 slug가 아닌 확인된 태그와 회차 순서를 따른다", () => {
    const tag = ["찬란한 보통의 날들"];
    const published = [item("ep8", tag, "찬란한 보통의 날들 EP8. 첫눈"), item("old-2", tag, "찬란한 보통의 날들 EP.2 둘째"), item("wrong", tag, "다른 시즌 EP1"), item("draft-like", [], "찬란한 보통의 날들 EP3")];
    const c = collectionsFor("films", published)[0]!;
    expect(c.items.map(i => i.slug)).toEqual(["old-2", "ep8"]);
    expect(collectionNeighbors(c, "old-2").previous).toBeUndefined();
    expect(collectionNeighbors(c, "old-2").next?.slug).toBe("ep8");
    expect(collectionNeighbors(c, "ep8").next).toBeUndefined();
    expect(collectionNeighbors(c, "missing")).toEqual({});
  });
  it("빈 허브·단일 회차·삭제된 회차를 만들지 않고 중복 URL을 제거한다", () => {
    expect(collectionsFor("story", [])).toEqual([]);
    const day1 = item("bohol-freediving-tour-day-1-panglao");
    expect(collectionsFor("story", [day1, day1])).toEqual([]);
    const c = collectionsFor("story", [day1, item("bohol-freediving-tour-day-3"), item("another-bohol-trip")])[0]!;
    expect(c.items.map(i => i.slug)).toEqual([day1.slug, "bohol-freediving-tour-day-3"]);
  });
  it("추천은 자기 자신·이미 배치한 글·무관한 글을 제외하며 태그 중복에 영향받지 않는다", () => {
    const current = item("current", ["보홀"]), relevant = item("relevant", ["보홀", "보홀"]);
    const result = relatedItems(current, [current, relevant, relevant, item("excluded", ["보홀"]), item("unrelated", ["AI영상"])], ["excluded"]);
    expect(result.map(i => i.slug)).toEqual(["relevant"]);
    expect(relatedItems(item("no-tags"), [relevant])).toEqual([]);
    expect(relatedItems(current, [item("unrelated", ["AI영상"])])).toEqual([]);
  });
});
