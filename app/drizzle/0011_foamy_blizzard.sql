CREATE TABLE "seo_finding_journal_links" (
	"fingerprint" text PRIMARY KEY NOT NULL,
	"journal_id" uuid NOT NULL,
	"observation_id" uuid NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	"linked_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "seo_naver_checks" (
	"scope" text PRIMARY KEY NOT NULL,
	"observed_on" date NOT NULL,
	"registration" text NOT NULL,
	"sitemap" text NOT NULL,
	"collection" text NOT NULL,
	"performance" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text NOT NULL,
	CONSTRAINT "seo_naver_registration" CHECK ("seo_naver_checks"."registration" in ('confirmed','missing','unknown')),
	CONSTRAINT "seo_naver_sitemap" CHECK ("seo_naver_checks"."sitemap" in ('submitted','missing','unknown')),
	CONSTRAINT "seo_naver_collection" CHECK ("seo_naver_checks"."collection" in ('requested','unknown')),
	CONSTRAINT "seo_naver_performance" CHECK ("seo_naver_checks"."performance" in ('available','empty','unknown'))
);
--> statement-breakpoint
ALTER TABLE "seo_diagnostic_runs" DROP CONSTRAINT "seo_diagnostic_coverage";--> statement-breakpoint
ALTER TABLE "seo_journal" DROP CONSTRAINT "seo_journal_engine";--> statement-breakpoint
ALTER TABLE "seo_diagnostic_runs" ADD COLUMN "analysis" jsonb;--> statement-breakpoint
ALTER TABLE "seo_finding_journal_links" ADD CONSTRAINT "seo_finding_journal_links_fingerprint_seo_findings_fingerprint_fk" FOREIGN KEY ("fingerprint") REFERENCES "public"."seo_findings"("fingerprint") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_finding_journal_links" ADD CONSTRAINT "seo_finding_journal_links_journal_id_seo_journal_id_fk" FOREIGN KEY ("journal_id") REFERENCES "public"."seo_journal"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_finding_journal_links" ADD CONSTRAINT "seo_finding_journal_links_observation_id_seo_finding_observations_id_fk" FOREIGN KEY ("observation_id") REFERENCES "public"."seo_finding_observations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seo_finding_journal" ON "seo_finding_journal_links" USING btree ("journal_id");--> statement-breakpoint
ALTER TABLE "seo_diagnostic_runs" ADD CONSTRAINT "seo_diagnostic_coverage" CHECK ("seo_diagnostic_runs"."coverage" in ('unknown','complete','partial','failed'));--> statement-breakpoint
ALTER TABLE "seo_journal" ADD CONSTRAINT "seo_journal_engine" CHECK ("seo_journal"."engine" in ('google','bing','naver','technical'));