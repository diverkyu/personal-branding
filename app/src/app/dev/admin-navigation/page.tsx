import { notFound } from "next/navigation";
import { isShowcaseEnabled } from "@/config/showcase";
import { AdminNavView } from "@/app/admin/(console)/AdminNav";
import { SeoNav } from "@/app/admin/(console)/seo/SeoNav";
import { SettingsPanels } from "@/app/admin/(console)/settings/SettingsPanels";
import { SECTIONS } from "@/seo/model";
import styles from "@/app/admin/admin.module.css";

export const metadata = { title: "어드민 탐색 시험", robots: { index: false, follow: false } };

/** 가상 데이터와 실제 UI만 사용. 관리자 데이터·인증 우회·쓰기 기능은 제공하지 않는다. */
export default async function AdminNavigationShowcase({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!isShowcaseEnabled(process.env)) notFound();
  const params = await searchParams;
  const seo = params.view === "seo";
  const section = typeof params.section === "string" && Object.hasOwn(SECTIONS, params.section) ? params.section : "overview";
  const pathname = seo ? `/admin/seo/${section}` : "/admin/settings";
  return <div className={styles.root} data-testid="admin-navigation-fixture"><div className={styles.shell}>
    <nav aria-label="어드민 메뉴" className={styles.side}><p className={styles.brand}>KYU <small>어드민</small></p><AdminNavView pathname={pathname} /></nav>
    <div className={styles.main}>
      <h1 className={styles.h1}>{seo ? SECTIONS[section as keyof typeof SECTIONS] : "사이트 설정"}</h1>
      {seo ? <><SeoNav section={section} /><p className={styles.note}>가상 UI 시험 · 실제 검색 성과가 아닙니다.</p><section className={styles.panel}><h2 className={styles.h2}>사이트 기술 상태</h2><p>최근 검사: 아직 기록 없음</p></section></> : <><p className={styles.note}>가상 UI 시험 · 저장 기능은 관리자 인증이 필요합니다.</p><SettingsPanels stored={{}} /></>}
    </div>
  </div></div>;
}
