"use server";
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/data/admin/dbServer";
import { linkFinding } from "@/data/seo/findingJournal";
import { resolveSiteUrl } from "@/config/env";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { SeoFormState } from "./actions";
export async function findingLinkAction(_: SeoFormState, form: FormData): Promise<SeoFormState> {
  const admin = await requireAdmin();
  try {
    await linkFinding(adminDb(), admin, { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) }, String(form.get("observationId") ?? ""), String(form.get("journalId") ?? ""));
    revalidatePath("/admin/seo/[section]", "page");
    return { message: "조치 일지를 연결했습니다. 수동 메모와 상태는 그대로 유지됩니다." };
  } catch (error) {
    logger.warn("seo.finding.link", { outcome: "failed" });
    return { error: error instanceof AppError ? error.message : "일지를 연결하지 못했습니다. 기존 기록은 유지됩니다." };
  }
}
