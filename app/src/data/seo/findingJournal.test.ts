import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { AdminDb } from "@/data/admin/db";
import { seoJournal, seoFindingJournalLinks, seoFindingObservations } from "@/db/schema";
import { importDiagnostics, diagnosticDetail, listDiagnostics } from "./diagnostics";
import { linkFinding, findingContexts, assertLinkedResolution } from "./findingJournal";
import { saveJournal } from "./store";
import { readNaver, saveNaver } from "./naver";
import { diagnosticOverview } from "./diagnosticOverview";
const admin = { userId: "test", name: "가상 관리자", email: "test@example.com" };
const scope = { origin: "https://example.com", environment: "local" as const };
const input = { title: "직접 쓴 조치", engine: "technical", url: "https://example.com/", observedOn: "2026-01-01", sourceUrl: "", note: "보존할 수동 메모", periodStart: "", periodEnd: "", clicks: "", impressions: "" };
let client: PGlite, db: AdminDb;
beforeAll(async () => { vi.stubEnv("VERCEL_ENV", ""); client = new PGlite(); const d = drizzle({ client }); await migrate(d, { migrationsFolder: path.resolve(__dirname, "../../../drizzle") }); db = d as unknown as AdminDb; });
afterAll(async () => { await client.close(); vi.unstubAllEnvs(); });
const report = (tool: string, day: number, outcome: string, version = "1.4.0", complete = true) => ({ schemaVersion: 2, toolId: tool, runId: `${tool}-${day}`, checkedAt: `2026-01-${String(day).padStart(2, "0")}T00:00:00Z`, targetUrl: scope.origin + "/", source: "server-html", ruleSetVersion: version,
  analysis: { coverage: { status: complete ? "complete" : "partial", scope: "sitemap", planned: complete ? 1 : 2, checked: 1, failed: complete ? 0 : 1, skipped: 0 } }, checks: [{ ruleId: "meta.description", outcome, summary: "실제 시험 관찰", evidenceUrl: scope.origin + "/" }] });
const save = (r: unknown) => importDiagnostics(db, admin, JSON.stringify(r), scope);
async function observation(tool: string) {
  const list = await listDiagnostics(db, admin, scope);
  const run = list.items.find(r => r.toolId === tool)!;
  return (await diagnosticDetail(db, admin, scope, run.id))!.checks[0]!;
}
it("동시 연결·재전송은 같은 일지 하나만 만들고 수동 메모를 보존", async () => {
  await save(report("concurrent", 1, "fail")); const item = await observation("concurrent");
  const linked = await Promise.all([linkFinding(db, admin, scope, item.id), linkFinding(db, admin, scope, item.id)]);
  expect(linked[0]!.journalId).toBe(linked[1]!.journalId);
  expect(await db.select().from(seoJournal)).toHaveLength(1);
  expect(await db.select().from(seoFindingJournalLinks)).toHaveLength(1);
  await saveJournal(db, admin, input, scope.origin, linked[0]!.journalId, 1, "fixed");
  await save(report("concurrent", 2, "unknown"));
  expect((await db.select().from(seoJournal))[0]).toMatchObject({ note: input.note, status: "fixed", version: 2 });
});
it("과거 통과·미확인·부분 검사·다른 규칙 버전으로 해결 불가, 새 동일 규칙 통과 후 사람만 해결", async () => {
  await save(report("resolve", 3, "fail")); const item = await observation("resolve");
  const { journalId } = await linkFinding(db, admin, scope, item.id);
  await saveJournal(db, admin, input, scope.origin, journalId, 1, "fixed");
  await saveJournal(db, admin, input, scope.origin, journalId, 2, "retest");
  for (const r of [report("resolve", 1, "pass"), report("resolve", 4, "unknown"), report("resolve", 5, "pass", "1.4.0", false), report("resolve", 6, "pass", "2.0")]) {
    await save(r);
    await expect(saveJournal(db, admin, input, scope.origin, journalId, 3, "resolved")).rejects.toThrow("재검사");
  }
  await save(report("resolve", 7, "pass"));
  expect((await db.select().from(seoJournal).where(eq(seoJournal.id, journalId)))[0]!.status).toBe("retest");
  await saveJournal(db, admin, input, scope.origin, journalId, 3, "resolved");
  await save(report("resolve", 8, "fail"));
  const row = (await db.select().from(seoJournal).where(eq(seoJournal.id, journalId)))[0]!;
  expect(row).toMatchObject({ status: "resolved", note: input.note });
  const context = (await findingContexts(db, admin, scope, [item.fingerprint]))[0]!;
  expect(context.history[0]?.outcome).toBe("fail"); expect(context.journalStatus).toBe("resolved");
  expect((await diagnosticOverview(db, admin, scope)).issues.some(i => i.journalId === journalId && i.journalStatus === "resolved")).toBe(true);
});
it("기존 같은 URL의 열린 일지만 연결하고 URL·환경·관찰 접근 경계를 지킨다", async () => {
  const existing = await saveJournal(db, admin, { ...input, engine: "naver" }, scope.origin);
  await save(report("existing", 1, "warn")); const item = await observation("existing");
  await expect(linkFinding(db, admin, { ...scope, environment: "production" }, item.id, existing.id)).rejects.toThrow();
  await expect(linkFinding(db, admin, scope, item.id, "not-id")).rejects.toThrow();
  const result = await linkFinding(db, admin, scope, item.id, existing.id);
  expect(result).toEqual({ journalId: existing.id, created: false });
  await expect(assertLinkedResolution(db, existing.id, scope.origin + "/about", false, "local", scope.origin)).rejects.toThrow("대상 URL");
  await expect(assertLinkedResolution(db, existing.id, input.url, false, "preview", scope.origin)).rejects.toThrow("환경");
  expect((await db.select().from(seoJournal).where(eq(seoJournal.id, existing.id)))[0]!.note).toBe(input.note);
  expect(await findingContexts(db, admin, { ...scope, environment: "preview" }, [item.fingerprint])).toEqual([]);
});
it("통과·미확인 관찰은 자동 일지를 만들지 않고 같은 시각의 상충 관찰은 해결 금지", async () => {
  await save(report("tie", 1, "warn")); const item = await observation("tie");
  const { journalId } = await linkFinding(db, admin, scope, item.id);
  await save(report("tie", 2, "pass"));
  await save({ ...report("tie", 2, "pass"), runId: "same-time" });
  await expect(assertLinkedResolution(db, journalId, input.url, true, "local", scope.origin)).rejects.toThrow("재검사");
  const pass = (await db.select().from(seoFindingObservations).where(eq(seoFindingObservations.outcome, "pass")))[0]!;
  await expect(linkFinding(db, admin, scope, pass.id)).rejects.toThrow("개선 권장");
});
it("네이버 수동 확인은 실제 API 성공과 별개, 환경 분리·버전 충돌·유효 날짜 검사", async () => {
  const naver = { observedOn: "2026-01-01", registration: "confirmed", sitemap: "submitted", collection: "requested", performance: "empty", note: "원본에 성과 없음" };
  expect(await readNaver(db, admin, scope)).toBeNull();
  await saveNaver(db, admin, scope, naver, 0);
  expect(await readNaver(db, admin, scope)).toMatchObject({ performance: "empty", version: 1 });
  expect(await readNaver(db, admin, { ...scope, environment: "preview" })).toBeNull();
  await expect(saveNaver(db, admin, scope, naver, 0)).rejects.toThrow("다른 곳");
  await expect(saveNaver(db, admin, scope, { ...naver, registration: "invented" }, 1)).rejects.toThrow();
  await expect(saveNaver(db, admin, scope, { ...naver, observedOn: "2099-01-01" }, 1)).rejects.toThrow();
  await saveNaver(db, admin, scope, { ...naver, performance: "available" }, 1);
  expect((await readNaver(db, admin, scope))?.version).toBe(2);
});
