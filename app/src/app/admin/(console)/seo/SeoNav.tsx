import Link from "next/link";
import { SECTIONS } from "@/seo/model";
import styles from "../AdminTabs.module.css";

/** 서로 다른 페이지로 이동하는 탭이므로 tab 역할 대신 링크와 aria-current를 쓴다. */
export function SeoNav({ section }: { section: string }) {
  return <nav className={styles.tabs} aria-label="SEO 메뉴">
    {Object.entries(SECTIONS).map(([key, label]) => <Link key={key} href={`/admin/seo/${key}`} className={styles.tab} aria-current={section === key ? "page" : undefined}>{label}</Link>)}
  </nav>;
}
