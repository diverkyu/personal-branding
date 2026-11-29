"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/data/admin/dbServer";
import { importDiagnostics } from "@/data/seo/diagnostics";
import { diagnosticEnvironment, IMPORT_LIMIT } from "@/seo/diagnostics/import";
import { resolveSiteUrl } from "@/config/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { SeoFormState } from "./actions";

export async function diagnosticImportAction(_: SeoFormState, form: FormData): Promise<SeoFormState> {
  const admin = await requireAdmin();
  try {
    const file = form.get("report");
    if (!(file instanceof File) || !file.size || file.size > IMPORT_LIMIT.bytes) throw new AppError("validation", "2 MiB 이하의 JSON 보고서 파일을 선택해 주세요.");
    const site = resolveSiteUrl(process.env);
    if (site.source !== "env" || site.problem) throw new AppError("validation", "서버의 SITE_URL 설정을 먼저 확인해 주세요.");
    const result = await importDiagnostics(adminDb(), admin, await file.text(), { origin: site.url.origin, environment: diagnosticEnvironment(process.env) });
    revalidatePath("/admin/seo/diagnostics");
    logger.info("seo.diagnostic.import", { outcome: "saved" });
    return { message: `새 보고서 ${result.imported}개·검사 ${result.checks}개 저장, 기존 보고서 ${result.duplicates}개 건너뜀.` };
  } catch (error) {
    logger.warn("seo.diagnostic.import", { outcome: "failed" });
    return { error: error instanceof AppError ? error.message : "보고서를 가져오지 못했습니다. 기존 기록은 유지됩니다. 잠시 후 다시 시도해 주세요." };
  }
}
