import { collectionFor, relatedItems } from "@/content/relationships";
import { navigationCopy } from "@/components/site/ContentNavigation";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FilmDetailView } from "@/components/site/FilmDetailView";
import { JsonLd } from "@/components/site/JsonLd";
import { resolveSiteUrl } from "@/config/env";
import { usesEditorialDesign } from "@/config/editorial";
import { filmsCopy } from "@/config/films";
import { contactConfig } from "@/config/site";
import { getFilm, getFilmNeighbors, listFilms } from "@/data/films";
import { breadcrumbLd, videoLd } from "@/lib/structured";
import { getSiteSettings } from "@/settings/read";
import { PAGE_AUTHORS, pageMeta } from "@/lib/seo";
import { filmSearchCopy } from "@/config/filmSeo";

interface Props {
  params: Promise<{ slug: string }>;
}

/** 새로 발행된 작품은 처음 열릴 때 만들어지고(dynamicParams), 발행·취소·삭제 때 캐시가 갱신된다. 최대 5분 안에는 반드시 새 내용을 읽는다 */
export const revalidate = 300;

export async function generateStaticParams() {
  return (await listFilms()).map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const film = await getFilm((await params).slug);
  if (!film) return {};
  return pageMeta(`/films/${film.slug}`, {
    ...filmSearchCopy(film),
    authors: PAGE_AUTHORS,
    openGraph: { type: "video.other", ...(film.poster.src ? { images: [{ url: film.poster.src, alt: film.poster.alt, width: film.poster.width, height: film.poster.height }] } : {}) },
  });
}

/** FILMS-D 작품 상세 (SCREEN-SPEC §5.15). 존재하지 않거나 공개 전인 작품은 404. */
export default async function FilmDetailPage({ params }: Props) {
  const film = await getFilm((await params).slug);
  if (!film) notFound();
  const { newer, older } = await getFilmNeighbors(film.slug);
  const origin = resolveSiteUrl(process.env).url.origin;
  const settings = await getSiteSettings();
  const all = await listFilms();
  const collection = collectionFor("films", film.slug, all);
  const related = relatedItems(film, all, [...(collection?.items.map(i => i.slug) ?? []), older?.slug ?? "", newer?.slug ?? ""]);
  return (
    <>
      <JsonLd data={videoLd(origin, film)} />
      <JsonLd data={breadcrumbLd(origin, [{ name: "Home", path: "/" }, { name: "Films", path: "/films" }, ...(collection ? [{ name: collection.title, path: collection.href }] : []), { name: film.title, path: `/films/${film.slug}` }])} />
      <FilmDetailView collection={collection} related={related} navigation={navigationCopy(settings)} film={film} newer={newer} older={older} email={settings["contact.email"] ?? contactConfig.email} copy={filmsCopy(settings)} editorial={usesEditorialDesign(process.env)} />
    </>
  );
}
