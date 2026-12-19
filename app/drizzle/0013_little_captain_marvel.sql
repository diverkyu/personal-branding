CREATE TABLE "seo_strategy_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"field" text NOT NULL,
	"title" text NOT NULL,
	"question" text NOT NULL,
	"question_key" text NOT NULL,
	"action" text NOT NULL,
	"source" text NOT NULL,
	"evidence" text NOT NULL,
	"checked_on" date NOT NULL,
	"target_content_id" uuid,
	"related_content_id" uuid,
	"status" text DEFAULT 'pending' NOT NULL,
	"review_reason" text,
	"revisit_on" date,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text NOT NULL,
	"updated_by" text NOT NULL,
	CONSTRAINT "seo_strategy_candidate_question" UNIQUE("field","question_key"),
	CONSTRAINT "seo_strategy_candidate_field" CHECK ("seo_strategy_candidates"."field" in ('freediving', 'ai', 'brand')),
	CONSTRAINT "seo_strategy_candidate_action" CHECK ("seo_strategy_candidates"."action" in ('improve', 'link', 'new')),
	CONSTRAINT "seo_strategy_candidate_source" CHECK ("seo_strategy_candidates"."source" in ('public_review', 'operator_question')),
	CONSTRAINT "seo_strategy_candidate_status" CHECK ("seo_strategy_candidates"."status" in ('pending', 'reviewed', 'held', 'excluded')),
	CONSTRAINT "seo_strategy_candidate_version" CHECK ("seo_strategy_candidates"."version" >= 1),
	CONSTRAINT "seo_strategy_candidate_review_reason" CHECK (("seo_strategy_candidates"."status" in ('held','excluded')) = ("seo_strategy_candidates"."review_reason" is not null) and ("seo_strategy_candidates"."revisit_on" is null or "seo_strategy_candidates"."status" = 'held'))
);
--> statement-breakpoint
CREATE TABLE "seo_strategy_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"content_id" uuid,
	"ever_linked" boolean DEFAULT false NOT NULL,
	"brief" text NOT NULL,
	"evidence_source" text NOT NULL,
	"evidence_checked_on" date NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text NOT NULL,
	"updated_by" text NOT NULL,
	CONSTRAINT "seo_strategy_plan_candidate" UNIQUE("candidate_id"),
	CONSTRAINT "seo_strategy_plan_reference" CHECK ("seo_strategy_plans"."content_id" is null or "seo_strategy_plans"."ever_linked"),
	CONSTRAINT "seo_strategy_plan_version" CHECK ("seo_strategy_plans"."version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "seo_strategy_candidates" ADD CONSTRAINT "seo_strategy_candidates_target_content_id_contents_id_fk" FOREIGN KEY ("target_content_id") REFERENCES "public"."contents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_strategy_candidates" ADD CONSTRAINT "seo_strategy_candidates_related_content_id_contents_id_fk" FOREIGN KEY ("related_content_id") REFERENCES "public"."contents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_strategy_plans" ADD CONSTRAINT "seo_strategy_plans_candidate_id_seo_strategy_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."seo_strategy_candidates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seo_strategy_plans" ADD CONSTRAINT "seo_strategy_plans_content_id_contents_id_fk" FOREIGN KEY ("content_id") REFERENCES "public"."contents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "seo_strategy_candidate_queue" ON "seo_strategy_candidates" USING btree ("status","checked_on","id");