"use client";
import { useActionState, useState } from "react";
import { naverAction } from "./naverAction";
import { NAVER_FIELDS } from "@/seo/naver";
import type { seoNaverChecks } from "@/db/schema";
import styles from "../../admin.module.css";
export function NaverForm({ row }: { row: typeof seoNaverChecks.$inferSelect | null }) {
  const [state, action, pending] = useActionState(naverAction, {});
  const [draft, setDraft] = useState<Record<string, string>>({});
  const bind = (name: string, initial: string) => ({ value: draft[name] ?? initial, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setDraft(d => ({ ...d, [name]: e.target.value })) });
  return <details className={styles.panel}><summary>네이버 원본 확인 결과 기록</summary><form action={action} className={styles.form}>
    <input type="hidden" name="version" value={row?.version ?? 0} />
    <p className={styles.note}>서치어드바이저에서 직접 확인한 상태만 저장합니다. 이 입력은 사이트 등록·제출을 실행하지 않습니다.</p>
    <label className={styles.filterItem}>원본 확인일<input type="date" required name="observedOn" className={styles.select} {...bind("observedOn", row?.observedOn ?? new Date().toISOString().slice(0, 10))} /></label>
    {Object.entries(NAVER_FIELDS).map(([key, field]) => <div className={styles.filterItem} key={key}><label htmlFor={`naver-${key}`}>{field.label}</label><select id={`naver-${key}`} name={key} className={styles.select} {...bind(key, row?.[key as keyof typeof NAVER_FIELDS] ?? "unknown")}>{Object.entries(field.options).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div>)}
    <label className={styles.filterItem}>확인 근거·메모<textarea name="note" maxLength={2000} rows={3} className={styles.select} {...bind("note", row?.note ?? "")} /></label>
    <button className={styles.smallButton} disabled={pending}>{pending ? "저장 중…" : "네이버 확인 기록 저장"}</button>
    {state.error && <p role="alert">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}
  </form></details>;
}
