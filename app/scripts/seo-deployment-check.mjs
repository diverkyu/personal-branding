import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// This guard runs before dependency installation and before the collection step receives secrets.
export function shouldCollect(env, checkedOutSha) {
  if (env.EVENT_NAME === 'workflow_dispatch' || env.EVENT_NAME === 'schedule') {
    return env.GITHUB_REF === 'refs/heads/main';
  }
  if (env.EVENT_NAME !== 'deployment_status') return false;
  // Vercel's project-specific Production label may have production_environment=false.
  // Match the operator-confirmed exact label and Vercel identities, never a prefix or event URL.
  return Boolean(env.EXPECTED_ENVIRONMENT) &&
    env.DEPLOYMENT_ENVIRONMENT === env.EXPECTED_ENVIRONMENT &&
    env.DEPLOYMENT_STATE === 'success' &&
    env.DEPLOYMENT_CREATOR === 'vercel[bot]' &&
    env.STATUS_CREATOR === 'vercel[bot]' &&
    env.EVENT_SENDER === 'vercel[bot]' &&
    /^[a-f0-9]{40}$/.test(checkedOutSha) &&
    env.DEPLOYED_SHA === checkedOutSha;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', windowsHide: true }).trim();
  const run = shouldCollect(process.env, sha);
  if (!process.env.GITHUB_OUTPUT) throw new Error('GitHub output path missing');
  appendFileSync(process.env.GITHUB_OUTPUT, `run=${run}\n`);
  process.stdout.write(run ? 'SEO collection event accepted.\n' : 'SEO collection event skipped.\n');
}
