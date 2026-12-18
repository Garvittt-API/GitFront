ALTER TABLE "billing_accounts" ADD COLUMN "monthly_readme_exports" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "billing_accounts" ADD COLUMN "readme_export_month" varchar(7);--> statement-breakpoint
ALTER TABLE "billing_accounts" ADD CONSTRAINT "billing_accounts_monthly_exports_check" CHECK ("billing_accounts"."monthly_readme_exports" >= 0);