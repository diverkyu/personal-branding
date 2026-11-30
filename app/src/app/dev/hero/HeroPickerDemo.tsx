"use client";

import { HeroPicker } from "@/app/admin/(console)/home-hero/HeroPicker";
import { HERO_LIBRARY_PAGE_SIZE } from "@/home/heroImage";
import type { HeroSearchResult } from "@/app/admin/heroActions";
import { HERO_FIXTURE_MEDIA } from "./fixtures";

async function searchAction(query: string, page: number): Promise<HeroSearchResult> {
  if (query === "실패") return { ok: false, error: "시험용 검색 실패. 다시 시도해 주세요." };
  const rows = HERO_FIXTURE_MEDIA.filter((image) => image.alt.includes(query));
  return { ok: true, result: { items: rows.slice((page - 1) * HERO_LIBRARY_PAGE_SIZE, page * HERO_LIBRARY_PAGE_SIZE), total: rows.length, page, pageSize: HERO_LIBRARY_PAGE_SIZE } };
}
export function HeroPickerDemo() {
  return <form id="hero-fixture" style={{ maxWidth: 720 }}><HeroPicker images={[HERO_FIXTURE_MEDIA[0]!]} initial={{ mediaId: HERO_FIXTURE_MEDIA[0]!.id, candidates: [HERO_FIXTURE_MEDIA[0]!.id], rotate: false }} searchAction={searchAction} /></form>;
}
