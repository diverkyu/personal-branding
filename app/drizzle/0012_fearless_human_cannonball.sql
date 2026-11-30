CREATE TABLE "seo_diagnostic_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site" text NOT NULL,
	"environment" text NOT NULL,
	"execution_id" text NOT NULL,
	"trigger" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"digest" text,
	"reports" integer DEFAULT 0 NOT NULL,
	"error_code" text,
	CONSTRAINT "seo_job_execution" UNIQUE("site","environment","execution_id"),
	CONSTRAINT "seo_job_status" CHECK ("seo_diagnostic_jobs"."status" in ('running','complete','partial','failed')),
	CONSTRAINT "seo_job_trigger" CHECK ("seo_diagnostic_jobs"."trigger" in ('weekly','deployment','manual')),
	CONSTRAINT "seo_job_environment" CHECK ("seo_diagnostic_jobs"."environment" in ('production','preview','local'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "seo_job_running_key" ON "seo_diagnostic_jobs" USING btree ("site","environment") WHERE "seo_diagnostic_jobs"."status" = 'running';--> statement-breakpoint
CREATE INDEX "seo_job_started" ON "seo_diagnostic_jobs" USING btree ("site","environment","started_at");