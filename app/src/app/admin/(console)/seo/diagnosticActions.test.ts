import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/data/admin/dbServer", () => ({ adminDb: vi.fn(() => ({})) }));
vi.mock("@/data/seo/diagnostics", () => ({ importDiagnostics: vi.fn() }));
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/data/admin/dbServer";
import { importDiagnostics } from "@/data/seo/diagnostics";
import { diagnosticImportAction } from "./diagnosticActions";
beforeEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });
it("읽기·파싱 전에 인증하며 리디렉션을 삼키지 않는다", async () => {
  vi.mocked(requireAdmin).mockRejectedValue(new Error("NEXT_REDIRECT"));
  await expect(diagnosticImportAction({}, new FormData())).rejects.toThrow("NEXT_REDIRECT");
  expect(adminDb).not.toHaveBeenCalled();
});
it("빈 파일·큰 파일은 DB 접속 전에 거부", async () => {
  vi.mocked(requireAdmin).mockResolvedValue({ userId: "test", name: "시험", email: "test@example.com" });
  for (const content of ["", "x".repeat(2 * 1024 * 1024 + 1)]) {
    const form = new FormData(); form.set("report", new File([content], "test.json"));
    expect((await diagnosticImportAction({}, form)).error).toContain("2 MiB");
  }
  expect(adminDb).not.toHaveBeenCalled();
});
it("사이트 설정 누락은 기본 localhost로 저장하지 않는다", async () => {
  vi.stubEnv("SITE_URL", "");
  const form = new FormData(); form.set("report", new File(["{}"], "test.json"));
  expect((await diagnosticImportAction({}, form)).error).toContain("SITE_URL");
  expect(importDiagnostics).not.toHaveBeenCalled();
});
it("DB 오류 원문을 사용자에게 노출하지 않음", async () => {
  vi.stubEnv("SITE_URL", "https://example.com");
  vi.mocked(importDiagnostics).mockRejectedValue(new Error("secret query params"));
  const form = new FormData(); form.set("report", new File(["{}"], "test.json"));
  const result = await diagnosticImportAction({}, form);
  expect(result.error).toContain("기존 기록");
  expect(result.error).not.toContain("secret");
});
