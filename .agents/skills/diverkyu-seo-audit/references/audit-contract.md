# Audit contract and priorities

Current as of 2026-12-10. Work from latest main, not the historical local admin baseline. Reuse app/src/seo/diagnostics and app/src/data/seo. Migrations 0009–0012 are existing immutable migrations. Current storage contract: docs/phase1/SEO-ADMIN.md; service boundary: SEO-INTEGRATION.md; verified execution: docs/operations/README.md.

## Implemented result contract

Reports accept schemaVersion 1 or 2, toolId, runId, checkedAt, targetUrl and checks(ruleId/outcome/summary/evidenceUrl). Optional source and ruleSetVersion distinguish server HTML, rendered DOM and Lighthouse laboratory observations. V2 adds optional bounded analysis (public page facts, lab metrics and coverage). Missing v1 data stays unknown. Reuse report.ts, analysis.ts and import.ts; do not create a competing validator.

File imports accept one report or an array: 2 MiB, 300 reports, 10,000 checks total; each report 128 KiB/100 checks. The authenticated service execution envelope differs from file imports and is owned by app/src/seo/diagnostics/service.ts and app/src/data/seo/automation.ts. Site/environment come from server configuration, never upload fields.

The stored run identity is site/environment/toolId/runId; identical normalized input is idempotent, conflicting content is rejected. Finding identity includes site/environment/tool/source/targetUrl/ruleId, not changing summary/time. Preserve observations and rule versions. Public URL syntax is followed by actual CMS publication checks, including eligible Story/Films collections. No external/admin/API/query/draft/missing URL ingestion or fetching of uploaded URLs.

## Priorities

- P0: confirmed outage or unintended index blocking of an important public page. Planned preview/empty-list noindex is not P0. Timeout alone is an unavailable observation; retry within the limit before diagnosing outage.
- P1: substantial discovery/content mismatch, broken important internal links, invalid required fields for a deliberately targeted supported search feature.
- P2: content specificity, sharing information, meaningful alt/heading improvements.
- P3: optional/long-term refinements.
- Do not turn missing metrics, a title character count or multiple H1s into a P0/P1 by itself.

## Coverage checklist (report measured and manual items separately)

Manually inspect redirects (the crawler does not follow them). Check HTTP/HTTPS; robots agent groups; sitemap/canonical agreement; robots meta + X-Robots-Tag; metadata duplicates; heading hierarchy; alt presence vs decorative emptiness; links and orphan candidates; HTML vs DOM; structured data syntax + visible-content match; image/video accessibility; mobile overflow; lab performance. A sitemap-only crawl cannot prove that a page absent from the sitemap does not exist: reconcile CMS published URLs after authenticated server-side integration, never crawl the admin.

Implemented crawler bounds: 100 public pages by default, 20s/request, 10min total, HTML/XML 2MiB, zero followed redirects and zero retries. Use current AUDIT_LIMITS and runSiteAudit as the source. Record limits/skips/failures; capped or partial scans cannot resolve findings. Manually inspect domain redirects separately. An external image host observed during rendering is not an external page-crawl seed.

## Implemented admin reconciliation

Reuse existing run/result persistence and finding identity, linked to the existing journal. Manual notes and status history survive automatic updates. Update firstSeen/lastSeen/count; recurrence creates a new observation for review. Only a successful identical rule on the identical target may offer resolution evidence; a human reviews it before moving the existing journal state. Missing pages, capped scans, schema-version changes and failed scans leave status unconfirmed. Do not infer resolution from page disappearance; preserve the existing journal and review the removal.

Authenticate on every server action using existing requireAdmin. Never run a long browser crawl inside a request handler; run the existing bounded CI scripts and preserve their actual execution states. Ingestion uses the existing dedicated SEO_DIAGNOSTICS_TOKEN and server feature gate, not an administrator cookie or CRON_SECRET. Verify origin/schema/size/run identity and idempotency before storing. Do not expose artifacts publicly or fetch arbitrary artifact URLs.
