CREATE TYPE "public"."post_report_status" AS ENUM('open', 'resolved');--> statement-breakpoint
CREATE TABLE "post_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"details" text DEFAULT '' NOT NULL,
	"reporter_email" text,
	"reporter_ip_hash" text NOT NULL,
	"status" "post_report_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "posts" SET "created_at" = COALESCE("first_published_at", "published_at", "updated_at");--> statement-breakpoint
ALTER TABLE "post_reports" ADD CONSTRAINT "post_reports_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "post_reports_status_created_at_idx" ON "post_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "post_reports_ip_hash_created_at_idx" ON "post_reports" USING btree ("reporter_ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "post_reports_post_id_ip_hash_created_at_idx" ON "post_reports" USING btree ("post_id","reporter_ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "posts_author_id_created_at_idx" ON "posts" USING btree ("author_id","created_at");