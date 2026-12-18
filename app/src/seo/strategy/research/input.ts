import { AppError } from "@/lib/errors";
import { FIELD_LABELS, validDate, type ContentField } from "@/seo/model";

export type ResearchField = Exclude<ContentField, "unknown">;
export const MAX_GROUPS = 5;
const MAX_LENGTH = 80;
const control = /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u;
const identifier = /@|(?:\+?82[ .-]?)?0?1[016789][ .-]?\d{3,4}[ .-]?\d{4}|\d{6}[ -]?[1-8]\d{6}/u;

export function keyword(value: unknown) {
  if (typeof value === "string" && !control.test(value)) {
    const original = value.trim();
    const key = original.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase();
    if (key && Array.from(original).length <= MAX_LENGTH && Array.from(key).length <= MAX_LENGTH && !identifier.test(key)) {
      return { original, key };
    }
  }
  throw new AppError("validation", "개인 식별 정보 없이 검색어를 1~80자로 입력해 주세요.");
}

export function checkPeriod(start: string, end: string, asOf: string) {
  if (![start, end, asOf].every(d => typeof d === "string" && validDate(d)) ||
      start > end || end > asOf) {
    throw new AppError("validation", "조회 시작일과 마지막 완료일을 확인해 주세요.");
  }
}

// The caller supplies the last complete calendar day for the selected source.
export function researchInput(input: {
  field: string; seeds: unknown; start: string; end: string; market?: string; language?: string;
}, asOf: string) {
  const { field, seeds, start, end, market = "KR", language = "ko" } = input;
  checkPeriod(start, end, asOf);
  if (typeof field !== "string" || !Object.hasOwn(FIELD_LABELS, field) || field === "unknown" ||
      typeof market !== "string" || !/^[A-Z]{2}$/.test(market) ||
      typeof language !== "string" || !/^[a-z]{2}$/.test(language) ||
      !Array.isArray(seeds) || !seeds.length || seeds.length > MAX_GROUPS) {
    throw new AppError("validation", "분야, 시장, 언어와 최대 5개 검색어를 확인해 주세요.");
  }
  const unique = new Map<string, ReturnType<typeof keyword>>();
  for (const seed of seeds) {
    const term = keyword(seed);
    if (!unique.has(term.key)) unique.set(term.key, term);
  }
  return { field: field as ResearchField, start, end, market, language, seeds: [...unique.values()] };
}
