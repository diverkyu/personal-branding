"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "../AdminTabs.module.css";

export interface SettingsTab { id: string; title: string; content: ReactNode }

/** 폼을 언마운트하지 않아 탭을 오가도 입력·오류·저장 상태를 보존한다. */
export function SettingsTabs({ tabs }: { tabs: SettingsTab[] }) {
  const [active, setActive] = useState(tabs[0]!.id);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const readHash = () => {
      const id = window.location.hash.replace(/^#g-/, "");
      const target = id === "travel" ? "freediving" : id;
      if (tabs.some(tab => tab.id === target)) setActive(target);
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, [tabs]);
  function select(index: number, focus = false) {
    const id = tabs[index]!.id;
    setActive(id);
    window.history.replaceState(null, "", `#g-${id}`);
    if (focus) buttons.current[index]?.focus();
  }
  return <>
    <div role="tablist" aria-label="사이트 설정 페이지" className={styles.tabs}>
      {tabs.map((tab, index) => <button key={tab.id} type="button" role="tab" id={`setting-tab-${tab.id}`} aria-controls={`setting-panel-${tab.id}`} aria-selected={active === tab.id} tabIndex={active === tab.id ? 0 : -1} className={styles.tab} ref={node => { buttons.current[index] = node; }} onClick={() => select(index)} onKeyDown={event => {
        let next: number;
        if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault(); select(next, true);
      }}>{tab.title}</button>)}
    </div>
    {tabs.map(tab => <div key={tab.id} role="tabpanel" id={`setting-panel-${tab.id}`} aria-labelledby={`setting-tab-${tab.id}`} hidden={active !== tab.id} tabIndex={0} className={styles.panel}>{tab.content}</div>)}
  </>;
}
