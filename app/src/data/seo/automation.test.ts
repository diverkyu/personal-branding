import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, sql } from "drizzle-orm";
import path from "node:path";
import { afterAll,beforeAll,expect,it } from "vitest";
import type { AdminDb } from "@/data/admin/db";
import { seoDiagnosticJobs,seoDiagnosticRuns,contents,media } from "@/db/schema";
import { receiveAutomation,monthlyDiagnosticSummary } from "./automation";
import { bodyFromPlainText } from "@/content/body";
import { createMedia } from "@/data/admin/media";
import { diagnosticPublicScope } from "./publicScope";
const scope = { origin:"https://example.com",environment:"local" as const };
let client:PGlite,db:AdminDb;
beforeAll(async()=>{ client=new PGlite(); const d=drizzle({client}); await migrate(d,{migrationsFolder:path.resolve(__dirname,"../../../drizzle")}); db=d as unknown as AdminDb; });
afterAll(async()=>{await client.close();});
const report = (id:string,toolId="site-seo-discovery")=>({schemaVersion:2,toolId,runId:id,checkedAt:new Date().toISOString(),targetUrl:scope.origin+"/",source:toolId.startsWith("lighthouse") ? "lighthouse-lab" : "server-html",ruleSetVersion:"1.4.0",analysis:{coverage:{status:"complete",scope:"selected-pages",planned:1,checked:1,failed:0,skipped:0}},checks:[{ruleId:"http.status",outcome:"pass",summary:"가상 응답",evidenceUrl:scope.origin+"/"}]});
const start = (executionId:string)=>receiveAutomation(db,scope,{operation:"start",executionId,trigger:"manual"});
it("동시 실행은 하나만 시작하고 중복 결과는 관찰을 복제하지 않는다",async()=>{
  const results=await Promise.allSettled([start("one"),start("two")]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const job=(await db.select().from(seoDiagnosticJobs))[0]!;
  const payload={operation:"finish" as const,executionId:job.executionId,trigger:"manual" as const,reports:[report("one"),report("lh","lighthouse-lab-public")]};
  expect(await receiveAutomation(db,scope,payload)).toMatchObject({status:"complete",reports:2});
  expect(await receiveAutomation(db,scope,payload)).toMatchObject({duplicate:true});
  expect(await db.select().from(seoDiagnosticRuns)).toHaveLength(2);
  await expect(receiveAutomation(db,scope,{...payload,reports:[report("changed")]})).rejects.toThrow("덮어쓸");
  expect(await db.select().from(seoDiagnosticRuns)).toHaveLength(2);
});
it("일부 수집 실패를 성공으로 표시하지 않고 실패·재시도·출처를 검증한다",async()=>{
  await start("partial");
  expect(await receiveAutomation(db,scope,{operation:"finish",executionId:"partial",trigger:"manual",reports:[report("partial")],errorCode:"runner_failed"})).toMatchObject({status:"partial"});
  await start("failure");
  await expect(receiveAutomation(db,scope,{operation:"finish",executionId:"failure",trigger:"manual",reports:[report("fake","unknown-tool")]})).rejects.toThrow("출처");
  expect(await receiveAutomation(db,scope,{operation:"finish",executionId:"failure",trigger:"manual",reports:[],errorCode:"runner_failed"})).toMatchObject({status:"failed"});
  await expect(receiveAutomation(db,{...scope,environment:"production"},{operation:"finish",executionId:"failure",trigger:"manual",reports:[]})).rejects.toThrow("시작 기록");
});
it("시간 초과 실행은 중단 기록을 남기고 다음 실행을 허용, 다른 결과의 병렬 완료는 단 하나",async()=>{
  await start("expired");
  await db.update(seoDiagnosticJobs).set({startedAt:new Date(Date.now()-31*60*1000)}).where(eq(seoDiagnosticJobs.executionId,"expired"));
  await start("fresh");
  expect((await db.select().from(seoDiagnosticJobs).where(eq(seoDiagnosticJobs.executionId,"expired")))[0]!.status).toBe("failed");
  const finish={operation:"finish" as const,executionId:"fresh",trigger:"manual" as const};
  const results=await Promise.allSettled([receiveAutomation(db,scope,{...finish,reports:[report("winner-a")]}),receiveAutomation(db,scope,{...finish,reports:[report("winner-b")]})]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  const rows=await db.select().from(seoDiagnosticRuns);
  expect(rows.filter(r=>r.runId.startsWith("winner-"))).toHaveLength(1);
});
it("일간 한도 및 월간 KST 집계는 관측 수를 순위·고유 문제 수로 부풀리지 않는다",async()=>{
  // 월초 31분 동안 앞 테스트의 만료 작업은 실제로 전월에 속한다. 집계는 독립된 범위와 월 경계로 시험한다.
  const monthlyScope={...scope,origin:"https://monthly.example.com"};
  await db.execute(sql`insert into seo_diagnostic_jobs(site,environment,execution_id,trigger,status,started_at,finished_at)
    values (${monthlyScope.origin},'local','previous-month','manual','failed',
      (date_trunc('month',now() at time zone 'Asia/Seoul')-interval '1 second') at time zone 'Asia/Seoul',now()),
      (${monthlyScope.origin},'local','this-month','manual','failed',
      date_trunc('month',now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul',now())`);
  const summary=await monthlyDiagnosticSummary(db,monthlyScope);
  expect(summary.start).toMatch(/^\d{4}-\d{2}-01$/); expect(summary.endExclusive).toMatch(/^\d{4}-\d{2}-01$/);
  expect(summary.jobs).toBe(1); expect(summary.reports).toBe(0); expect(summary.problemObservations).toBe(0);
  await db.execute(sql`insert into seo_diagnostic_jobs(site,environment,execution_id,trigger,status,finished_at) select ${scope.origin},'local','quota-'||i,'manual','failed',now() from generate_series(1,10) i`);
  await expect(start("over-quota")).rejects.toThrow("한도");
});

it("공개 시리즈의 실제 DB 수신·미공개 거부·동일 제출 재시도",async()=>{
  const collectionScope={...scope,origin:"https://collections.example.com"};
  const actor={userId:"collection-test",name:"가상 관리자",email:"collection@example.com"};
  const poster=await createMedia(db,actor,{storage:"local",storageKey:"media/2026/12/series.webp",url:"/media-dev/series.webp",bytes:1000,width:1280,height:720,alt:"가상 포스터"});
  const row={body:bodyFromPlainText("가상 공개 기록") as unknown as Record<string,unknown>,publishedAt:new Date("2026-01-01T00:00:00Z"),createdBy:actor.userId,updatedBy:actor.userId};
  await db.insert(contents).values([
    {...row,type:"story",slug:"bohol-freediving-tour-day-1-panglao",title:"가상 첫날",status:"published"},
    {...row,type:"story",slug:"bohol-freediving-tour-day-2",title:"가상 둘째 날",status:"draft"},
    ...[1,2].map(n=>({...row,type:"video" as const,slug:`series-ep${n}`,title:`찬란한 보통의 날들 EP${n}`,status:"published" as const,tags:["찬란한 보통의 날들"],fields:{videoUrl:"https://www.youtube.com/watch?v=dQw4w9WgXcQ",duration:"1:00",hasCaptions:true,posterMediaId:poster.id}})),
  ]);
  const hubs=["/story/series/bohol-freediving","/films/series/brilliant-ordinary-days"].map(p=>collectionScope.origin+p);
  const at=(id:string,url:string,tool="site-seo-server-html")=>({...report(id,tool),targetUrl:url,checks:[{...report(id).checks[0],evidenceUrl:url}]});
  const payload={operation:"finish" as const,executionId:"collections",trigger:"manual" as const,reports:[at("collection-discovery",collectionScope.origin+"/","site-seo-discovery"),...hubs.map((url,i)=>at(`collection-${i}`,url)),at("collection-lh",collectionScope.origin+"/","lighthouse-lab-public")]};
  await receiveAutomation(db,collectionScope,{operation:"start",executionId:payload.executionId,trigger:"manual"});
  await expect(receiveAutomation(db,collectionScope,payload)).rejects.toThrow("공개 목록");
  await db.update(contents).set({status:"published"}).where(eq(contents.slug,"bohol-freediving-tour-day-2"));
  expect(await receiveAutomation(db,collectionScope,payload)).toMatchObject({status:"complete",reports:4});
  expect(await receiveAutomation(db,collectionScope,payload)).toMatchObject({duplicate:true,reports:4});
  const allowed=await diagnosticPublicScope(db,collectionScope.origin);
  expect(hubs.every(url=>allowed.has(url))).toBe(true);
  expect(allowed.has(collectionScope.origin+"/story/series/missing")).toBe(false);
  await db.update(media).set({deletedAt:new Date()}).where(eq(media.id,poster.id));
  expect((await diagnosticPublicScope(db,collectionScope.origin)).has(hubs[1]!)).toBe(false);
});
