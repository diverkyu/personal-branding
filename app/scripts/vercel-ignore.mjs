import { spawnSync } from 'node:child_process';

// Vercel skips a build only for an explicit 0. Missing history must build.
const previous = process.env.VERCEL_GIT_PREVIOUS_SHA;
if (!previous || !/^[0-9a-f]{40}$/i.test(previous)) process.exit(1);
const diff = spawnSync('git', ['diff', '--quiet', '--no-ext-diff',
  previous + '^{commit}', 'HEAD', '--', ':(top)app/'], { stdio: 'ignore' });
process.exit(diff.status === 0 ? 0 : 1);
