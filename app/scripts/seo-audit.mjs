import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runSiteAudit, auditOrigin } from '../src/seo/diagnostics/audit.ts';
import { parseAuditHtml, parseAuditSitemap } from '../src/seo/diagnostics/html.ts';

// Same CLI arguments, table and failure exit code; add bounded, validated file output.
const [input, mode = '--expect-off', cap] = process.argv.slice(2);
if (!input || !['--expect-on', '--expect-off'].includes(mode) || (cap && !/^--max-pages=\d+$/.test(cap)) || process.argv.length > 5) {
  throw new Error('Usage: npm run seo:audit -- https://your-site.example --expect-on|--expect-off [--max-pages=100]');
}
const origin = auditOrigin(input);
const maxPages = cap ? Number(cap.split('=')[1]) : 100;
if (maxPages < 1 || maxPages > 100) throw new Error('max-pages must be 1..100');
const output = fileURLToPath(new URL('../artifacts/seo-audit/', import.meta.url));
await mkdir(output, { recursive: true });
await writeFile(`${output}/summary.json`, JSON.stringify({ schemaVersion: 1, status: 'running', startedAt: new Date().toISOString() }));
await writeFile(`${output}/diagnostics.json`, '[]');
try {
  const { diagnostics, ...summary } = await runSiteAudit({ origin, indexing: mode === '--expect-on', maxPages, snapshot: parseAuditHtml, sitemap: parseAuditSitemap });
  const checks = diagnostics.flatMap(report => report.checks.map(check => ({ path: new URL(report.targetUrl).pathname, rule: check.ruleId, level: check.outcome.toUpperCase(), message: check.summary })));
  await writeFile(`${output}/diagnostics.json`, JSON.stringify(diagnostics, null, 2));
  await writeFile(`${output}/summary.json`, JSON.stringify({ ...summary, runtime: process.version }, null, 2));
  console.table(checks.filter(check => check.level !== 'PASS'));
  const failures = checks.filter(check => check.level === 'FAIL').length;
  process.stdout.write(`${JSON.stringify({ status: summary.status, coverage: summary.coverage, failures, output })}\n`);
  process.exitCode = summary.status !== 'complete' || failures ? 1 : 0;
} catch {
  await writeFile(`${output}/diagnostics.json`, '[]');
  await writeFile(`${output}/summary.json`, JSON.stringify({ schemaVersion: 1, status: 'failed', finishedAt: new Date().toISOString() }));
  process.stderr.write('SEO audit failed; no successful result retained.\n');
  process.exitCode = 1;
}
