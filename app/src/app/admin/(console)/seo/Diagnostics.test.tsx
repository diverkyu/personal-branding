import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/data/admin/dbServer", () => ({ adminDb: vi.fn(() => ({})) }));
vi.mock("@/data/seo/diagnostics", () => ({ listDiagnostics: vi.fn(), diagnosticDetail: vi.fn() }));
vi.mock("./diagnosticActions", () => ({ diagnosticImportAction: vi.fn() }));
vi.mock("@/data/seo/findingJournal", () => ({ findingContexts: vi.fn(async () => []) }));
vi.mock("@/data/seo/store", () => ({ readSeo: vi.fn(async () => ({ journal: [] })) }));
vi.mock("./findingAction", () => ({ findingLinkAction: vi.fn() }));
vi.mock("@/data/seo/automation", () => ({ listAutomation: vi.fn(async () => []) }));
import { listDiagnostics, diagnosticDetail } from "@/data/seo/diagnostics";
import { Diagnostics } from "./Diagnostics";
const admin = { userId: "test", name: "시험", email: "test@example.com" };
beforeEach(() => { vi.clearAllMocks(); vi.stubEnv("SITE_URL", "https://example.com"); vi.mocked(listDiagnostics).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }); });
it("빈 결과·범위 미확인과 저장소 실패를 구분한다", async () => {
  const empty = renderToStaticMarkup(await Diagnostics({ admin, params: {} }));
  expect(empty).toContain("저장된 보고서가 없습니다"); expect(empty).toContain("전체 검사 범위: 미확인");
  vi.mocked(listDiagnostics).mockRejectedValue(new Error("private query"));
  const failed = renderToStaticMarkup(await Diagnostics({ admin, params: {} }));
  expect(failed).toContain("진단 저장소를 읽지 못했습니다"); expect(failed).not.toContain("private query");
});
it("근거 텍스트를 이스케이프하고 저장된 악성 URL도 링크로 출력하지 않는다", async () => {
  const now = new Date("2026-01-01T00:00:00Z");
  vi.mocked(diagnosticDetail).mockResolvedValue({
    run: { id: "id", batchId: "batch", site: "https://example.com", environment: "local", toolId: "audit", runId: "run", digest: "digest", targetUrl: "javascript:alert(1)", source: "server-html", ruleSetVersion: null, checkedAt: now, receivedAt: now, receivedBy: "test", checkCount: 1, coverage: "unknown", analysis: null },
    checks: [{ id: "observation", runId: "id", fingerprint: "fingerprint", ruleId: "meta.test", outcome: "unknown", summary: "<img src=x onerror=alert(1)>", evidenceUrl: "https://evil.test/", firstSeen: now, lastSeen: now }],
  });
  const html = renderToStaticMarkup(<>{await Diagnostics({ admin, params: { run: "id" } })}</>);
  expect(html).not.toContain("<img src=x"); expect(html).toContain("&lt;img");
  expect(html).not.toContain('href="javascript:'); expect(html).not.toContain('href="https://evil.test/');
  expect(html).toContain("최초 관찰"); expect(html).toContain("미확인");
});
