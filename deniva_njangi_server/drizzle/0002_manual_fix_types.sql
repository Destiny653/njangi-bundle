-- Drop existing foreign key constraints
ALTER TABLE "notifications" DROP CONSTRAINT IF EXISTS "notifications_user_id_users_id_fk";
ALTER TABLE "reports" DROP CONSTRAINT IF EXISTS "reports_organisation_id_organisations_id_fk";

-- Convert column types with USING clause
ALTER TABLE "notifications" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::text::uuid;
ALTER TABLE "reports" ALTER COLUMN "organisation_id" SET DATA TYPE uuid USING "organisation_id"::text::uuid;

-- Re-add foreign key constraints
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
ALTER TABLE "reports" ADD CONSTRAINT "reports_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE no action ON UPDATE no action;
