import { describe, expect, it } from 'vitest';
import { shouldCollect } from './seo-deployment-check.mjs';

const sha = '145af1edca14f62e0e35adc5dd91cd2f23f1a63b';
// Observed production event on 2026-11-30: suffixed environment, production_environment=false.
const production = {
  EVENT_NAME: 'deployment_status',
  EXPECTED_ENVIRONMENT: 'Production – personal-branding-l1sr',
  DEPLOYMENT_ENVIRONMENT: 'Production – personal-branding-l1sr',
  DEPLOYMENT_STATE: 'success',
  DEPLOYMENT_CREATOR: 'vercel[bot]',
  STATUS_CREATOR: 'vercel[bot]',
  EVENT_SENDER: 'vercel[bot]',
  DEPLOYED_SHA: sha,
};

describe('production SEO event guard', () => {
  it('accepts the actual project-specific Vercel production event', () => {
    expect(shouldCollect(production, sha)).toBe(true);
  });
  it.each([
    ['preview', { DEPLOYMENT_ENVIRONMENT: 'Preview – personal-branding-l1sr' }],
    ['other production project', { DEPLOYMENT_ENVIRONMENT: 'Production – other-project' }],
    ['empty configuration', { EXPECTED_ENVIRONMENT: '' }],
    ['failed deployment', { DEPLOYMENT_STATE: 'failure' }],
    ['pending deployment', { DEPLOYMENT_STATE: 'pending' }],
    ['other deployment creator', { DEPLOYMENT_CREATOR: 'another-bot' }],
    ['other status creator', { STATUS_CREATOR: 'another-bot' }],
    ['other event sender', { EVENT_SENDER: 'another-bot' }],
    ['stale revision', { DEPLOYED_SHA: 'a'.repeat(40) }],
    ['missing revision', { DEPLOYED_SHA: '' }],
    ['unknown event', { EVENT_NAME: 'pull_request' }],
  ])('rejects %s before collection receives credentials', (_label, fields) => {
    expect(shouldCollect({ ...production, ...fields }, sha)).toBe(false);
  });
  it('fails closed for invalid checked-out revision or missing fields', () => {
    expect(shouldCollect(production, '')).toBe(false);
    expect(shouldCollect({}, sha)).toBe(false);
  });
  it.each(['workflow_dispatch', 'schedule'])('preserves %s on main only', (event) => {
    expect(shouldCollect({ EVENT_NAME: event, GITHUB_REF: 'refs/heads/main' }, sha)).toBe(true);
    expect(shouldCollect({ EVENT_NAME: event, GITHUB_REF: 'refs/heads/feature' }, sha)).toBe(false);
  });
});
