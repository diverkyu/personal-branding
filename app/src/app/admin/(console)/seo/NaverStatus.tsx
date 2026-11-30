import Link from "next/link";
import { readNaver } from "@/data/seo/naver";
import { adminDb } from "@/data/admin/dbServer";
import type { AdminSession } from "@/lib/auth/types";
import { resolveSiteUrl } from "@/config/env";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import { NAVER_FIELDS } from "@/seo/naver";
import { OFFICIAL } from "@/seo/model";
import { logger } from "@/lib/logger";
import { NaverForm } from "./NaverForm";
import styles from "../../admin.module.css";
export async function NaverStatus({ admin, editable = false }: { admin: AdminSession; editable?: boolean }) {
  let row: Awaited<ReturnType<typeof readNaver>>;
  try { row = await readNaver(adminDb(), admin, { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) }); }
  catch { logger.warn("seo.naver.read", { outcome: "failed" }); return <section className={styles.statCard}><h2>Naver</h2><p role="alert">수동 확인 기록을 읽지 못했습니다. 등록 실패를 뜻하지 않습니다.</p></section>; }
  return <section className={styles.statCard}><h2>Naver</h2><p><strong>공식 도구에서 확인 · 수동 기록</strong></p>
    <p className={styles.note}>성과 API 자동 수집은 지원하지 않습니다. 기다려도 이 화면에 자동 반영되지 않습니다.</p>
    <dl>{Object.entries(NAVER_FIELDS).map(([key, field]) => <div key={key}><dt>{field.label}</dt><dd>{(field.options as Record<string, string>)[row?.[key as keyof typeof NAVER_FIELDS] ?? "unknown"]}</dd></div>)}</dl>
    <p>마지막 수동 확인: {row?.observedOn ?? "아직 기록 없음"}</p>
    {row?.note && <p>{row.note}</p>}
    <a href={OFFICIAL.naver} target="_blank" rel="noopener noreferrer">Naver 원본 도구</a><p><Link href="/admin/seo/journal?engine=naver">네이버 성과·조치 일지</Link></p>
    {editable ? <NaverForm key={row?.version ?? 0} row={row} /> : <Link href="/admin/seo/connections?engine=naver">원본 확인 결과 기록하기</Link>}
  </section>;
}
