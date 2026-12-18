import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EquipmentImages } from "@/components/site/EquipmentImages";
import { EquipmentCard, affiliateRel } from "@/components/site/EquipmentCard";
import { InfoRow } from "@/components/site/InfoRow";
import { AFFILIATE_NOTICE, equipmentCard } from "@/components/site/mappers";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { isBodyEmpty } from "@/content/body";
import { ContentBody } from "@/content/ContentBody";
import { getEquipment, listEquipment } from "@/data/equipment";
import { formatDate } from "@/lib/format";
import pages from "../../../pages.module.css";
import styles from "../../tours/[slug]/page.module.css";
import { pageMeta } from "@/lib/seo";
import { usesEditorialDesign } from "@/config/editorial";
import { contactConfig } from "@/config/site";
import { getSiteSettings } from "@/settings/read";

interface Props {
  params: Promise<{ slug: string }>;
}

/** 장비는 어드민에서 발행·취소·삭제할 때 바로 갱신되고, 예약 시각은 최대 5분 안에 반영된다 */
export const revalidate = 300;

export async function generateStaticParams() {
  return (await listEquipment()).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getEquipment((await params).slug);
  return item ? pageMeta(`/freediving/equipment/${item.slug}`, { title: item.seoTitle || `${item.name} | 프리다이빙 장비 추천`, description: item.seoDescription || `${item.name} 추천 이유: ${item.reason}`, ...(item.cover?.src ? { openGraph: { images: [{ url: item.cover.src, alt: item.cover.alt }] } } : {}) }) : {};
}

/** EQ 상세 (SCREEN-SPEC §5.9). 행동 버튼은 장비 데이터의 행동 유형에 따른다. */
export default async function EquipmentDetailPage({ params }: Props) {
  const item = await getEquipment((await params).slug);
  if (!item) notFound();
  const others = (await listEquipment()).filter((e) => e.category === item.category && e.slug !== item.slug).slice(0, 3);
  const inquiryEmail =
    item.action === "inquiry" ? (await getSiteSettings())["contact.email"] || contactConfig.email : null;
  const inquirySubject = `[KYU] ${item.name.replace(/\s+/g, " ").trim()} 문의`;
  const info = [
    { label: "카테고리", value: <Link href={`/freediving/equipment?category=${encodeURIComponent(item.category)}`}>{item.category}</Link> },
    ...(item.brand ? [{ label: "브랜드", value: item.brand }] : []),
    ...(item.priceNote ? [{ label: "가격대", value: item.priceNote }] : []),
    ...(item.checkedAt ? [{ label: "정보 확인일", value: formatDate(item.checkedAt) }] : []),
  ];

  const editorial = usesEditorialDesign(process.env);
  const title = <h1 className={styles.title}>{item.name}</h1>;
  return (
    <>
    <Section tone="light" sub className={pages.editorialListing}>
      <nav aria-label="이동 경로" className={styles.crumbs}>
        <Link href="/freediving">Freediving</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/freediving/equipment">장비</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{item.name}</span>
      </nav>
      {editorial ? title : null}
      <div className={styles.media}>
        <EquipmentImages main={{ alt: item.cover?.alt || `${item.name} 대표 이미지`, src: item.cover?.src, variant: item.thumbVariant }} images={item.images ?? []} />
      </div>
      {editorial ? null : title}
      <InfoRow items={info} />
      <div className={pages.prose} style={{ marginTop: 40 }}>
        <p>{item.reason}</p>
        {item.doc && !isBodyEmpty(item.doc) ? <ContentBody doc={item.doc} media={new Map((item.media ?? []).map((m) => [m.id, m]))} /> : item.reasonDetail?.map((p, i) => <p key={i}>{p}</p>)}
        {item.features && item.features.length > 0 ? (
          <ul>
            {item.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        ) : null}
      </div>
      {item.action === "external" && item.externalUrl ? (
        <div className={pages.after}>
          <Button href={item.externalUrl} rel={affiliateRel(Boolean(item.affiliate))} size="M" icon="arrow-up-right" surface="light">
            {item.buttonLabel || "구매처 보기"}
          </Button>
          {item.affiliate ? <p style={{ marginTop: 12, fontSize: 13, color: "var(--kyu-ink-sub)" }}>{AFFILIATE_NOTICE}</p> : null}
        </div>
      ) : null}
      {inquiryEmail ? (
        <div className={pages.after}>
          <Button href={`mailto:${inquiryEmail}?subject=${encodeURIComponent(inquirySubject)}`} variant="outline" surface="light" size="M">
            {item.buttonLabel || "문의하기"}
          </Button>
        </div>
      ) : null}
    </Section>
    {others.length > 0 ? (
      <Section tone="dark" sub>
        <h2 className={styles.h2} style={{ marginTop: 0 }}>같은 카테고리의 다른 장비</h2>
        <ul className={pages.grid3} style={{ listStyle: "none", padding: 0 }}>
          {others.map((e) => (
            <li key={e.slug}>
              <EquipmentCard {...equipmentCard(e)} affiliateNotice={AFFILIATE_NOTICE} />
            </li>
          ))}
        </ul>
      </Section>
    ) : null}
    </>
  );
}
