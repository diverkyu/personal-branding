import { connection } from "next/server";
import { collectionsFor } from "@/content/relationships";
import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/config/env";
import { listEquipment } from "@/data/equipment";
import { listPastTours, listUpcomingTours } from "@/data/tours";
import { listFilms } from "@/data/films";
import { listTravel } from "@/data/travel";
import { listStories } from "@/data/stories";
import { listReviews } from "@/data/reviews";

/** 공개 주소 목록. 개발용(/dev)·어드민은 넣지 않는다. 주소는 SITE_URL 기준이다. */
/** 공개 데이터의 5분 캐시는 data/에서 관리한다. XML 응답은 별도로 고정하지 않는다. */
export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = resolveSiteUrl(process.env).url.origin;
  const fixed = ["/", "/about", "/freediving", "/contact", "/privacy"];
  const [films, travel, equipment, reviews, stories, upcoming, past] = await Promise.all([listFilms(), listTravel(), listEquipment(), listReviews(), listStories(), listUpcomingTours(), listPastTours()]);
  const tours = [...upcoming, ...past];
  return [
    ...fixed.map((path) => ({ url: path === "/" ? origin : `${origin}${path}` })),
    ...(stories.length > 0 ? [{ url: `${origin}/story` }] : []),
    ...(tours.length > 0 ? [{ url: `${origin}/freediving/tours` }] : []),
    // 장비·후기 목록은 공개된 것이 있을 때만 — 빈 목록("준비 중")을 검색엔진에 알리지 않는다
    ...(equipment.length > 0 ? [{ url: `${origin}/freediving/equipment` }] : []),
    ...(reviews.length > 0 ? [{ url: `${origin}/freediving/reviews` }] : []),
    // Films 는 공개된 작품이 있을 때만 (메뉴·홈 구역과 같은 규칙 — 결정 10)
    ...(films.length > 0 ? [{ url: `${origin}/films` }] : []),
    ...[...collectionsFor("story", stories), ...collectionsFor("films", films)].map(c => ({ url: `${origin}${c.href}`, lastModified: c.items.map(i => i.publishedAtIso).sort().at(-1) })),
    ...films.map((f) => ({ url: `${origin}/films/${f.slug}`, lastModified: f.publishedAtIso })),
    // 여행 추천도 공개된 글이 있을 때만 (메뉴와 같은 규칙 — 결정 T-2)
    ...(travel.length > 0 ? [{ url: `${origin}/freediving/travel` }] : []),
    ...travel.map((t) => ({ url: `${origin}/freediving/travel/${t.slug}`, lastModified: t.publishedAtIso })),
    ...stories.map((s) => ({ url: `${origin}/story/${s.slug}`, lastModified: s.publishedAtIso })),
    ...tours.map((t) => ({ url: `${origin}/freediving/tours/${t.slug}`, ...(t.publishedAtIso ? { lastModified: t.publishedAtIso } : {}) })),
    ...equipment.map((e) => ({ url: `${origin}/freediving/equipment/${e.slug}`, ...(e.publishedAtIso ? { lastModified: e.publishedAtIso } : {}) })),
  ];
}
