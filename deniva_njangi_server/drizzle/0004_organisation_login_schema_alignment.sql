ALTER TYPE "organisation_access" ADD VALUE IF NOT EXISTS 'pending';
--> statement-breakpoint
ALTER TYPE "organisation_access" ADD VALUE IF NOT EXISTS 'archived';
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "category" text DEFAULT 'Community Savings Cooperative';
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "logo_url" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "address" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "contact_email" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "contact_phone" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "registration_number" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "plan_code" text DEFAULT 'free' NOT NULL;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "is_demo" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "policy_version" integer DEFAULT 1 NOT NULL;