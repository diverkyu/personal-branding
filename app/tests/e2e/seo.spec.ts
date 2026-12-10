import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { addSiteChecks, compareDocuments, documentReport, snapshotDocument, type PageObservation } from '../../src/seo/diagnostics/document';
import { parseDiagnosticReport, publicReportUrl } from '../../src/seo/diagnostics/report';
import { parseAuditHtml } from '../../src/seo/diagnostics/html';

test('사이트맵의 모든 공개 페이지에 기본 SEO 정보가 있다', async ({ page, request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  // XML이 정적 응답 캐시에 고정되면 예약 발행 후에도 오래된 URL 목록이 남는다.
  expect(sitemap.headers()["x-nextjs-cache"]).toBeUndefined();
  const paths = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(publicReportUrl(match[1]!, new URL(sitemap.url()).origin)).pathname);
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.length).toBeLessThanOrEqual(100);
  const titles = new Set<string>();
  const observations: PageObservation[] = [];
  const serverReports = [];
  const runId = randomUUID();
  const startedAt = new Date().toISOString();
  let completed = false;
  try {
    for (const path of paths) {
      const response = await page.goto(path);
      const url = publicReportUrl(page.url(), new URL(sitemap.url()).origin);
      const snapshot = await page.evaluate(snapshotDocument as () => ReturnType<typeof snapshotDocument>);
      const report = documentReport(snapshot, { url, runId: `${runId}:${observations.length}`, source: 'rendered-dom', indexing: false, xRobots: response?.headers()['x-robots-tag'] });
      const serverSnapshot = parseAuditHtml(await response!.text());
      const server = documentReport(serverSnapshot, { url, runId: `${runId}:${observations.length}`, source: 'server-html', indexing: false, xRobots: response?.headers()['x-robots-tag'] });
      report.checks.push(compareDocuments(serverSnapshot, snapshot, url));
      observations.push({ report, snapshot, status: response?.status() ?? null });
      serverReports.push(server);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
      await expect(page.locator('h1')).toHaveCount(1);
      const title = await page.title();
      expect(title.trim(), path).not.toBe('');
      expect(titles.has(title), `Duplicate title at ${path}`).toBe(false);
      titles.add(title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(new URL(canonical!).pathname).toBe(path);
      expect(new URL(canonical!).search).toBe('');
      for (const field of ['title', 'description', 'url', 'site_name', 'locale']) {
        await expect(page.locator(`meta[property="og:${field}"]`)).toHaveAttribute('content', /\S/);
      }
      await expect(page.locator('img:not([alt])')).toHaveCount(0);
      // Preview stays noindex; production indexability is checked by seo:audit --expect-on.
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      for (const block of blocks) {
        const entry = JSON.parse(block);
        expect(entry['@type']).toBeTruthy();
        if (entry['@type'] === 'VideoObject') {
          expect(entry.name).toBeTruthy();
          if (await page.locator('video[poster], img').count()) {
            expect(entry.thumbnailUrl).toBeTruthy();
          } else {
            test.info().annotations.push({ type: 'known-fixture-gap', description: path + ' has no poster in fixture data; production audit requires thumbnailUrl' });
          }
          expect(entry.uploadDate).toBeTruthy();
        }
        if (entry['@type'] === 'Article') {
          expect(entry.headline).toBeTruthy();
          expect(entry.datePublished).toBeTruthy();
        }
        if (entry['@type'] === 'Event') {
          expect(entry.name).toBeTruthy();
          expect(entry.startDate).toBeTruthy();
          expect(entry.location).toBeTruthy();
        }
      }
    }
    completed = true;
  } finally {
    addSiteChecks(observations, completed);
    const diagnostics = [...serverReports, ...observations.map(item => item.report)].map(report => parseDiagnosticReport(JSON.stringify(report), new URL(sitemap.url()).origin));
    const summary = { schemaVersion: 1, status: completed ? 'complete' : observations.length ? 'partial' : 'failed', environment: test.info().project.name, source: 'rendered-dom', runId, startedAt, finishedAt: new Date().toISOString(), planned: paths.length, checked: observations.length, skipped: paths.length - observations.length, viewport: page.viewportSize(), browser: page.context().browser()?.version(), expectedIndexing: false, notMeasured: ['field-core-web-vitals', 'actual-indexing'] };
    // Body-only attachments disappear with the list reporter; persist files for CI ingestion.
    for (const [name, value] of [['seo-diagnostics.json', diagnostics], ['seo-summary.json', summary]] as const) {
      const path = test.info().outputPath(name);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, JSON.stringify(value, null, 2));
      await test.info().attach(name, { path, contentType: 'application/json' });
    }
  }
});

