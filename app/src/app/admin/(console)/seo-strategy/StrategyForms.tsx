"use client";

import { useActionState, useId, useRef, useState } from "react";
import type { StrategyContentOption } from "@/data/seo/strategyWorkspace";
import { STRATEGY_ACTIONS, STRATEGY_FIELDS, STRATEGY_SOURCES } from "@/seo/strategy/view";
import { briefAction, candidateAction, contentEditorAction, followUpAction, planAction, reviewAction, type StrategyFormState } from "./actions";
import styles from "./strategy.module.css";

type Mutation = (state: StrategyFormState, form: FormData) => Promise<StrategyFormState>;
type Identity = { id: string; version: number };
type CandidateFormValues = {
  field: string; title: string; question: string; action: string; source: string; evidence: string; checkedOn: string;
  targetContentId: string | null; relatedContentId: string | null;
};

function Feedback({ state }: { state: StrategyFormState }) {
  if (state.error) return <p role="alert" className={styles.feedback}>{state.error}</p>;
  if (state.message) return <p role="status" className={styles.feedback}>{state.message} {state.href && <a href={state.href}>후보 보기</a>}</p>;
  return null;
}

function RecordFields({ row }: { row: Identity }) {
  return <><input type="hidden" name="id" value={row.id} /><input type="hidden" name="version" value={row.version} /></>;
}

function Options({ labels }: { labels: Record<string, string> }) {
  return Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>);
}

export function CandidateEditor({ items, today, candidate }: {
  items: StrategyContentOption[]; today: string; candidate?: CandidateFormValues & Identity;
}) {
  const [state, submit, pending] = useActionState(candidateAction, {});
  const fieldId = useId();
  const [values, setValues] = useState<CandidateFormValues>(() => candidate ?? {
    field: "freediving", action: "new", source: "operator_question", title: "", question: "", evidence: "", checkedOn: today,
    targetContentId: null, relatedContentId: null,
  });
  const change = (name: keyof CandidateFormValues, value: string) => setValues(current => ({ ...current, [name]: value }));

  return <details className={styles.disclosure}>
    <summary>{candidate ? "후보 수정" : "새 후보 등록"}</summary>
    <form id={candidate ? undefined : "add-candidate"} action={submit} className={styles.editor}>
      {candidate && <RecordFields row={candidate} />}
      <div className={styles.fields}>
        <label>제목<input name="title" required maxLength={160} value={values.title} onChange={e => change("title", e.target.value)} /></label>
        <label>독자 질문<input name="question" required maxLength={240} value={values.question} onChange={e => change("question", e.target.value)} /></label>
        <div className={styles.field}><label htmlFor={fieldId + "-field"}>분야</label>
          <select id={fieldId + "-field"} name="field" value={values.field} onChange={e => change("field", e.target.value)}><Options labels={STRATEGY_FIELDS} /></select>
        </div>
        <div className={styles.field}><label htmlFor={fieldId + "-action"}>작업</label>
          <select id={fieldId + "-action"} name="action" value={values.action} onChange={e => change("action", e.target.value)}><Options labels={STRATEGY_ACTIONS} /></select>
        </div>
        <div className={styles.field}><label htmlFor={fieldId + "-source"}>근거 출처</label>
          <select id={fieldId + "-source"} name="source" value={values.source} onChange={e => change("source", e.target.value)}><Options labels={STRATEGY_SOURCES} /></select>
        </div>
        <label>근거 확인일<input name="checkedOn" required type="date" max={today} value={values.checkedOn} onChange={e => change("checkedOn", e.target.value)} /></label>
        {values.action !== "new" && <div className={styles.field}><label htmlFor={fieldId + "-target"}>대상 공개 글</label>
          <select id={fieldId + "-target"} name="targetContentId" required value={values.targetContentId ?? ""} onChange={e => change("targetContentId", e.target.value)}>
            <option value="">공개 글 선택</option>
            {items.map(item => <option value={item.id} key={item.id}>{item.title} · {item.typeLabel}</option>)}
          </select>
        </div>}
        {values.action !== "improve" && <div className={styles.field}><label htmlFor={fieldId + "-related"}>{values.action === "link" ? "연결할 공개 글" : "관련 공개 글 (선택)"}</label>
          <select id={fieldId + "-related"} name="relatedContentId" required={values.action === "link"} value={values.relatedContentId ?? ""} onChange={e => change("relatedContentId", e.target.value)}>
            <option value="">공개 글 선택</option>
            {items.filter(item => values.action !== "link" || item.id !== values.targetContentId).map(item => <option value={item.id} key={item.id}>{item.title} · {item.typeLabel}</option>)}
          </select>
        </div>}
      </div>
      <label>확인한 근거<textarea name="evidence" required rows={3} maxLength={2000} value={values.evidence} onChange={e => change("evidence", e.target.value)} /></label>
      <div className={styles.actions}>
        <button type="submit" className={styles.primary} disabled={pending}>{pending ? "저장 중…" : candidate ? "후보 수정 저장" : "후보 등록"}</button>
      </div>
      <Feedback state={state} />
    </form>
  </details>;
}

export function CandidateButton({ row, label, status, accept = false }: {
  row: Identity; label: string; status?: "pending" | "reviewed"; accept?: boolean;
}) {
  const action: Mutation = accept ? planAction : reviewAction;
  const [state, submit, pending] = useActionState(action, {});
  return <form action={submit}>
    <RecordFields row={row} />
    {status && <input name="status" type="hidden" value={status} />}
    <button type="submit" className={accept ? styles.primary : styles.button} disabled={pending}>{pending ? "저장 중…" : label}</button>
    <Feedback state={state} />
  </form>;
}

export function ReviewDecision({ row, title, decision }: { row: Identity; title: string; decision: "held" | "excluded" }) {
  const [state, submit, pending] = useActionState(reviewAction, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [reason, setReason] = useState("");
  const [date, setDate] = useState("");
  const heading = useId();
  const hold = decision === "held";
  const label = hold ? "보류" : "제외";
  return <>
    <button ref={trigger} className={styles.button} type="button" onClick={() => dialog.current?.showModal()}>{label}</button>
    <dialog className={styles.dialog} ref={dialog} aria-labelledby={heading} onClose={() => trigger.current?.focus()}>
      <h3 id={heading}>{label}하기</h3>
      <p className={styles.note}>{title}</p>
      <form action={submit} className={styles.editor}>
        <RecordFields row={row} />
        <input type="hidden" name="status" value={decision} />
        <label>{label} 이유<textarea name="reason" required rows={2} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label>
        {hold && <label>다시 볼 날짜 (선택)<input type="date" name="revisitOn" value={date} onChange={e => setDate(e.target.value)} /></label>}
        <div className={styles.actions}>
          <button className={styles.primary} type="submit" disabled={pending}>{pending ? "저장 중…" : label + " 저장"}</button>
          <button className={styles.button} type="button" onClick={() => dialog.current?.close()}>취소</button>
        </div>
        <Feedback state={state} />
      </form>
    </dialog>
  </>;
}

export function BriefForm({ plan }: { plan: Identity & { brief: string } }) {
  const [state, submit, pending] = useActionState(briefAction, {});
  const [brief, setBrief] = useState(plan.brief);
  return <form action={submit} className={styles.editor}>
    <RecordFields row={plan} />
    <label>브리프<textarea name="brief" required rows={6} maxLength={5000} value={brief} onChange={e => setBrief(e.target.value)} /></label>
    <div className={styles.actions}><button className={styles.primary} type="submit" disabled={pending}>{pending ? "저장 중…" : "브리프 저장"}</button></div>
    <Feedback state={state} />
  </form>;
}

export function PlanEditorButton({ plan, intent, label }: { plan: Identity; intent: "open" | "create"; label: string }) {
  const [state, submit, pending] = useActionState(contentEditorAction, {});
  return <form action={submit}>
    <RecordFields row={plan} />
    <input name="intent" type="hidden" value={intent} />
    <button className={styles.primary} type="submit" disabled={pending}>{pending ? "편집기 여는 중…" : label}</button>
    <Feedback state={state} />
  </form>;
}

export function FollowUpForm({ plan }: { plan: Identity }) {
  const [state, submit, pending] = useActionState(followUpAction, {});
  const [inputs, setInputs] = useState({ title: "", question: "", evidence: "" });
  const update = (key: keyof typeof inputs, value: string) => setInputs(rows => ({ ...rows, [key]: value }));
  return <details className={styles.disclosure}>
    <summary>개선 후보 다시 검토</summary>
    <p className={styles.note}>공개 글을 다시 읽고 다음에 확인할 질문과 근거를 남겨 주세요. 저장한 후보는 확인·보류에 표시됩니다.</p>
    <form action={submit} className={styles.editor}>
      <RecordFields row={plan} />
      <label>개선 후보 제목<input name="title" required maxLength={160} value={inputs.title} onChange={e => update("title", e.target.value)} /></label>
      <label>새로 확인할 독자 질문<input name="question" required maxLength={240} value={inputs.question} onChange={e => update("question", e.target.value)} /></label>
      <label>이번에 확인한 근거<textarea name="evidence" required maxLength={2000} rows={3} value={inputs.evidence} onChange={e => update("evidence", e.target.value)} /></label>
      <div className={styles.actions}><button type="submit" className={styles.primary} disabled={pending}>{pending ? "저장 중…" : "확인 목록에 후보 추가"}</button></div>
      <Feedback state={state} />
    </form>
  </details>;
}
