import type { BodyDoc } from "./body";

/** 같은 문구가 반복되어도 각 소제목을 문서 안의 고유한 위치로 연결한다. */
export function articleOutline(doc: BodyDoc) {
  return doc.content.flatMap((block, index) => {
    if (block.type !== "heading") return [];
    const title = (block.content ?? []).map((node) => node.type === "text" ? node.text : " ").join("").trim();
    return title ? [{ index, title, level: block.attrs.level, id: `story-heading-${index + 1}` }] : [];
  });
}
