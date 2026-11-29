DROP INDEX "github_repositories_profile_owner_name_idx";--> statement-breakpoint
DROP INDEX "webhook_events_provider_event_id_idx";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "profile_versions" ALTER COLUMN "label" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "github_repositories" ALTER COLUMN "is_private" SET DATA TYPE boolean;--> statement-breakpoint
ALTER TABLE "project_entries" ALTER COLUMN "featured" SET DATA TYPE boolean;--> statement-breakpoint
ALTER TABLE "templates" ALTER COLUMN "is_builtin" SET DATA TYPE boolean;--> statement-breakpoint
ALTER TABLE "webhook_events" ALTER COLUMN "processed" SET DATA TYPE boolean;--> statement-breakpoint
ALTER TABLE "project_entries" ADD COLUMN "source" text DEFAULT 'authored' NOT NULL;--> statement-breakpoint
ALTER TABLE "github_publications" ADD CONSTRAINT "github_publications_installation_id_github_installations_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."github_installations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "github_publications" ADD CONSTRAINT "github_publications_release_id_portfolio_releases_id_fk" FOREIGN KEY ("release_id") REFERENCES "public"."portfolio_releases"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_releases" ADD CONSTRAINT "portfolio_releases_revision_id_profile_revisions_id_fk" FOREIGN KEY ("revision_id") REFERENCES "public"."profile_revisions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "profile_revisions_profile_id_revision_number_key" ON "profile_revisions" USING btree ("profile_id","revision_number");--> statement-breakpoint
CREATE UNIQUE INDEX "profile_versions_profile_id_label_key" ON "profile_versions" USING btree ("profile_id","label");--> statement-breakpoint
CREATE UNIQUE INDEX "github_repositories_profile_owner_name_key" ON "github_repositories" USING btree ("profile_id","owner","name");--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_events_provider_event_id_key" ON "webhook_events" USING btree ("provider","event_id");