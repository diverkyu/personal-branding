"use server";
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/data/admin/dbServer";
import { saveNaver } from "@/data/seo/naver";
import { resolveSiteUrl } from "@/config/env";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import type { NaverInput } from "@/seo/naver";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { SeoFormState } from "./actions";
export async function naverAction(_: SeoFormState, form: FormData): Promise<SeoFormState> {
  const admin = await requireAdmin();
  try {
    const input = Object.fromEntries(["observedOn", "note", "registration", "sitemap", "collection", "performance"].map(key => [key, typeof form.get(key) === "string" ? form.get(key) : ""])) as NaverInput;
    await saveNaver(adminDb(), admin, { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) }, input, Number(form.get("version")));
    revalidatePath("/admin/seo/[section]", "page");
    return { message: "네이버 원본 확인 기록을 저장했습니다. 자동 동기화 결과가 아닙니다." };
  } catch (error) {
    logger.warn("seo.naver.save", { outcome: "failed" });
    return { error: error instanceof AppError ? error.message : "저장하지 못했습니다. 기존 기록은 유지됩니다." };
  }
}
