/** Bounded file import. URLs are data, never network destinations. */
import { AppError } from "@/lib/errors";
import { parseDiagnosticReport, type DiagnosticReport } from "./report";

export const IMPORT_LIMIT = { bytes: 2 * 1024 * 1024, reports: 300, checks: 10_000 };
export const OUTCOME_LABELS = { pass: "통과", warn: "개선 권장", fail: "문제 발견", unknown: "미확인" };
export const SOURCE_LABELS: Record<string, string> = { "server-html": "서버 HTML", "rendered-dom": "렌더링 DOM", "lighthouse-lab": "Lighthouse 실험실", unspecified: "출처 미기재" };
export type DiagnosticEnvironment = "production" | "preview" | "local";
export function diagnosticEnvironment(env: Record<string, string | undefined>): DiagnosticEnvironment {
  return env.VERCEL_ENV === "production" ? "production" : env.VERCEL_ENV === "preview" ? "preview" : "local";
}
export function parseDiagnosticImport(json: string, origin: string, now = new Date()): DiagnosticReport[] {
  try {
    if (new TextEncoder().encode(json).byteLength > IMPORT_LIMIT.bytes) throw new Error("size");
    const input: unknown = JSON.parse(json);
    const entries = Array.isArray(input) ? input : [input];
    if (!entries.length || entries.length > IMPORT_LIMIT.reports) throw new Error("count");
    let checks = 0;
    const seen = new Set<string>();
    return entries.map(entry => {
      const report = parseDiagnosticReport(JSON.stringify(entry), origin, now);
      checks += report.checks.length;
      const key = `${report.toolId}/${report.runId}`;
      if (seen.has(key) || checks > IMPORT_LIMIT.checks) throw new Error("duplicate or limit");
      seen.add(key);
      // Normalize equivalent timestamps and check ordering for deterministic duplicate detection.
      return { ...report, checkedAt: new Date(report.checkedAt).toISOString(), checks: report.checks.toSorted((a, b) => a.ruleId.localeCompare(b.ruleId, "en")) };
    });
  } catch {
    throw new AppError("validation", "보고서 형식을 확인해 주세요. JSON 2 MiB 이하, 보고서 1~300개·검사 10,000개 이하이며 현재 사이트의 공개 URL만 허용합니다. 파일 안의 실행 ID는 중복될 수 없습니다.");
  }
}
