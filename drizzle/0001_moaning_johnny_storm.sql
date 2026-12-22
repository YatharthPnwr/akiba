CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"report_slug" text NOT NULL,
	"email" text NOT NULL,
	"company" text,
	"role" text,
	"wants_call" boolean NOT NULL,
	"wants_price_alerts" boolean NOT NULL,
	"current_monthly_usd" integer NOT NULL,
	"monthly_savings_usd" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_report_slug_reports_slug_fk" FOREIGN KEY ("report_slug") REFERENCES "public"."reports"("slug") ON DELETE no action ON UPDATE no action;