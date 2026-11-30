import { afterEach, expect, it, vi } from "vitest";
vi.mock("@/lib/auth/session", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/data/admin/dbServer", () => ({ adminDb: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("./refreshPublic", () => ({ refreshPublic: vi.fn() }));
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/data/admin/dbServer";
import { discardHeroAction, publishHeroAction, resetHeroAction, saveHeroAction, searchHeroMediaAction } from "./heroActions";
afterEach(() => vi.resetAllMocks());
it("미인증 검색·저장·공개·폐기·초기화는 DB 접근 전에 차단한다", async () => {
  vi.mocked(requireAdmin).mockRejectedValue(new Error("AUTH_REQUIRED"));
  await expect(searchHeroMediaAction("바다",1)).rejects.toThrow("AUTH_REQUIRED");
  for (const action of [saveHeroAction,publishHeroAction,discardHeroAction,resetHeroAction]) await expect(action(new FormData())).rejects.toThrow("AUTH_REQUIRED");
  expect(adminDb).not.toHaveBeenCalled();
});
it("검색 입력이 잘못되면 인증 후에도 DB를 호출하지 않는다", async () => {
  vi.mocked(requireAdmin).mockResolvedValue({userId:"test",name:"시험",email:"test@example.com"});
  expect(await searchHeroMediaAction("a".repeat(81),1)).toMatchObject({ok:false});
  expect(await searchHeroMediaAction("",Infinity)).toMatchObject({ok:false});
  expect(adminDb).not.toHaveBeenCalled();
});
