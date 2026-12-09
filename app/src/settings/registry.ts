import { NAVIGATION_COPY } from "@/config/contentNavigation";
/**
 * 사이트 설정 목록 (SCREEN-SPEC §7.6). 어떤 값을 어디서 고칠 수 있는지의 단일 출처다.
 * - 잘못된 값은 기본값을 쓴다. 빈 값은 기본값 복원이 원칙이며, emptyBehavior가 hide인 선택 문구만 숨긴다.
 * - 레이아웃·색·글꼴은 설정에 없다 (SCREEN-SPEC §2: 고정 디자인은 개발 요청).
 * - 순수 코드라 서버 액션·화면·시험이 같은 규칙을 쓴다.
 */
export type SettingType = "text" | "lines" | "email" | "url" | "choice" | "verification";
export type SettingGroup = "home" | "story" | "films" | "travel" | "contact" | "footer" | "seo";

export interface SettingDef {
  key: string;
  group: SettingGroup;
  label: string;
  /** 어느 화면의 어느 요소에 쓰이는지 (SCREEN-SPEC 요소 ID) */
  usedAt: string;
  type: SettingType;
  /** text·email 은 전체 글자 수, lines 는 한 줄당 글자 수 */
  maxLength: number;
  /** lines 일 때 최대 줄 수 */
  maxLines?: number;
  default: string;
  /** 선택 문구: 저장된 빈 문자열은 기본값 복원이 아니라 숨김이다. 미설정은 default를 유지한다. */
  emptyBehavior?: "hide";
  hint?: string;
  /** url 일 때 허용하는 사이트(호스트 이름). 이 밖의 주소는 거부한다 */
  hosts?: readonly string[];
  /** 브랜드 핵심 문구: 저장 전 확인을 받는다 (SCREEN-SPEC §12 결정 1) */
  brandCore?: boolean;
  /** choice 일 때 고를 수 있는 값과 화면 표기 */
  options?: readonly { value: string; label: string }[];
}

export const SETTING_GROUPS: { id: SettingGroup; title: string }[] = [
  { id: "home", title: "홈" },
  { id: "story", title: "Story" },
  { id: "films", title: "Films (AI 영상)" },
  { id: "travel", title: "여행 추천" },
  { id: "contact", title: "연락" },
  { id: "footer", title: "푸터" },
  { id: "seo", title: "검색·공유" },
];

import { filmsConfig } from "@/config/films";
import { travelConfig } from "@/config/travel";
import { siteConfig } from "@/config/site";
import { legacyHomeSeo } from "@/config/pageSeo";

/** 첫 주소의 기존 키를 유지해 운영 설정을 그대로 읽는다. */
export const INSTAGRAM_KEYS = ["social.instagram", "social.instagram2", "social.instagram3"] as const;
export const STORY_SUBTITLE_DEFAULT = "바다와 창작 사이에서 기록합니다.";

export const SETTINGS: SettingDef[] = [
  ...Object.entries(NAVIGATION_COPY).map(([name, value]): SettingDef => ({ key: `navigation.${name}`, group: "seo", label: `콘텐츠 탐색 · ${value}`, usedAt: "Story·Films 상세/모아보기", type: "text", maxLength: 80, default: value })),
  {
    key: "home.slogan",
    group: "home",
    label: "영문 슬로건",
    usedAt: "홈 히어로 제목 (HOME-02)",
    type: "text",
    maxLength: 60,
    default: "Dive deeper. Create beyond.",
    hint: "두 문장, 마침표로 끝납니다. 두 번째 문장의 마지막 단어가 강조색으로 보입니다.",
    brandCore: true,
  },
  {
    key: "home.headline",
    group: "home",
    label: "한국어 헤드라인",
    usedAt: "홈 히어로 (HOME-03)",
    type: "lines",
    maxLength: 24,
    maxLines: 2,
    default: "바다에서는 더 깊이,\n상상 속에서는 더 멀리.",
    hint: "최대 2줄, 한 줄 24자까지",
  },
  {
    key: "home.lead",
    group: "home",
    label: "소개문",
    usedAt: "홈 히어로 (HOME-04)",
    type: "lines",
    maxLength: 40,
    maxLines: 2,
    default: "프리다이빙 강사이자 AI 크리에이터, 이동규입니다.\n한 번의 호흡과 하나의 아이디어로 새로운 세계를 탐험합니다.",
    hint: "최대 2줄, 한 줄 40자까지",
  },
  {
    key: "story.subtitle",
    group: "story",
    label: "Story 목록 소개 문구",
    usedAt: "Story 목록 제목 오른쪽 (STORY-01)",
    type: "text",
    maxLength: 100,
    default: STORY_SUBTITLE_DEFAULT,
    emptyBehavior: "hide",
    hint: "목록 페이지에 표시할 한 줄 소개입니다. 홈의 Story 소개 문구에는 영향을 주지 않습니다.",
  },
  {
    key: "films.title",
    group: "films",
    label: "Films 제목",
    usedAt: "Films 목록 제목, 홈 Films 구역 제목 (FILMS-01, HOME-24)",
    type: "lines",
    maxLength: 20,
    maxLines: 2,
    default: filmsConfig.title.join("\n"),
    hint: "최대 2줄, 한 줄 20자까지",
  },
  {
    key: "films.subtitle",
    group: "films",
    label: "Films 부제",
    usedAt: "Films 목록 제목 아래, 홈 Films 구역 (FILMS-01, HOME-24)",
    type: "text",
    maxLength: 100,
    default: filmsConfig.subtitle,
  },
  {
    key: "films.aiNotice",
    group: "films",
    label: "AI 제작 표기 문구",
    usedAt: "모든 작품 상세의 영상 바로 아래 (FILMD-13)",
    type: "text",
    maxLength: 100,
    default: filmsConfig.aiNotice,
    hint: "앞에 “AI 제작 ·”이 자동으로 붙습니다. 작품마다 끌 수 없습니다. 규강 님이 확정해 주세요.",
  },
  {
    key: "films.calloutTitle",
    group: "films",
    label: "AI 특강 소식 띠 제목",
    usedAt: "Films 목록·작품 상세 하단 (FILMS-09, FILMD-11)",
    type: "text",
    maxLength: 60,
    default: filmsConfig.callout.title,
  },
  {
    key: "films.calloutBody",
    group: "films",
    label: "AI 특강 소식 띠 안내문",
    usedAt: "Films 목록·작품 상세 하단 (FILMS-09, FILMD-11)",
    type: "text",
    maxLength: 200,
    default: filmsConfig.callout.body,
    hint: "버튼은 제목이 채워진 메일 창을 열 뿐이며, 서버에 저장하지 않습니다.",
  },
  {
    key: "travel.title",
    group: "travel",
    label: "여행 추천 제목",
    usedAt: "여행 추천 목록 제목 (TRAVEL-02)",
    type: "lines",
    maxLength: 20,
    maxLines: 2,
    default: travelConfig.title.join("\n"),
    hint: "최대 2줄, 한 줄 20자까지",
  },
  {
    key: "travel.subtitle",
    group: "travel",
    label: "여행 추천 부제",
    usedAt: "여행 추천 목록 제목 아래 (TRAVEL-02)",
    type: "text",
    maxLength: 100,
    default: travelConfig.subtitle,
  },
  {
    key: "travel.empty",
    group: "travel",
    label: "여행 추천 빈 상태 문구",
    usedAt: "공개된 여행 추천이 없을 때 직접 주소로 열었을 때 (TRAVEL-09)",
    type: "text",
    maxLength: 60,
    default: travelConfig.empty,
  },
  {
    key: "contact.email",
    group: "contact",
    label: "연락 이메일",
    usedAt: "Contact 영역, 메일 링크 (CONTACT-02, 06)",
    type: "email",
    maxLength: 120,
    default: "contact@example.com",
    hint: "방문자가 문의를 보낼 주소입니다. 기본값은 시험용 주소라 실제 메일이 가지 않습니다.",
  },
  {
    key: "contact.intro",
    group: "contact",
    label: "Contact 안내문",
    usedAt: "Contact 영역 (CONTACT-03)",
    type: "lines",
    maxLength: 40,
    maxLines: 2,
    default: "프리다이빙 문의부터 새로운 크리에이티브 협업까지.\n당신의 이야기를 들려주세요.",
    hint: "최대 2줄, 한 줄 40자까지",
  },
  ...INSTAGRAM_KEYS.map((key, index): SettingDef => ({
    key,
    group: "contact",
    label: `인스타그램 ${index + 1} 주소`,
    usedAt: "Contact 영역(홈·/contact·About 하단)과 푸터 (CONTACT-07, ABOUT-07, GL-F3)",
    type: "url",
    maxLength: 200,
    hosts: ["instagram.com", "www.instagram.com"],
    default: "",
    hint: "프로필 주소를 넣으면 @계정명으로 표시합니다. 빈 주소는 공개하지 않습니다.",
  })),
  ...([
    { key: "social.facebook", label: "페이스북", hosts: ["facebook.com", "www.facebook.com", "m.facebook.com"] },
    { key: "social.linkedin", label: "링크드인", hosts: ["linkedin.com", "www.linkedin.com"] },
  ]).map(({ key, label, hosts }): SettingDef => ({
    key, group: "contact", label: `${label} 주소`, type: "url", maxLength: 200, hosts, default: "",
    usedAt: "Contact 영역과 푸터 (CONTACT-07, ABOUT-07, GL-F3)",
    hint: "프로필 또는 페이지 주소를 넣어 주세요. 비우면 사이트에 표시하지 않습니다.",
  })),
  {
    key: "social.youtube",
    group: "contact",
    label: "유튜브 주소",
    usedAt: "Contact 영역(홈·/contact·About 하단)과 푸터의 유튜브 로고 링크 (CONTACT-07, ABOUT-07, GL-F3)",
    type: "url",
    maxLength: 200,
    hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    default: "",
    hint: "예: https://www.youtube.com/@채널이름 — 비우면 로고가 보이지 않습니다. 누르면 새 탭으로 열립니다.",
  },
  {
    key: "notify.email",
    group: "contact",
    label: "신청 알림 수신 이메일",
    usedAt: "새 투어 신청·문의가 들어올 때 알림을 받을 주소 (시스템)",
    type: "email",
    maxLength: 120,
    default: "",
    hint: "비우면 알림 메일을 보내지 않습니다. 메일에는 신청 내용이 아니라 어드민 링크만 담깁니다(개인정보 보호). 메일 서비스 연결이 끝나야 실제로 보내집니다.",
  },
  {
    key: "footer.owner",
    group: "footer",
    label: "푸터 이름 표기",
    usedAt: "푸터 저작권 줄 (GL-F2)",
    type: "text",
    maxLength: 40,
    default: "KYU · 이동규",
    hint: "연도는 자동으로 앞에 붙습니다.",
  },
  {
    key: "seo.title",
    group: "seo",
    label: "사이트 제목",
    usedAt: "검색 결과·브라우저 탭의 기본 제목 (홈)",
    type: "text",
    maxLength: 70,
    default: siteConfig.defaultTitle,
  },
  {
    key: "seo.description",
    group: "seo",
    label: "홈 검색 설명",
    usedAt: "홈 검색 결과·공유 미리보기 (다른 페이지는 각 페이지 전용 설명)",
    type: "text",
    maxLength: 160,
    default: siteConfig.description,
  },
  {
    key: "seo.indexing",
    group: "seo",
    label: "검색엔진에 노출",
    usedAt: "robots.txt·모든 공개 페이지의 검색 허용 표시",
    type: "choice",
    maxLength: 3,
    default: "off",
    options: [
      { value: "off", label: "끄기 — 검색엔진이 사이트를 가져가지 않습니다" },
      { value: "on", label: "켜기 — 검색엔진이 사이트를 가져가고 사이트맵을 알립니다" },
    ],
    hint: "운영 주소(www.diverkyu.com)에서만 동작합니다. 프리뷰·임시 주소는 항상 막혀 있습니다. 바꾸면 몇 분 안에 robots.txt 에 반영됩니다.",
  },
  {
    key: "seo.verify.google",
    group: "seo",
    label: "구글 서치콘솔 소유 확인",
    usedAt: "모든 페이지 head 의 google-site-verification 태그",
    type: "verification",
    maxLength: 300,
    default: "",
    hint: "서치콘솔이 주는 <meta name=\"google-site-verification\" content=\"…\"> 한 줄을 통째로 붙여 넣어도 됩니다. content 값만 저장합니다.",
  },
  {
    key: "seo.verify.naver",
    group: "seo",
    label: "네이버 서치어드바이저 소유 확인",
    usedAt: "모든 페이지 head 의 naver-site-verification 태그",
    type: "verification",
    maxLength: 300,
    default: "",
    hint: "서치어드바이저 > 소유확인 > HTML 태그의 한 줄을 통째로 붙여 넣어도 됩니다.",
  },
  {
    key: "seo.verify.naver.collaborator",
    group: "seo",
    label: "네이버 공동 작업자 소유 확인 (추가)",
    usedAt: "기존 소유자 태그를 유지하며 naver-site-verification 태그 추가",
    type: "verification",
    maxLength: 300,
    default: "",
    hint: "공동 작업자 본인 계정에서 발급된 HTML 태그를 붙여 넣으세요. 기존 소유 확인 값을 덮어쓰지 않습니다. 저장 후 본인 계정의 소유확인 버튼을 눌러야 합니다.",
  },
  {
    key: "seo.verify.bing",
    group: "seo",
    label: "빙 웹마스터 소유 확인",
    usedAt: "모든 페이지 head 의 msvalidate.01 태그",
    type: "verification",
    maxLength: 300,
    default: "",
    hint: "구글 서치콘솔에서 가져오기로 등록하면 비워 둬도 됩니다. 직접 등록할 때만 HTML 메타 태그 한 줄을 붙여 넣습니다.",
  },
];

export const SETTINGS_BY_KEY: Record<string, SettingDef> = Object.fromEntries(SETTINGS.map((s) => [s.key, s]));

export type ResolvedSettings = Record<string, string>;

export function defaultSettings(): ResolvedSettings {
  return Object.fromEntries(SETTINGS.map((s) => [s.key, s.default]));
}

const EMAIL = /^[^\s@?&,;<>"']+@[^\s@?&,;<>"']+\.[^\s@?&,;<>"']+$/;

export type Validation = { ok: true; value: string } | { ok: false; error: string };

/** 입력값을 정리하고 검사한다. 빈 값의 복원/숨김 의미는 각 설정의 emptyBehavior를 따른다. */
export function validateSetting(def: SettingDef, raw: string): Validation {
  const text = raw.replace(/\r\n/g, "\n");
  if (def.type === "lines") {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return { ok: true, value: "" };
    if (lines.length > (def.maxLines ?? 1)) return { ok: false, error: `${def.maxLines ?? 1}줄까지 쓸 수 있습니다.` };
    if (lines.some((l) => l.length > def.maxLength)) return { ok: false, error: `한 줄은 ${def.maxLength}자까지 쓸 수 있습니다.` };
    return { ok: true, value: lines.join("\n") };
  }
  const value = text.trim();
  if (!value) return { ok: true, value: "" };
  if (value.includes("\n")) return { ok: false, error: "줄바꿈 없이 한 줄로 입력해 주세요." };
  if (value.length > def.maxLength) return { ok: false, error: `${def.maxLength}자까지 쓸 수 있습니다.` };
  if (def.type === "email" && !EMAIL.test(value)) return { ok: false, error: "이메일 주소 형식이 올바르지 않습니다." };
  if (def.type === "url") return validateUrl(def, value);
  if (def.type === "choice") return def.options?.some((o) => o.value === value) ? { ok: true, value } : { ok: false, error: "고를 수 있는 값이 아닙니다." };
  if (def.type === "verification") return validateVerification(value);
  return { ok: true, value };
}

/** 소유 확인 값: 공개 문자열이지만 head 에 그대로 들어가므로 글자 종류를 좁힌다 */
const VERIFICATION_VALUE = /^[A-Za-z0-9_\-+/=.:]{6,120}$/;

/**
 * 검색엔진 소유 확인 값 검사. 서비스가 주는 `<meta name="…" content="값">` 한 줄을 붙여 넣어도 content 만 꺼낸다.
 * 저장하는 값은 content 문자열이다.
 */
export function validateVerification(value: string): Validation {
  const content = /content\s*=\s*["']([^"']*)["']/i.exec(value)?.[1]?.trim() ?? (value.startsWith("<") ? "" : value);
  if (!content || !VERIFICATION_VALUE.test(content)) return { ok: false, error: "소유 확인 값 형식이 아닙니다. 서비스가 준 메타 태그 한 줄 또는 content 값만 붙여 넣어 주세요." };
  return { ok: true, value: content };
}

/**
 * 링크 주소 검사: https 로만 열고(앞에 https:// 가 없으면 붙인다), 허용한 사이트만 받으며, 계정 정보가 든 주소는 거부한다.
 * 저장하는 값은 정리된 주소(URL 표준 형식)다.
 */
function validateUrl(def: SettingDef, value: string): Validation {
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, error: "주소 형식이 올바르지 않습니다." };
  }
  const site = def.hosts?.[0]?.replace(/^www\./, "") ?? "";
  if (url.protocol !== "https:") return { ok: false, error: "https 로 시작하는 주소만 쓸 수 있습니다." };
  if (url.username || url.password) return { ok: false, error: "주소 형식이 올바르지 않습니다." };
  if (def.hosts && !def.hosts.includes(url.hostname.toLowerCase())) return { ok: false, error: `${site} 주소만 쓸 수 있습니다.` };
  if (url.pathname === "/" && !url.search) return { ok: false, error: "계정이나 채널 주소까지 넣어 주세요." };
  if (INSTAGRAM_KEYS.some((key) => key === def.key)) {
    const handle = url.pathname.split("/").filter(Boolean);
    if (handle.length !== 1 || !/^[A-Za-z0-9._]{1,30}$/.test(handle[0]!) || ["p", "reel", "reels", "stories", "explore", "accounts", "direct", "tv"].includes(handle[0]!.toLowerCase())) {
      return { ok: false, error: "게시물 주소가 아닌 인스타그램 프로필 주소를 넣어 주세요." };
    }
    url.search = "";
    url.hash = "";
  }
  const clean = url.toString();
  if (clean.length > def.maxLength) return { ok: false, error: `${def.maxLength}자까지 쓸 수 있습니다.` };
  return { ok: true, value: clean };
}

/**
 * 저장된 값과 기본값을 합친다. 저장된 값이 지금 규칙에 맞지 않으면(규칙이 바뀐 경우 등) 기본값을 쓴다.
 * 모르는 키는 무시한다.
 */
export function resolveSettings(stored: Record<string, string>): ResolvedSettings {
  const result = defaultSettings();
  for (const def of SETTINGS) {
    const value = stored[def.key];
    if (value === undefined) continue;
    if (def.key === "seo.title" && value === legacyHomeSeo.title) continue;
    if (def.key === "seo.description" && value === legacyHomeSeo.description) continue;
    const checked = validateSetting(def, value);
    if (checked.ok && (checked.value || def.emptyBehavior === "hide")) result[def.key] = checked.value;
  }
  return result;
}

/** 영문 슬로건을 히어로의 두 줄로 나눈다. 두 번째 줄의 마지막 단어가 강조 대상이다. 형식이 다르면 한 줄로 보여 준다 */
export function splitSlogan(slogan: string): { line1: string; line2Lead: string; accent: string } {
  const sentences = slogan.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length < 2) return { line1: slogan.trim(), line2Lead: "", accent: "" };
  const second = sentences.slice(1).join(" ");
  const words = second.split(" ");
  const accent = words.pop() ?? "";
  return { line1: sentences[0]!, line2Lead: words.join(" "), accent };
}
