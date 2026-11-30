import { timingSafeEqual } from "node:crypto";
import { IMPORT_LIMIT } from "./import";
export const SERVICE_LIMIT = { bytes: IMPORT_LIMIT.bytes + 4096, timeoutMs: 20_000, maxDaily: 10, leaseMinutes: 30, maxStoredReports: 20_000 };
export function authorizeDiagnosticService(request: Request, env: Record<string, string | undefined>) {
  const token = env.SEO_DIAGNOSTICS_TOKEN?.trim();
  if (env.SEO_DIAGNOSTICS_ENABLED !== "true" || !token || !/^[a-zA-Z0-9_-]{32,128}$/.test(token)) return 404;
  const a = Buffer.from(request.headers.get("authorization") ?? ""), b = Buffer.from(`Bearer ${token}`);
  return a.length === b.length && timingSafeEqual(a,b) ? 200 : 401;
}
export async function boundedServiceBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") throw new Error("content_type");
  const stated = request.headers.get("content-length");
  if (stated && (!/^\d+$/.test(stated) || Number(stated) > SERVICE_LIMIT.bytes)) throw new Error("size");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty");
  const chunks: Uint8Array[] = []; let size = 0;
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => undefined); }, SERVICE_LIMIT.timeoutMs);
  try {
    for (;;) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.byteLength; if (size > SERVICE_LIMIT.bytes) throw new Error("size"); chunks.push(part.value);
    }
    if (timedOut) throw new Error("timeout");
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } finally { clearTimeout(timer); await reader.cancel(); }
}
export interface ServiceRequest { operation: "start" | "finish"; executionId: string; trigger: "weekly" | "deployment" | "manual"; reports?: unknown[]; errorCode?: "runner_failed" }
export function parseServiceRequest(value: unknown): ServiceRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("shape");
  const v = value as Record<string, unknown>;
  if (typeof v.operation !== "string" || !["start","finish"].includes(v.operation) || typeof v.executionId !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(v.executionId) || typeof v.trigger !== "string" || !["weekly","deployment","manual"].includes(v.trigger)) throw new Error("shape");
  if (v.operation === "start") return { operation: "start", executionId: v.executionId, trigger: v.trigger as ServiceRequest["trigger"] };
  if (!Array.isArray(v.reports) || v.reports.length > IMPORT_LIMIT.reports || (v.errorCode !== undefined && v.errorCode !== "runner_failed")) throw new Error("shape");
  return { operation: "finish", executionId: v.executionId, trigger: v.trigger as ServiceRequest["trigger"], reports: v.reports, ...(v.errorCode ? { errorCode: "runner_failed" } : {}) };
}
