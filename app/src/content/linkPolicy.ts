import { safeContentHref } from "./body";
/** 기존 외부 링크의 광고 여부를 추측하지 않는다. 직접 검증한 공공 출처만 예외로 둔다. */
const VERIFIED_REFERENCE_HOSTS = new Set(["etravel.gov.ph"]);
export function contentLinkProps(raw: string, siteOrigin: string) {
  const href = safeContentHref(raw);
  if (!href) return null;
  const url = new URL(href, siteOrigin);
  if (url.origin === new URL(siteOrigin).origin && url.pathname.startsWith("//")) return null;
  if (url.origin === new URL(siteOrigin).origin) return { href: `${url.pathname}${url.search}${url.hash}` };
  return { href, target: "_blank", rel: VERIFIED_REFERENCE_HOSTS.has(url.hostname) ? "noopener noreferrer" : "noopener noreferrer nofollow" };
}
