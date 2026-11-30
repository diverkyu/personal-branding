/** Explicit dev-only integration test. No existing account/key is changed.
 * Run with the independently confirmed dev env file and SEO_TEST_DB_BRANCH=dev.
 * --migrate applies pending additive migrations; no production target is permitted.
 */
import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { openSync, closeSync } from "node:fs";
import { spawn, type ChildProcess } from "node:child_process";
import { and, eq, inArray, sql, or, like } from "drizzle-orm";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { chromium, expect, type Page } from "@playwright/test";
import { getDb } from "../src/db/client";
import { authUser } from "../src/db/auth-schema";
import { auditLog, seoDiagnosticRuns, seoFindingObservations, seoFindings, seoFindingJournalLinks, seoJournal, seoNaverChecks, seoDiagnosticJobs } from "../src/db/schema";
import { documentReport } from "../src/seo/diagnostics/document";
import { parseAuditHtml } from "../src/seo/diagnostics/html";
import { createAuth } from "../src/lib/auth/config";
import { createAdminAccount } from "../src/lib/auth/accounts";
import { enableTotp } from "../src/lib/auth/twoFactor";
import { importDiagnostics, listDiagnostics } from "../src/data/seo/diagnostics";
import type { AdminDb } from "../src/data/admin/db";

function totp(uri: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...(new URL(uri).searchParams.get("secret") ?? "").replace(/=+$/, "").toUpperCase()].map(c => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const secret = Buffer.from(bits.match(/.{8}/g)!.map(b => parseInt(b, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", secret).update(counter).digest(), offset = h[h.length - 1]! & 15;
  return String((h.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
let phase = "dev guard";
async function main() {
  const connection = process.env.DATABASE_URL;
  if (!connection || process.env.SEO_TEST_DB_BRANCH !== "dev" || process.env.VERCEL_ENV === "production") throw new Error("Confirmed dev environment required");
  // This assertion complements the operator's independently confirmed dev marker.
  if (!new URL(connection).hostname.endsWith(".neon.tech")) throw new Error("Expected Neon dev endpoint");
  const db = getDb(connection), adminDb = db as unknown as AdminDb;
  const output = "artifacts/seo-diagnostics-dev";
  await mkdir(output, { recursive: true });
  await writeFile(`${output}/result.json`,JSON.stringify({passed:false,status:"running"}));
  const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8")) as { entries: { tag: string; when: number }[] };
  const applied = await db.execute(sql`select hash, created_at from drizzle.__drizzle_migrations order by created_at`);
  for (const row of applied.rows as { hash: string; created_at: string }[]) {
    const entry = journal.entries.find(e => e.when === Number(row.created_at)); assert(entry, "Unknown migration");
    const raw = await readFile(`drizzle/${entry.tag}.sql`, "utf8");
    assert([raw, raw.replace(/\r\n/g, "\n")].some(value => createHash("sha256").update(value).digest("hex") === row.hash), "Migration checksum mismatch");
  }
  if (applied.rows.length < journal.entries.length) {
    assert(process.argv.includes("--migrate"), "Pending dev migration: pass --migrate explicitly");
    assert(journal.entries.slice(applied.rows.length).every(e => /^(0010|0011|0012)_/.test(e.tag)), "Only reviewed SEO migrations may be applied");
    await migrate(db, { migrationsFolder: "drizzle" });
  }
  const migrated = await db.execute(sql`select count(*)::int as total from drizzle.__drizzle_migrations`);
  assert.equal(migrated.rows[0]!.total, journal.entries.length);
  process.stdout.write(`dev migrations: ${journal.entries.length}/${journal.entries.length} verified\n`);
  const baseline = async () => (await db.execute(sql`select
    (select count(*) from auth_user)::int as users, (select count(*) from contents)::int as contents,
    (select count(*) from site_settings)::int as settings, (select count(*) from seo_journal)::int as journal,
    (select count(*) from seo_sync)::int as sync, (select count(*) from seo_diagnostic_runs)::int as runs,
    (select count(*) from seo_finding_journal_links)::int as links,(select count(*) from seo_naver_checks)::int as naver,(select count(*) from seo_diagnostic_jobs)::int as jobs`)).rows[0];
  const before = await baseline();
  const marker = randomUUID(), toolId = `dev-smoke-${marker}`;
  const origin = "http://127.0.0.1:3203", scope = { origin, environment: "preview" as const };
  const secret = randomBytes(48).toString("base64url"), password = randomBytes(30).toString("base64url");
  const email = `seo-test-${marker}@example.com`;
  const diagnosticToken = randomBytes(36).toString("base64url");
  assert.equal((await db.select().from(seoNaverChecks).where(eq(seoNaverChecks.scope, `preview:${origin}`))).length,0,"Existing Naver test scope must not be overwritten");
  const auth = createAuth({ db: db as never, secret, baseURL: origin, secureCookies: false });
  let userId: string | undefined, server: ChildProcess | undefined;
  let page: Page | undefined;
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  const log = openSync(`${output}/server.log`, "a");
  const env = { ...process.env, SITE_URL: origin, SITE_INDEXING: "off", VERCEL_ENV: "preview", BETTER_AUTH_SECRET: secret, NEXT_DIST_DIR: ".next-seo-dev", LOG_LEVEL: "warn",SEO_DIAGNOSTICS_ENABLED:"true",SEO_DIAGNOSTICS_TOKEN:diagnosticToken };
  const command = (args: string[]) => new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, args, { env, windowsHide: true, stdio: ["ignore", log, log] });
    child.on("error", reject); child.on("exit", code => code === 0 ? resolve() : reject(new Error("Local process failed")));
  });
  try {
    userId = (await createAdminAccount(auth, { email, password, name: "SEO 가상 시험" })).userId;
    const initial = await auth.api.signInEmail({ body: { email, password }, returnHeaders: true });
    const cookie = initial.headers.getSetCookie().map(c => c.split(";")[0]).join("; ");
    const enabled = await enableTotp(auth, { password, headers: new Headers({ cookie }) });
    await auth.api.verifyTOTP({ body: { code: totp(enabled.totpURI), trustDevice: false }, headers: new Headers({ cookie }) });
    const actor = { userId, name: "SEO 가상 시험", email };
    const report = (runId: string, source = "server-html") => ({ schemaVersion: 1, toolId, runId, checkedAt: new Date().toISOString(), targetUrl: origin + "/", source, ruleSetVersion: "1.2.0", checks: [{ ruleId: "meta.description", outcome: "unknown", summary: "가상 시험 관찰 — 실제 사이트 점수가 아닙니다.", evidenceUrl: origin + "/" }] });
    const first = report("atomic");
    assert.equal((await importDiagnostics(adminDb, actor, JSON.stringify(first), scope)).imported, 1);
    assert.equal((await importDiagnostics(adminDb, actor, JSON.stringify(first), scope)).duplicates, 1);
    await assert.rejects(importDiagnostics(adminDb, actor, JSON.stringify([report("rolled-back"), { ...first, checks: [{ ...first.checks[0], outcome: "pass" }] }]), scope), /같은 실행 ID/);
    assert.equal((await db.select().from(seoDiagnosticRuns).where(eq(seoDiagnosticRuns.toolId, toolId))).length, 1);
    process.stdout.write("dev atomic import / duplicate / rollback: passed\n");
    // Build a real local app. The temporary auth key is process-only and never saved.
    phase = "build";
    if (!process.argv.includes("--skip-build")) await command(["node_modules/next/dist/bin/next", "build"]);
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3203", "-H", "127.0.0.1"], { env, windowsHide: true, stdio: ["ignore", log, log] });
    let ready = false;
    for (let n = 0; n < 60; n++) { try { const r = await fetch(`${origin}/admin/login`); if (r.ok) { ready = true; break; } } catch { /* Local server is still starting. */ } await new Promise(resolve => setTimeout(resolve, 1000)); }
    assert(ready, "Local app did not start");
    phase = "browser launch";
    browser = await chromium.launch({ channel: "chrome" });
    const context = await browser.newContext(); page = await context.newPage();
    page.setDefaultTimeout(30_000);
    phase = "unauthenticated redirect";
    await page.goto(`${origin}/admin/seo/diagnostics`); await expect(page).toHaveURL(/\/admin\/login$/);
    phase = "password login";
    await page.getByLabel("이메일 (필수)", { exact: true }).fill(email);
    phase = "password field";
    await page.getByLabel("비밀번호 (필수)", { exact: true }).fill(password);
    phase = "password submit";
    await page.getByRole("button", { name: "다음", exact: true }).click();
    phase = "password redirect";
    process.stdout.write(`login path: ${new URL(page.url()).pathname}\n`);
    await expect(page).toHaveURL(/two-factor/);
    phase = "TOTP login";
    await page.getByLabel("인증 코드 (6자리)").fill(totp(enabled.totpURI)); await page.getByRole("button", { name: "로그인", exact: true }).click();
    await expect(page).toHaveURL(`${origin}/admin`);
    await page.goto(`${origin}/admin/seo/diagnostics`);
    phase = "browser import";
    process.stdout.write("dev password / TOTP login: passed\n");
    const uploaded = report("browser", "rendered-dom");
    Object.assign(uploaded,{schemaVersion:2,ruleSetVersion:"1.4.0",analysis:{
      ...documentReport(parseAuditHtml('<html lang="ko"><head><title>가상 프리다이빙 페이지</title><meta name="description" content="가상 데이터로 검증하는 페이지별 소개입니다."></head><body><h1>프리다이빙 안내</h1><h2>수업 소개</h2><img src="/test.webp" alt="가상 바다 사진" width="400" height="300"></body></html>'),{url:origin+"/",runId:"fixture",source:"rendered-dom",indexing:false}).analysis,
      coverage:{status:"complete",scope:"selected-pages",planned:1,checked:1,failed:0,skipped:0}
    }});
    uploaded.checks[0]!.outcome="warn";
    const activePage = page;
    const upload = async (value: unknown) => {
      const disclosure = activePage.getByText("보고서 파일 가져오기", {exact:true});
      if (!(await activePage.getByLabel("JSON 보고서").isVisible())) await disclosure.click();
      await activePage.getByLabel("JSON 보고서").setInputFiles({ name: "diagnostics.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)) });
      await activePage.getByRole("button", { name: "보고서 가져오기", exact: true }).click();
    };
    phase = "first upload";
    await upload(uploaded); await expect(page.getByRole("status")).toContainText("새 보고서 1개");
    await page.getByRole("button", { name: "보고서 가져오기", exact: true }).click(); await expect(page.getByRole("status")).toContainText("기존 보고서 1개");
    phase = "conflict upload";
    await upload({ ...uploaded, checks: [{ ...uploaded.checks[0], outcome: "pass" }] }); await expect(page.getByRole("main").getByRole("alert")).toContainText("같은 실행 ID");
    phase = "private upload";
    await upload({ ...report("private"), targetUrl: origin + "/admin" }); await expect(page.getByRole("main").getByRole("alert")).toContainText("공개 URL");
    phase = "source filter";
    await page.getByLabel("관찰 출처").selectOption("rendered-dom"); await page.getByRole("button", { name: "조회", exact: true }).click();
    await expect(page.getByText("총 1개", { exact: false })).toBeVisible();
    await page.getByRole("link", { name: origin + "/", exact: true }).click();
    await expect(page.getByRole("region", { name: "보고서 상세" })).toContainText("가상 시험 관찰");
    await expect(page.getByText("가상 프리다이빙 페이지",{exact:true})).toBeVisible();
    phase="link journal";
    await page.getByRole("button",{name:"조치 일지 연결",exact:true}).click();
    await expect(page.getByRole("link",{name:"연결된 조치 일지",exact:true})).toBeVisible();
    phase = "responsive screenshots";
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.screenshot({ path: `${output}/diagnostics-${width}.png`, fullPage: true });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}`);
    }
    phase = "existing menus";
    for (const section of ["overview", "performance", "indexing", "journal", "connections"]) {
      const response = await page.goto(`${origin}/admin/seo/${section}`); assert.equal(response?.status(), 200);
      await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
    }
    for (const route of ["/admin/contents", "/admin/settings"]) {
      const response = await page.goto(origin + route); assert.equal(response?.status(), 200);
    }
    phase="Naver manual record";
    await page.goto(`${origin}/admin/seo/connections?engine=naver`);
    await expect(page.getByText("기다려도 이 화면에 자동 반영되지 않습니다.",{exact:false})).toBeVisible();
    await page.getByText("네이버 원본 확인 결과 기록",{exact:true}).click();
    await page.getByLabel("사이트 소유확인",{exact:true}).selectOption("confirmed");
    await page.getByLabel("사이트맵 제출",{exact:true}).selectOption("submitted");
    await page.getByLabel("원본 성과 자료",{exact:true}).selectOption("empty");
    await page.getByLabel("확인 근거·메모").fill("가상 수동 확인 기록");
    await page.getByRole("button",{name:"네이버 확인 기록 저장"}).click();
    await expect(page.locator("p").filter({hasText:/^가상 수동 확인 기록$/})).toBeVisible();
    await page.reload(); await expect(page.locator("p").filter({hasText:/^가상 수동 확인 기록$/})).toBeVisible();
    for(const width of [390,768,1440]) { await page.setViewportSize({width,height:1000}); await page.screenshot({path:`${output}/naver-${width}.png`,fullPage:true}); assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)); }
    phase="service ingestion";
    const api=(value:unknown,token=diagnosticToken)=>fetch(`${origin}/api/seo/diagnostics`,{method:"POST",headers:{authorization:`Bearer ${token}`,"content-type":"application/json"},body:JSON.stringify(value)});
    assert.equal((await api({},"wrong")).status,401);
    const executionId=`dev-${marker}`;
    assert.equal((await api({operation:"start",executionId,trigger:"manual"})).status,200);
    const serviceReport={...uploaded,toolId:"site-seo-discovery",runId:`${marker}-service`,source:"server-html"};
    const payload={operation:"finish",executionId,trigger:"manual",reports:[serviceReport]};
    assert.equal((await api(payload)).status,200);
    const duplicate=await (await api(payload)).json(); assert.equal(duplicate.duplicate,true);
    assert.equal((await db.select().from(seoDiagnosticRuns).where(eq(seoDiagnosticRuns.runId,serviceReport.runId))).length,1);
    await page.goto(`${origin}/admin/seo/diagnostics`); await page.getByText("정기 검사·자동 저장 상태",{exact:true}).click(); await expect(page.getByText("일부 결과 수신",{exact:false})).toBeVisible();
    assert((await listDiagnostics(adminDb, actor, scope)).total >= 2);
    await writeFile(`${output}/result.json`, JSON.stringify({ passed: true, migrationCount: journal.entries.length, widths: [390, 768, 1440], verified: ["login", "TOTP", "import", "retry", "conflict rollback", "private URL rejection", "source filter", "Page Analysis", "journal linking", "Naver save/reload", "service authorization", "service ingestion and duplicate", "existing SEO menus", "contents", "settings"] }, null, 2));
    process.stdout.write("dev authenticated browser: passed\n");
  } catch (error) {
    await writeFile(`${output}/result.json`,JSON.stringify({passed:false,status:"failed",phase}));
    if (page?.url().startsWith(origin + "/admin/seo/")) {
      await writeFile(`${output}/failure.txt`, String(error));
      await page.screenshot({ path: `${output}/failure.png`, fullPage: true });
    }
    throw new Error("Dev test failed");
  } finally {
    await browser?.close();
    if (server) { server.kill(); await new Promise<void>(resolve => { if (server!.exitCode !== null) resolve(); else server!.once("exit", () => resolve()); }); }
    closeSync(log);
    const ownRuns = await db.select({ id: seoDiagnosticRuns.id,batch:seoDiagnosticRuns.batchId }).from(seoDiagnosticRuns).where(or(eq(seoDiagnosticRuns.toolId, toolId),like(seoDiagnosticRuns.runId,`${marker}%`)));
    const ownObservations=ownRuns.length ? await db.select().from(seoFindingObservations).where(inArray(seoFindingObservations.runId,ownRuns.map(r=>r.id))) : [];
    if(ownObservations.length) await db.delete(seoFindingJournalLinks).where(inArray(seoFindingJournalLinks.observationId,ownObservations.map(o=>o.id)));
    if(userId) await db.delete(seoJournal).where(eq(seoJournal.updatedBy,userId));
    if(userId) await db.delete(seoNaverChecks).where(and(eq(seoNaverChecks.scope,`preview:${origin}`),eq(seoNaverChecks.updatedBy,userId)));
    await db.delete(seoDiagnosticJobs).where(eq(seoDiagnosticJobs.executionId,`dev-${marker}`));
    if (ownRuns.length) await db.delete(seoFindingObservations).where(inArray(seoFindingObservations.runId, ownRuns.map(r => r.id)));
    if(ownObservations.length) await db.delete(seoFindings).where(and(inArray(seoFindings.fingerprint,ownObservations.map(o=>o.fingerprint)),sql`not exists(select 1 from seo_finding_observations o where o.fingerprint=${seoFindings.fingerprint})`));
    if(ownRuns.length) { await db.delete(seoDiagnosticRuns).where(inArray(seoDiagnosticRuns.id,ownRuns.map(r=>r.id))); await db.delete(auditLog).where(inArray(auditLog.targetId,ownRuns.map(r=>r.batch))); }
    if (userId) { await db.delete(auditLog).where(eq(auditLog.actorId, userId)); await db.delete(authUser).where(eq(authUser.id, userId)); }
    assert.deepEqual(await baseline(), before, "Existing table counts changed");
    process.stdout.write("dev synthetic records/account removed; existing table counts preserved\n");
  }
}
main().catch(() => { process.stderr.write(`Dev verification failed at: ${phase}. Secret/error payload withheld.\n`); process.exitCode = 1; });
