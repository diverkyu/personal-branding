import type { EnvSource } from "./env";

/** 단계별 개편을 검수하는 동안 개발·프리뷰에서 새 공개 화면을 쓴다. */
export function isEditorialPreview(env: EnvSource): boolean {
  return env.VERCEL_ENV === "preview" ||
    (env.VERCEL_ENV !== "production" && env.NODE_ENV === "development");
}
