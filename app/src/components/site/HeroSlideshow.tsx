"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { HeroImage } from "@/data/homeHeroQuery";
import { HERO_INTERVAL_MS } from "@/home/heroImage";
import { HeroVisual } from "./HeroVisual";
import styles from "./HeroSlideshow.module.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
function onMotionChange(notify: () => void) { const media = window.matchMedia(motionQuery); media.addEventListener("change", notify); return () => media.removeEventListener("change", notify); }
function onVisibilityChange(notify: () => void) { document.addEventListener("visibilitychange", notify); return () => document.removeEventListener("visibilitychange", notify); }

/** 첫 장만 SSR/우선 요청한다. 다음 이미지는 표시할 때 읽으며, 방문자의 정지·동작 줄이기를 존중한다. */
export function HeroSlideshow({ images }: { images: HeroImage[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const reducedMotion = useSyncExternalStore(onMotionChange, () => window.matchMedia(motionQuery).matches, () => true);
  const visible = useSyncExternalStore(onVisibilityChange, () => document.visibilityState === "visible", () => true);
  const playing = images.length > 1 && !paused && !hovered && !focused && !reducedMotion && visible && inView;
  useEffect(() => {
    const node = root.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
    observer.observe(node); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % images.length), HERO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [playing, images.length]);
  function move(delta: number) { setPaused(true); setIndex((current) => (current + delta + images.length) % images.length); }
  if (images.length === 0) return <HeroVisual image={null} />;
  const current = index % images.length;
  return (
    <div ref={root} className={styles.root} role="region" aria-roledescription="캐러셀" aria-label="홈 히어로 이미지" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className={styles.slide} role="group" aria-roledescription="슬라이드" aria-label={`${current + 1} / ${images.length}`} aria-live={playing ? "off" : "polite"}>
        <HeroVisual key={images[current]!.url} image={images[current]!} priority={current === 0} />
      </div>
      {images.length > 1 ? <div className={styles.controls}>
        <button type="button" aria-label="이전 히어로 이미지" onClick={() => move(-1)}><ArrowLeft size={20} aria-hidden="true" /></button>
        <span aria-hidden="true">{current + 1}/{images.length}</span>
        <button type="button" disabled={reducedMotion} onClick={() => setPaused(!paused)} title={reducedMotion ? "동작 줄이기 설정으로 자동 전환하지 않습니다" : undefined}>{reducedMotion ? "자동 전환 꺼짐" : paused ? "자동 전환 재생" : "일시정지"}</button>
        <button type="button" aria-label="다음 히어로 이미지" onClick={() => move(1)}><ArrowRight size={20} aria-hidden="true" /></button>
      </div> : null}
    </div>
  );
}
