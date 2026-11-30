/** 홈 히어로의 후보·대표 이미지·전환 설정. 기존 site_settings JSON을 확장하며 이전 단일 이미지 값도 읽는다. */
import { AppError } from "@/lib/errors";

export const HERO_SETTING_KEY = "home.heroImage";
export const HERO_RECOMMENDED = { width: 1280, height: 1560 } as const;
export const HERO_MAX_CANDIDATES = 5;
export const HERO_INTERVAL_MS = 6000;
export const HERO_LIBRARY_PAGE_SIZE = 12;

export interface HeroSelection {
  mediaId: string | null;
  candidates: string[];
  rotate: boolean;
}
export interface HeroState {
  /** 이전 버전도 대표 이미지는 읽을 수 있도록 같은 필드를 유지한다. */
  published: string | null;
  candidates: string[];
  rotate: boolean;
  draft: HeroSelection | null;
}
export const EMPTY_HERO: HeroState = { published: null, candidates: [], rotate: false, draft: null };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idOrNull = (v: unknown): string | null => (typeof v === "string" && UUID.test(v) ? v.toLowerCase() : null);

function readSelection(raw: Record<string, unknown>, primary: unknown): HeroSelection {
  const mediaId = idOrNull(primary);
  // 대표 이미지가 목록에서 빠지거나 구버전 값이어도 기존 공개 이미지를 잃지 않는다.
  const ids = Array.isArray(raw.candidates) ? raw.candidates.map(idOrNull).filter((id): id is string => id !== null) : [];
  const bounded = [...new Set(ids)].slice(0, HERO_MAX_CANDIDATES);
  const candidates = mediaId && !bounded.includes(mediaId) ? [mediaId, ...bounded].slice(0, HERO_MAX_CANDIDATES) : bounded;
  return { mediaId, candidates, rotate: raw.rotate === true && mediaId !== null && candidates.length > 1 };
}

/** 깨진 저장 값은 공개 페이지를 깨뜨리지 않는다. */
export function readHeroState(value: string | undefined | null): HeroState {
  if (!value) return EMPTY_HERO;
  try {
    const raw: unknown = JSON.parse(value);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return EMPTY_HERO;
    const r = raw as Record<string, unknown>;
    const selected = readSelection(r, r.published);
    const draftRaw = r.draft;
    const draft = draftRaw && typeof draftRaw === "object" && !Array.isArray(draftRaw) ? readSelection(draftRaw as Record<string, unknown>, (draftRaw as Record<string, unknown>).mediaId) : null;
    return { published: selected.mediaId, candidates: selected.candidates, rotate: selected.rotate, draft };
  } catch { return EMPTY_HERO; }
}
export function writeHeroState(state: HeroState): string { return JSON.stringify(state); }
export function cleanHeroMediaId(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (!UUID.test(v)) throw new AppError("validation", "히어로 이미지를 다시 골라 주세요.");
  return v.toLowerCase();
}
export function cleanHeroSelection(mediaId: string | null, candidates: string[], rotate: boolean): HeroSelection {
  if (candidates.length > HERO_MAX_CANDIDATES) throw new AppError("validation", `히어로 후보는 최대 ${HERO_MAX_CANDIDATES}장입니다.`);
  const ids = candidates.map((id) => cleanHeroMediaId(id));
  if (ids.some((id) => !id) || new Set(ids).size !== ids.length) throw new AppError("validation", "비어 있거나 중복된 후보가 있습니다. 다시 골라 주세요.");
  const cleanId = mediaId ? cleanHeroMediaId(mediaId) : null;
  if (cleanId && !ids.includes(cleanId)) throw new AppError("validation", "대표 이미지를 후보 목록에 추가해 주세요.");
  if (rotate && (!cleanId || ids.length < 2)) throw new AppError("validation", "자동 전환에는 대표 이미지와 후보 2장 이상이 필요합니다.");
  return { mediaId: cleanId, candidates: ids as string[], rotate };
}
export function publishedHero(state: HeroState): HeroSelection {
  return { mediaId: state.published, candidates: state.candidates, rotate: state.rotate };
}
export function editableSelection(state: HeroState): HeroSelection { return state.draft ?? publishedHero(state); }
export function editableHero(state: HeroState): string | null { return editableSelection(state).mediaId; }

/** 대표를 첫 장으로, 나머지는 지정한 순서. 정지 모드에서는 대표 한 장만 공개한다. */
export function visibleHeroIds(selection: HeroSelection): string[] {
  if (!selection.mediaId) return [];
  if (!selection.rotate) return [selection.mediaId];
  const at = selection.candidates.indexOf(selection.mediaId);
  return at < 0 ? [selection.mediaId] : [...selection.candidates.slice(at), ...selection.candidates.slice(0, at)];
}
export function heroProblems(mediaId: string | null, image: { alt: string } | undefined): string[] {
  if (!mediaId) return [];
  if (!image) return ["고른 이미지가 삭제되었거나 없습니다. 다른 이미지를 골라 주세요."];
  if (!image.alt.trim()) return ["이미지에 대체 텍스트가 없습니다. 어드민 > 미디어에서 입력해 주세요."];
  return [];
}
