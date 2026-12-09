import { describe, expect, it } from "vitest";
import { safeContentHref, sanitizeBody } from "./body";
import { contentLinkProps } from "./linkPolicy";
const origin = "https://www.example.com";
describe("본문 링크 경계", () => {
  it.each(["//evil.test", "/a/..//evil.test", "/\\evil.test", "/%2f%2fevil.test", "/%5cevil.test", "/a\nb", "javascript:alert(1)", "data:text/html,x", "https://u:p@example.com", "http://example.com"])("위험한 주소 거부: %s", href => { expect(safeContentHref(href)).toBeNull(); });
  it("내부 절대/상대 주소는 같은 탭의 follow 링크다", () => {
    expect(contentLinkProps("https://www.example.com/story/a?x=1#body", origin)).toEqual({ href: "/story/a?x=1#body" });
    expect(contentLinkProps("https://www.example.com//evil.test", origin)).toBeNull();
    expect(contentLinkProps("/story/a", origin)).toEqual({ href: "/story/a" });
    expect(contentLinkProps("https://www.example.com.evil.test/a", origin)?.target).toBe("_blank");
  });
  it("검증된 공식 출처와 분류되지 않은 외부 링크를 구분한다", () => {
    expect(contentLinkProps("https://etravel.gov.ph/", origin)?.rel).toBe("noopener noreferrer");
    expect(contentLinkProps("https://etravel.gov.ph.evil.test/", origin)?.rel).toContain("nofollow");
  });
  it("서버 sanitizer가 내부 링크를 보존한다", () => {
    const result = sanitizeBody({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "관련 글", marks: [{ type: "link", attrs: { href: "/story/a" } }] }] }] });
    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).toContain('/story/a');
  });
});
