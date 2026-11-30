import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { auditOrigin } from '../src/seo/diagnostics/audit.ts';
import { parseDiagnosticImport } from '../src/seo/diagnostics/import.ts';

// Operators configure one trusted origin. Event payloads and uploaded URLs never choose destinations.
const origin = auditOrigin(process.env.SITE_URL || '');
if (new URL(origin).protocol !== 'https:') throw new Error('Scheduled audits require HTTPS');
const token = process.env.SEO_DIAGNOSTICS_TOKEN || '';
if (!/^[a-zA-Z0-9_-]{32,128}$/.test(token)) throw new Error('Diagnostic credential missing');
const endpoint = `${origin}/api/seo/diagnostics`;
const mode = process.argv[2] || 'manual';
if (!['weekly','deployment','manual','monthly'].includes(mode)) throw new Error('Invalid schedule mode');
const executionId = process.env.GITHUB_RUN_ID ? `github-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT || '1'}` : `manual-${randomUUID()}`;
const folder = 'artifacts/seo-scheduled';
await mkdir(folder,{ recursive: true });
async function request(body) {
  // Network timeouts/5xx retry the exact same body and IDs. 4xx require operator correction.
  const json = body ? JSON.stringify(body) : undefined;
  for (let attempt=0; attempt<3; attempt++) {
    let response;
    try { response = await fetch(endpoint,{ method: body ? 'POST' : 'GET',redirect:'error',signal:AbortSignal.timeout(60_000),headers:{ authorization:`Bearer ${token}`, 'content-type':'application/json' },body:json }); }
    catch { if (attempt===2) throw new Error('Diagnostic receiver unreachable'); }
    if (response?.ok) return response.json();
    if (response && response.status<500) { await response.body?.cancel(); throw new Error(`Diagnostic receiver refused (${response.status})`); }
    await response?.body?.cancel();
    if (attempt<2) await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
  }
  throw new Error('Diagnostic receiver unavailable after retries');
}
function run(script,args) {
  return new Promise(resolve=>{
    const child = spawn(process.execPath,['node_modules/tsx/dist/cli.mjs',script,...args],{ windowsHide:true,stdio:'inherit',env:{ ...process.env,SEO_DIAGNOSTICS_TOKEN:'',NEXT_TELEMETRY_DISABLED:'1' } });
    child.once('error',()=>resolve(false)); child.once('exit',code=>resolve(code===0));
  });
}
try {
  if (mode==='monthly') {
    const data = await request();
    await writeFile(`${folder}/monthly.json`,JSON.stringify(data,null,2));
    await writeFile(`${folder}/monthly.md`,`# 월간 기술 SEO 운영 기록\n\n${data.start} ~ ${data.endExclusive} 직전 (KST)\n\n- 자동 실행 ${data.jobs}개\n- 관찰 보고서 ${data.reports}개\n- 문제·개선 권장 관찰 ${data.problemObservations}개 (고유 문제 수와 다름)\n\n검색 성과·순위 변화는 별도 성과 화면에서 확인합니다. 수동 일지는 자동 변경하지 않습니다.\n`);
  } else {
    const start = await request({ operation:'start',executionId,trigger:mode });
    if (start.status!=='running') throw new Error('Execution already finished');
    for (const directory of ['artifacts/seo-audit','artifacts/lighthouse']) {
      await mkdir(directory,{ recursive:true }); await writeFile(`${directory}/diagnostics.json`,'[]');
    }
    const htmlOk = await run('scripts/seo-audit.mjs',[origin,'--expect-on','--max-pages=100']);
    const labOk = await run('scripts/seo-lighthouse.mjs',['public']);
    const reports = [];
    for (const file of ['artifacts/seo-audit/diagnostics.json','artifacts/lighthouse/diagnostics.json']) {
      try {
        const raw = await readFile(file,'utf8');
        if (JSON.parse(raw).length) reports.push(...parseDiagnosticImport(raw,origin));
      } catch { /* The final failure marker preserves unavailable collection rather than fabricating success. */ }
    }
    const payload = { operation:'finish',executionId,trigger:mode,reports,...(!htmlOk || !labOk ? {errorCode:'runner_failed'} : {}) };
    await writeFile(`${folder}/submission.json`,JSON.stringify(payload));
    const result = await request(payload);
    await writeFile(`${folder}/receipt.json`,JSON.stringify(result,null,2));
    process.stdout.write(`Diagnostic receiver: ${result.status}, reports=${result.reports}\n`);
    if (result.status!=='complete') process.exitCode=1;
  }
} catch {
  // Keep the replayable public-only payload in Actions artifacts. Never log the request/token.
  process.stderr.write('Scheduled SEO did not complete. Check the Actions artifact and receiver status. Existing reports are preserved.\n');
  process.exitCode=1;
}
