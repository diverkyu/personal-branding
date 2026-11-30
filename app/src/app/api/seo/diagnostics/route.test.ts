import { beforeEach,expect,it,vi } from "vitest";
vi.mock("server-only",()=>({}));
vi.mock("@/data/admin/dbServer",()=>({adminDb:vi.fn(()=>({}))}));
vi.mock("@/data/seo/automation",()=>({receiveAutomation:vi.fn(async()=>({status:"complete",reports:2})),monthlyDiagnosticSummary:vi.fn(async()=>({jobs:0}))}));
import { POST,GET } from "./route";
import { receiveAutomation } from "@/data/seo/automation";
const token="x".repeat(48);
beforeEach(()=>{vi.clearAllMocks(); vi.stubEnv("SEO_DIAGNOSTICS_ENABLED","true");vi.stubEnv("SEO_DIAGNOSTICS_TOKEN",token);vi.stubEnv("SITE_URL","https://example.com");});
const request=(body:unknown,authorization=`Bearer ${token}`)=>new Request("https://example.com/api/seo/diagnostics",{method:"POST",headers:{authorization,"content-type":"application/json"},body:JSON.stringify(body)});
it("관리자 쿠키·CRON_SECRET은 서비스 권한을 대신하지 못한다",async()=>{
  for(const authorization of ["","Bearer wrong"]){expect((await POST(request({},authorization))).status).toBe(401);}
  vi.stubEnv("SEO_DIAGNOSTICS_ENABLED","false");expect((await POST(request({}))).status).toBe(404);
  expect(receiveAutomation).not.toHaveBeenCalled();
});
it("인증된 제한된 입력만 수신하고 환경·actor를 업로더에게 맡기지 않는다",async()=>{
  const response=await POST(request({operation:"start",executionId:"job",trigger:"weekly",environment:"production",actorId:"admin"}));
  expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toBe("no-store");
  expect(vi.mocked(receiveAutomation).mock.calls[0]?.[2]).toEqual({operation:"start",executionId:"job",trigger:"weekly"});
});
it("무제한 스트림·지원하지 않는 명령·민감한 예외 본문을 거부",async()=>{
  expect((await POST(request({operation:"delete",executionId:"job",trigger:"weekly"}))).status).toBe(400);
  expect((await POST(request({operation:["start"],executionId:"job",trigger:"weekly"}))).status).toBe(400);
  expect((await POST(request({operation:"start",executionId:"job",trigger:["weekly"]}))).status).toBe(400);
  expect((await POST(request({x:"a".repeat(2*1024*1024+5000)}))).status).toBe(400);
  vi.mocked(receiveAutomation).mockRejectedValue(new Error("secret-token-value"));
  const r=await POST(request({operation:"start",executionId:"job",trigger:"weekly"}));expect(r.status).toBe(503);expect(await r.text()).not.toContain("secret");
  expect((await GET(new Request("https://example.com/api/seo/diagnostics"))).status).toBe(401);
});
