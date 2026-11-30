"use client";

import { useState } from "react";
import type { HeroImage } from "@/data/homeHeroQuery";
import { HeroArt } from "./HeroArt";
import styles from "./HeroVisual.module.css";

/**
 * 홈 히어로의 그림 자리 (HOME-07, ADMIN-DESIGN §47).
 * - 어드민에서 공개한 이미지가 없으면 기본 수중 일러스트(HeroArt, "INTO THE BLUE" 표시 포함)를 그린다.
 * - 이미지가 있으면 사진 아래쪽에 "한 호흡, 무한한 가능성." 문구만 얹는다. 위쪽 "INTO THE BLUE" 는
 *   기본 일러스트에서만 보인다 — 사진 위쪽의 그림(하늘·인물 머리 등)을 가리지 않게 하려는 운영자 결정(2026-11-22).
 *   문구는 장식이라 읽기 도구에서 숨기고, 사진은 대체 텍스트로 설명한다(공개 반영 때 대체 텍스트가 필수).
 */
export function HeroVisual({ image, priority = true }: { image: HeroImage | null; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) return <HeroArt />;
  return (
    <div className={styles.frame}>
      {/* eslint-disable-next-line @next/next/no-img-element -- 업로드 이미지는 서버가 이미 WebP 로 다시 만들었다 */}
      <img className={styles.image} src={image.url} alt={image.alt} width={image.width} height={image.height} fetchPriority={priority ? "high" : "auto"} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} ref={(node) => { if (node?.complete && !node.naturalWidth) setFailed(true); }} />
      <div className={styles.scrim} aria-hidden="true" />
      <p className={styles.bottom} aria-hidden="true">
        <span>한 호흡, 무한한 가능성.</span>
        <svg className={styles.arrow} width="14" height="20" viewBox="0 0 14 20" fill="none" aria-hidden="true">
          <path d="M7 1v18M1 13l6 6l6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </p>
    </div>
  );
}
