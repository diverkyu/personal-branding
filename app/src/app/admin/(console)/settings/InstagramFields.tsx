"use client";

import { useRef, useState } from "react";
import { Plus, Minus } from "lucide-react";
import { TextField } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import type { SettingField } from "./SettingsForm";
import styles from "../../admin.module.css";

/** 슬롯의 키·버전은 이동시키지 않는다. 제거한 주소도 빈 값으로 제출해야 기존 주소가 지워진다. */
export function InstagramFields({ fields, errors, pending }: { fields: SettingField[]; errors: Record<string, string>; pending: boolean }) {
  const [values, setValues] = useState(() => fields.map((f) => f.value));
  const [visible, setVisible] = useState(() => fields.map((f, i) => Boolean(f.value) || i === 0));
  const root = useRef<HTMLFieldSetElement>(null);
  const count = visible.filter(Boolean).length;
  function add() {
    const index = visible.findIndex((v) => !v);
    if (index < 0) return;
    setVisible((current) => current.map((v, i) => i === index || v));
    requestAnimationFrame(() => root.current?.querySelector<HTMLInputElement>(`[name="v_${fields[index]!.key}"]`)?.focus());
  }
  function remove(index: number) {
    setValues((current) => current.map((v, i) => i === index ? "" : v));
    if (count > 1) setVisible((current) => current.map((v, i) => i === index ? false : v));
    requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('[data-add-account]')?.focus());
  }
  return (
    <fieldset ref={root} disabled={pending} className={styles.panel} style={{ margin: 0, minWidth: 0 }}>
      <legend className={styles.fieldLabel}>인스타그램 계정 · 최대 3개</legend>
      <p className={styles.note}>공개할 계정의 프로필 주소만 추가하세요. 사이트에는 @계정명이 함께 표시됩니다. 추가·제거한 내용은 ‘연락 저장’을 눌러야 반영됩니다.</p>
      {fields.map((field, index) => (
        <div key={field.key}>
          <input type="hidden" name={`ver_${field.key}`} value={field.version} />
          {visible[index] ? (
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBlock: 16 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <TextField id={`s-${field.key}`} name={`v_${field.key}`} label={field.label} type="url" value={values[index]} onChange={(event) => setValues((current) => current.map((v, i) => i === index ? event.target.value : v))} maxLength={field.maxLength + 5} hint="예: https://www.instagram.com/계정이름" error={errors[field.key]} surface="light" />
              </div>
              <Button type="button" variant="outline" surface="light" size="S" aria-label={`${field.label} 제거`} onClick={() => remove(index)}>
                <Minus size={16} aria-hidden="true" /> 제거
              </Button>
            </div>
          ) : <input type="hidden" name={`v_${field.key}`} value="" />}
        </div>
      ))}
      <Button type="button" data-add-account variant="outline" surface="light" size="S" disabled={count >= fields.length} onClick={add}>
        <Plus size={16} aria-hidden="true" /> 계정 추가 ({count}/3)
      </Button>
    </fieldset>
  );
}
