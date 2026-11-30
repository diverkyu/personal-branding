"use client";
import { useActionState, useState } from "react";
import { findingLinkAction } from "./findingAction";
import styles from "../../admin.module.css";
export function FindingLinkForm({ observationId, candidates }: { observationId: string; candidates: { id: string; title: string }[] }) {
  const [state, action, pending] = useActionState(findingLinkAction, {});
  const [journalId, setJournalId] = useState("");
  return <form action={action} className={styles.form}><input type="hidden" name="observationId" value={observationId} />
    <label className={styles.filterItem}>조치 일지<select name="journalId" className={styles.select} value={journalId} onChange={e => setJournalId(e.target.value)}><option value="">새 기술 점검 일지 만들기</option>{candidates.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}</select></label>
    <button className={styles.smallButton} disabled={pending}>{pending ? "연결 중…" : "조치 일지 연결"}</button>
    {state.error && <p role="alert">{state.error}</p>}{state.message && <p role="status">{state.message}</p>}
  </form>;
}
