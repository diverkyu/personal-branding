import { notFound } from "next/navigation";
import { isShowcaseEnabled } from "@/config/showcase";
import { Section } from "@/components/ui/Section";
import { SeriesNavigation, TravelReference } from "@/components/site/ContentNavigation";
import { collectionsFor } from "@/content/relationships";
export const metadata = { title: "콘텐츠 탐색 시험", robots: { index: false, follow: false } };
export default function Page() {
  if (!isShowcaseEnabled(process.env)) notFound();
  const items = [1, 2, 8].map(n => ({ slug: `sample-${n}`, title: `찬란한 보통의 날들 EP${n}. 가상 회차 시험`, tags: ["찬란한 보통의 날들"], summary: "가상 데이터", publishedAtIso: "2026-12-09T00:00:00Z" }));
  const collection = collectionsFor("films", items)[0]!;
  return <Section tone="light" sub><h1>콘텐츠 탐색 · 가상 데이터 시험</h1><SeriesNavigation collection={collection} current="sample-2" /><TravelReference /></Section>;
}
