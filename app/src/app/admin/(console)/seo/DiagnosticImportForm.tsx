"use client";
import { useActionState, useRef, useState } from "react";
import { diagnosticImportAction } from "./diagnosticActions";
import styles from "../../admin.module.css";

export function DiagnosticImportForm() {
  const selected = useRef<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [state, action, pending] = useActionState(async (previous: { error?: string; message?: string }, form: FormData) => {
    // Keep the selected file in memory when React resets an unsuccessful form.
    if (selected.current) form.set("report", selected.current);
    return diagnosticImportAction(previous, form);
  }, {});
  return <form action={action} className={styles.form}>
    <label className={styles.filterItem}>JSON 보고서<input type="file" name="report" accept=".json,application/json" className={styles.select} onChange={event => { selected.current = event.target.files?.[0] ?? null; setFileName(selected.current?.name ?? ""); }} /></label>
    {fileName && <p className={styles.note}>준비된 파일: {fileName}</p>}
    <p className={styles.note}>diagnostics.json 또는 단일 보고서 · 최대 2 MiB, 300개 보고서. 실패 후에도 선택한 파일로 다시 시도할 수 있습니다. 비밀 값·개인정보가 없는 검사 결과만 가져오세요.</p>
    <button className={styles.smallButton} disabled={pending}>{pending ? "가져오는 중…" : "보고서 가져오기"}</button>
    {state.error && <p role="alert" className={styles.alert}>{state.error}</p>}
    {state.message && <p role="status" className={styles.note}>{state.message}</p>}
  </form>;
}
