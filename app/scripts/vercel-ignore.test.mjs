import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const script = fileURLToPath(new URL('./vercel-ignore.mjs', import.meta.url));

test('only skip when the last successful build contains the complete app tree', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'seo-preview-'));
  const app = join(cwd, 'app');
  function git(...args) {
    return execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
      '-c', 'commit.gpgsign=false', ...args], { cwd, encoding: 'utf8' }).trim();
  }
  function commit(file) {
    writeFileSync(join(cwd, file), 'sample');
    git('add', '--', file);
    git('commit', '-qm', 'test');
    return git('rev-parse', 'HEAD');
  }
  function result(previous) {
    return spawnSync(process.execPath, [script], {
      cwd: app, env: { ...process.env, VERCEL_GIT_PREVIOUS_SHA: previous },
    }).status;
  }
  try {
    git('init', '-q');
    mkdirSync(app);
    const first = commit('app/a');
    expect(result('')).toBe(1);
    expect(result('0'.repeat(40))).toBe(1);
    expect(result('--help')).toBe(1);
    commit('README.md');
    expect(result(first)).toBe(0);
    const changed = commit('app/b');
    expect(result(first)).toBe(1);
    commit('guide.md');
    expect(result(first)).toBe(1);
    expect(result(changed)).toBe(0);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
