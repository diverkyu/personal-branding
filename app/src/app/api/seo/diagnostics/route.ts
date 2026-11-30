import { adminDb } from "@/data/admin/dbServer";
import { receiveAutomation, monthlyDiagnosticSummary } from "@/data/seo/automation";
import { authorizeDiagnosticService, boundedServiceBody, parseServiceRequest } from "@/seo/diagnostics/service";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import { resolveSiteUrl } from "@/config/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
export const maxDuration = 60;
const headers = { "Cache-Control": "no-store" };
function scope() {
  const site = resolveSiteUrl(process.env);
  if (site.problem || site.source !== "env") throw new Error("site_config");
  return { origin: site.url.origin, environment: diagnosticEnvironment(process.env) };
}
export async function POST(request: Request) {
  const status = authorizeDiagnosticService(request,process.env);
  if (status !== 200) return new Response(null,{ status,headers });
  let input;
  try { input = parseServiceRequest(await boundedServiceBody(request)); }
  catch { return new Response(null,{ status: 400,headers }); }
  try { return Response.json(await receiveAutomation(adminDb(),scope(),input),{ headers }); }
  catch (error) { logger.warn("seo.automation.receive",{ outcome: "failed",errorKind: error instanceof AppError ? error.kind : "external" }); return new Response(null,{ status: error instanceof AppError && error.kind === "validation" ? 409 : 503,headers }); }
}
export async function GET(request: Request) {
  const status = authorizeDiagnosticService(request,process.env);
  if (status !== 200) return new Response(null,{ status,headers });
  try { return Response.json(await monthlyDiagnosticSummary(adminDb(),scope()),{ headers }); }
  catch { logger.warn("seo.automation.summary",{ outcome: "failed" }); return new Response(null,{ status: 503,headers }); }
}
