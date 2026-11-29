/** Explicit dev-only integration test. No existing account/key is changed.
 * Run with the independently confirmed dev env file and SEO_TEST_DB_BRANCH=dev.
 * --migrate applies pending additive migrations; no production target is permitted.
 */
import assert from "node:assert/strict";
import { createHash, createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { openSync, closeSync } from "node:fs";
import { spawn, type ChildProcess } from "node:child_process";
import { eq, inArray, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/neon-http/migrator";
import { chromium, expect, type Page } from "@playwright/test";
import { getDb } from "../src/db/client";
import { authUser } from "../src/db/auth-schema";
import { auditLog, seoDiagnosticRuns, seoFindingObservations, seoFindings } from "../src/db/schema";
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
  const journal = JSON.parse(await readFile("drizzle/meta/_journal.json", "utf8")) as { entries: { tag: string; when: number }[] };
  const applied = await db.execute(sql`select hash, created_at from drizzle.__drizzle_migrations order by created_at`);
  for (const row of applied.rows as { hash: string; created_at: string }[]) {
    const entry = journal.entries.find(e => e.when === Number(row.created_at)); assert(entry, "Unknown migration");
    const raw = await readFile(`drizzle/${entry.tag}.sql`, "utf8");
    assert([raw, raw.replace(/\r\n/g, "\n")].some(value => createHash("sha256").update(value).digest("hex") === row.hash), "Migration checksum mismatch");
  }
  if (applied.rows.length < journal.entries.length) {
    assert(process.argv.includes("--migrate"), "Pending dev migration: pass --migrate explicitly");
    assert(journal.entries.slice(applied.rows.length).every(e => e.tag.startsWith("0010_")), "Only the reviewed 0010 may be applied");
    await migrate(db, { migrationsFolder: "drizzle" });
  }
  const migrated = await db.execute(sql`select count(*)::int as total from drizzle.__drizzle_migrations`);
  assert.equal(migrated.rows[0]!.total, journal.entries.length);
  process.stdout.write("dev migrations: 11/11 verified\n");
  const baseline = async () => (await db.execute(sql`select
    (select count(*) from auth_user)::int as users, (select count(*) from contents)::int as contents,
    (select count(*) from site_settings)::int as settings, (select count(*) from seo_journal)::int as journal,
    (select count(*) from seo_sync)::int as sync, (select count(*) from seo_diagnostic_runs)::int as runs`)).rows[0];
  const before = await baseline();
  const marker = randomUUID(), toolId = `dev-smoke-${marker}`;
  const origin = "http://127.0.0.1:3203", scope = { origin, environment: "preview" as const };
  const secret = randomBytes(48).toString("base64url"), password = randomBytes(30).toString("base64url");
  const email = `seo-test-${marker}@example.com`;
  const auth = createAuth({ db: db as never, secret, baseURL: origin, secureCookies: false });
  let userId: string | undefined, server: ChildProcess | undefined;
  let page: Page | undefined;
  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  const log = openSync(`${output}/server.log`, "a");
  const env = { ...process.env, SITE_URL: origin, SITE_INDEXING: "off", VERCEL_ENV: "preview", BETTER_AUTH_SECRET: secret, NEXT_DIST_DIR: ".next-seo-dev", LOG_LEVEL: "warn" };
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
    const activePage = page;
    const upload = async (value: unknown) => {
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
    assert((await listDiagnostics(adminDb, actor, scope)).total >= 2);
    await writeFile(`${output}/result.json`, JSON.stringify({ passed: true, migrationCount: 11, widths: [390, 768, 1440], verified: ["login", "TOTP", "import", "retry", "conflict rollback", "private URL rejection", "source filter", "detail", "existing SEO menus", "contents", "settings"] }, null, 2));
    process.stdout.write("dev authenticated browser: passed\n");
  } catch (error) {
    if (page?.url().startsWith(origin + "/admin/seo/diagnostics")) {
      await writeFile(`${output}/failure.txt`, String(error));
      await page.screenshot({ path: `${output}/failure.png`, fullPage: true });
    }
    throw new Error("Dev test failed");
  } finally {
    await browser?.close();
    if (server) { server.kill(); await new Promise<void>(resolve => { if (server!.exitCode !== null) resolve(); else server!.once("exit", () => resolve()); }); }
    closeSync(log);
    const ownRuns = await db.select({ id: seoDiagnosticRuns.id }).from(seoDiagnosticRuns).where(eq(seoDiagnosticRuns.toolId, toolId));
    if (ownRuns.length) await db.delete(seoFindingObservations).where(inArray(seoFindingObservations.runId, ownRuns.map(r => r.id)));
    await db.delete(seoFindings).where(eq(seoFindings.toolId, toolId));
    await db.delete(seoDiagnosticRuns).where(eq(seoDiagnosticRuns.toolId, toolId));
    if (userId) { await db.delete(auditLog).where(eq(auditLog.actorId, userId)); await db.delete(authUser).where(eq(authUser.id, userId)); }
    assert.deepEqual(await baseline(), before, "Existing table counts changed");
    process.stdout.write("dev synthetic records/account removed; existing table counts preserved\n");
  }
}
main().catch(() => { process.stderr.write(`Dev verification failed at: ${phase}. Secret/error payload withheld.\n`); process.exitCode = 1; });
