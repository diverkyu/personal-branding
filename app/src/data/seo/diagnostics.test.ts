import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AdminDb } from "@/data/admin/db";
import { auditLog, seoDiagnosticRuns, seoFindings, seoFindingObservations, seoJournal, contents } from "@/db/schema";
import { importDiagnostics, listDiagnostics, diagnosticDetail, type DiagnosticScope } from "./diagnostics";
import { parseDiagnosticImport } from "@/seo/diagnostics/import";
const admin = { userId: "diagnostic-test", name: "가상 관리자", email: "diagnostic@example.com" };
const scope: DiagnosticScope = { origin: "https://example.com", environment: "local" };
const report = (runId: string, outcome = "fail", checkedAt = "2026-01-02T00:00:00Z") => ({ schemaVersion: 1, toolId: "test", runId, checkedAt, targetUrl: `${scope.origin}/`, source: "server-html", ruleSetVersion: "1.2.0", checks: [{ ruleId: "meta.description", outcome, summary: "검사 근거", evidenceUrl: `${scope.origin}/` }] });
let client: PGlite, db: AdminDb;
beforeAll(async () => { client = new PGlite(); const d = drizzle({ client }); await migrate(d, { migrationsFolder: path.resolve(__dirname, "../../../drizzle") }); db = d as unknown as AdminDb; });
afterAll(async () => { await client.close(); });
const save = (input: unknown, target = scope) => importDiagnostics(db, admin, JSON.stringify(input), target);
describe("진단 파일 원자적 가져오기", () => {
  it("실행·관찰·문제·활동을 함께 저장하고 상세 재조회", async () => {
    expect(await save(report("one"))).toMatchObject({ imported: 1, duplicates: 0, checks: 1 });
    const list = await listDiagnostics(db, admin, scope);
    expect(list.total).toBe(1);
    const detail = await diagnosticDetail(db, admin, scope, list.items[0]!.id);
    expect(detail?.checks[0]).toMatchObject({ outcome: "fail", summary: "검사 근거" });
    expect(detail?.run.coverage).toBe("unknown");
    expect(await db.select().from(seoFindings)).toHaveLength(1);
    expect(await db.select().from(auditLog)).toHaveLength(1);
  });
  it("같은 파일 재시도는 관찰과 활동 기록도 중복하지 않음", async () => {
    expect(await save(report("one"))).toMatchObject({ imported: 0, duplicates: 1, checks: 0 });
    expect(await db.select().from(seoFindingObservations)).toHaveLength(1);
    expect(await db.select().from(auditLog)).toHaveLength(1);
  });
  it("다른 내용의 동일 ID는 새 보고서를 포함한 파일 전체 롤백", async () => {
    await expect(save([report("new-in-conflict"), report("one", "pass")])).rejects.toThrow("같은 실행 ID");
    expect((await listDiagnostics(db, admin, scope)).total).toBe(1);
    expect(await db.select().from(seoFindingObservations)).toHaveLength(1);
    expect(await db.select().from(auditLog)).toHaveLength(1);
  });
  it("과거·미확인·새 규칙 버전도 독립 관찰로 보존, 사람 일지는 수정하지 않음", async () => {
    await save([report("older", "unknown", "2026-01-01T00:00:00Z"), { ...report("newer", "pass", "2026-01-03T00:00:00Z"), ruleSetVersion: "2.0" }]);
    const findings = await db.select().from(seoFindings);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.firstSeen.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(findings[0]?.lastSeen.toISOString()).toBe("2026-01-03T00:00:00.000Z");
    expect(await db.select().from(seoFindingObservations)).toHaveLength(3);
    expect(await db.select().from(seoJournal)).toHaveLength(0);
  });
  it("동시 같은 실행 재전송 중 한 건만 신규 저장", async () => {
    const results = await Promise.all([save(report("parallel")), save(report("parallel"))]);
    expect(results.map(r => r.imported).sort()).toEqual([0, 1]);
  });
  it("출처와 환경을 분리하고 다른 환경/사이트 상세를 차단", async () => {
    await save({ ...report("dom"), source: "rendered-dom" });
    const dom = await listDiagnostics(db, admin, scope, 1, "rendered-dom");
    expect(dom.total).toBe(1);
    expect(await diagnosticDetail(db, admin, { ...scope, environment: "production" }, dom.items[0]!.id)).toBeNull();
    expect(await diagnosticDetail(db, admin, { ...scope, origin: "https://elsewhere.example" }, dom.items[0]!.id)).toBeNull();
    expect(await diagnosticDetail(db, admin, scope, "not-a-uuid")).toBeNull();
    expect(await db.select().from(seoFindings)).toHaveLength(2);
  });
  it("미발행·존재하지 않는 콘텐츠와 비어 있는 목록 거부", async () => {
    await db.insert(contents).values({ type: "story", slug: "draft", title: "비공개 시험", status: "draft", body: { type: "doc", content: [] }, createdBy: admin.userId, updatedBy: admin.userId });
    for (const target of ["/story/draft", "/films/missing", "/films"]) {
      await expect(save({ ...report(`invalid-${target.length}`), targetUrl: scope.origin + target })).rejects.toThrow("공개 목록");
    }
    const before = (await db.select().from(seoDiagnosticRuns)).length;
    await expect(save([report("valid-before-invalid"), { ...report("invalid-evidence"), checks: [{ ...report("x").checks[0], evidenceUrl: scope.origin + "/story/draft" }] }])).rejects.toThrow();
    expect(await db.select().from(seoDiagnosticRuns)).toHaveLength(before);
  });
  it("동시 다른 내용의 동일 ID는 한 결과만 보존", async () => {
    const results = await Promise.allSettled([save(report("competing", "fail")), save(report("competing", "pass"))]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter(r => r.status === "rejected")).toHaveLength(1);
  });
  it("페이지 상한과 정렬, 출처 필터를 DB에서 적용", async () => {
    await save(Array.from({ length: 21 }, (_, i) => ({ ...report(`page-${i}`), source: "lighthouse-lab" })));
    const page1 = await listDiagnostics(db, admin, scope, 1, "lighthouse-lab");
    const page2 = await listDiagnostics(db, admin, scope, 2, "lighthouse-lab");
    expect(page1.total).toBe(21); expect(page1.items).toHaveLength(20); expect(page2.items).toHaveLength(1);
    expect(page1.items.some(r => r.id === page2.items[0]!.id)).toBe(false);
    expect((await listDiagnostics(db, admin, scope, -8)).page).toBe(1);
    expect((await listDiagnostics(db, admin, scope, Infinity)).page).toBe(1);
  });
});
describe("업로드 경계", () => {
  it("비공개·외부·query·임의 프로토콜을 허용하지 않음", () => {
    for (const url of ["https://evil.test/", scope.origin + "/admin", scope.origin + "/?token=secret", "file:///etc/passwd"]) expect(() => parseDiagnosticImport(JSON.stringify({ ...report("bad"), targetUrl: url }), scope.origin)).toThrow();
  });
  it("빈 배열·중복 실행·상한 초과·손상 JSON 거부", () => {
    for (const value of ["[]", "{broken", JSON.stringify([report("x"), report("x")]), JSON.stringify(Array.from({ length: 301 }, (_, i) => report(String(i)))), " ".repeat(2 * 1024 * 1024 + 1)]) expect(() => parseDiagnosticImport(value, scope.origin)).toThrow();
  });
  it("legacy 출처 누락 허용, 알 수 없는 키 제거", () => {
    const input = { ...report("legacy"), source: undefined, ruleSetVersion: undefined, privateCookie: "not-retained" };
    expect(parseDiagnosticImport(JSON.stringify(input), scope.origin)[0]).not.toHaveProperty("privateCookie");
  });
});
