import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import styles from "./DiveFeature.module.css";

/** v6의 홈과 Freediving 소개에 공통으로 쓰는 포스터와 카피. */
export function DiveFeature({ id, label, title, text, cover, reverse = false, children }: {
  id: string;
  label: string;
  title: ReactNode;
  text: ReactNode;
  cover?: { src: string; alt: string };
  reverse?: boolean;
  children: ReactNode;
}) {
  const copy = (
    <div className={styles.copy}>
      <p className={styles.label}>{label}</p>
      <h2 id={id}>{title}</h2>
      <p>{text}</p>
      <div className={styles.actions}>{children}</div>
    </div>
  );
  const poster = cover ? (
    <div className={styles.media}>
      {/* 공개 투어에서 제공하는 WebP와 기존 대체 텍스트를 그대로 쓴다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cover.src} alt={cover.alt} width={384} height={288} loading="lazy" decoding="async" />
    </div>
  ) : null;
  return (
    <div className={cx(styles.feature, reverse && styles.reverse)} data-photo={Boolean(cover) || undefined}>
      {reverse ? <>{poster}{copy}</> : <>{copy}{poster}</>}
    </div>
  );
}
