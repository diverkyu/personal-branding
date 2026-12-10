import type { EnvSource } from "./env";

/** 개발과 Vercel 배포에 리뉴얼을 적용한다. Vercel 없는 로컬 빌드는 전후 비교에 사용한다. */
export function usesEditorialDesign(env: EnvSource): boolean {
  return env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview" || env.NODE_ENV === "development";
}
