DO $$
BEGIN
  CREATE TYPE "platform_role" AS ENUM ('none', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  CREATE TYPE "organisation_access" AS ENUM (
    'active',
    'restricted',
    'suspended'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "platform_role" "platform_role" DEFAULT 'none' NOT NULL;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "access_status" "organisation_access" DEFAULT 'active' NOT NULL;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "access_reason" text;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "access_updated_at" timestamp;
--> statement-breakpoint
ALTER TABLE "organisations"
  ADD COLUMN IF NOT EXISTS "access_updated_by" uuid;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'organisations_access_updated_by_users_id_fk'
  ) THEN
    ALTER TABLE "organisations"
      ADD CONSTRAINT "organisations_access_updated_by_users_id_fk"
      FOREIGN KEY ("access_updated_by")
      REFERENCES "public"."users"("id")
      ON DELETE NO ACTION
      ON UPDATE NO ACTION;
  END IF;
END $$;