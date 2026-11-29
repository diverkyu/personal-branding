CREATE TABLE "seo_diagnostic_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch_id" uuid NOT NULL,
	"site" text NOT NULL,
	"environment" text NOT NULL,
	"tool_id" text NOT NULL,
	"run_id" text NOT NULL,
	"digest" text NOT NULL,
	"target_url" text NOT NULL,
	"source" text NOT NULL,
	"rule_set_version" text,
	"checked_at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"received_by" text NOT NULL,
	"check_count" integer NOT NULL,
	"coverage" text DEFAULT 'unknown' NOT NULL,
	CONSTRAINT "seo_diagnostic_run_key" UNIQUE("site","environment","tool_id","run_id"),
	CONSTRAINT "seo_diagnostic_environment" CHECK ("seo_diagnostic_runs"."environment" in ('production','preview','local')),
	CONSTRAINT "seo_diagnostic_coverage" CHECK ("seo_diagnostic_runs"."coverage" = 'unknown')
);
--> statement-breakpoint
CREATE TABLE "seo_finding_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"fingerprint" text NOT NULL,
	"rule_id" text NOT NULL,
	"outcome" text NOT NULL,
	"summary" text NOT NULL,
	"evidence_url" text NOT NULL,
	CONSTRAINT "seo_observation_run_rule" UNIQUE("run_id","rule_id"),
	CONSTRAINT "seo_observation_outcome" CHECK ("seo_finding_observations"."outcome" in ('pass','warn','fail','unknown'))
);
--> statement-breakpoint
CREATE TABLE "seo_findings" (
	"fingerprint" text PRIMARY KEY NOT NULL,
	"site" text NOT NULL,
	"environment" text NOT NULL,
	"target_url" text NOT NULL,
	"rule_id" text NOT NULL,
	"source" text NOT NULL,
	"tool_id" text NOT NULL,
	"first_seen" timestamp with time zone NOT NULL,
	"last_seen" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "seo_finding_observations" ADD CONSTRAINT "seo_finding_observations_run_id_seo_diagnostic_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."seo_diagnostic_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_finding_observations" ADD CONSTRAINT "seo_finding_observations_fingerprint_seo_findings_fingerprint_fk" FOREIGN KEY ("fingerprint") REFERENCES "public"."seo_findings"("fingerprint") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seo_diagnostic_received" ON "seo_diagnostic_runs" USING btree ("site","environment","received_at");--> statement-breakpoint
CREATE INDEX "seo_observation_finding" ON "seo_finding_observations" USING btree ("fingerprint");