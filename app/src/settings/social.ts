/**
 * 연락 영역·푸터가 쓰는 연락처 묶음 (SCREEN-SPEC CONTACT-03·07, ABOUT-07, GL-F3). 순수 함수.
 * 모든 연락 영역이 같은 사이트 설정을 읽도록 한곳에서 만든다 — 어드민에서 바꾸면 홈·/contact·About·푸터가 함께 바뀐다.
 */
import { contactConfig } from "@/config/site";
import { INSTAGRAM_KEYS, type ResolvedSettings } from "./registry";

export type SocialKind = "instagram" | "youtube" | "facebook" | "linkedin";

export interface SocialLink {
  kind: SocialKind;
  /** 플랫폼과 계정을 함께 읽는 이름 */
  label: string;
  displayName: string;
  href: string;
}

const SOCIAL: { kind: SocialKind; key: string; label: string }[] = [
  ...INSTAGRAM_KEYS.map((key) => ({ kind: "instagram" as const, key, label: "인스타그램" })),
  { kind: "youtube", key: "social.youtube", label: "유튜브" },
  { kind: "facebook", key: "social.facebook", label: "페이스북" },
  { kind: "linkedin", key: "social.linkedin", label: "링크드인" },
];

/** 설정에서 검증된 주소만 받는다. 같은 인스타 계정의 주소 변형도 한 번만 표시한다. */
export function socialLinksOf(settings: ResolvedSettings): SocialLink[] {
  const seen = new Set<string>();
  return SOCIAL.flatMap(({ kind, key, label }) => {
    const href = settings[key]?.trim();
    if (!href) return [];
    const displayName = kind === "instagram" ? `@${new URL(href).pathname.split("/").filter(Boolean)[0]}` : label;
    const identity = kind === "instagram" ? displayName.toLowerCase() : href;
    if (seen.has(identity)) return [];
    seen.add(identity);
    return [{ kind, label: kind === "instagram" ? `${label} ${displayName}` : label, displayName, href }];
  });
}

export interface ContactProps {
  email: string;
  intro: string[];
  social: SocialLink[];
}

export function contactPropsOf(settings: ResolvedSettings): ContactProps {
  return {
    email: settings["contact.email"] || contactConfig.email,
    intro: (settings["contact.intro"] || contactConfig.intro.join("\n")).split("\n"),
    social: socialLinksOf(settings),
  };
}
