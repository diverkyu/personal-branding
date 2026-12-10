"use client";

import { useState } from "react";
import { HeroArt } from "./HeroArt";
import type { AboutViewProps } from "./AboutView";

/** 사진이 없거나 저장소 응답이 실패해도 소개 옆이 빈 상자로 남지 않는다. */
export function AboutPortrait({ photo, editorial = false }: { photo: AboutViewProps["photo"]; editorial?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return editorial ? null : <HeroArt />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 미디어 업로드에서 이미 최적화한 이미지
    <img src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} fetchPriority="high" decoding="async" onError={() => setFailed(true)} ref={(node) => { if (node?.complete && !node.naturalWidth) setFailed(true); }} />
  );
}
