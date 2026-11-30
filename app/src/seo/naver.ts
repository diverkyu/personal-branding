import { AppError } from "@/lib/errors";
import { validDate } from "./model";
export const NAVER_FIELDS = {
  registration: { label: "사이트 소유확인", options: { unknown: "미확인", confirmed: "확인 완료", missing: "확인 필요" } },
  sitemap: { label: "사이트맵 제출", options: { unknown: "미확인", submitted: "제출 확인", missing: "미제출" } },
  collection: { label: "수집 요청", options: { unknown: "미확인", requested: "요청 확인 (색인 완료와 별개)" } },
  performance: { label: "원본 성과 자료", options: { unknown: "미확인", available: "자료 있음", empty: "원본에 자료 없음" } },
} as const;
export type NaverInput = Record<keyof typeof NAVER_FIELDS | "observedOn" | "note", string>;
export function cleanNaver(input: NaverInput) {
  if (!validDate(input.observedOn) || input.observedOn > new Date().toISOString().slice(0, 10) || input.note.length > 2000) throw new AppError("validation", "확인일과 메모(2,000자)를 확인해 주세요.");
  for (const key of Object.keys(NAVER_FIELDS) as (keyof typeof NAVER_FIELDS)[]) if (!Object.hasOwn(NAVER_FIELDS[key].options, input[key])) throw new AppError("validation", "네이버 확인 상태를 선택해 주세요.");
  return { observedOn: input.observedOn, note: input.note.trim(), registration: input.registration, sitemap: input.sitemap, collection: input.collection, performance: input.performance };
}
