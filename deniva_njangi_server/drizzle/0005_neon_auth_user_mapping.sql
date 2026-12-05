ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS neon_auth_user_id text;
--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'users_neon_auth_user_id_unique'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_neon_auth_user_id_unique UNIQUE (neon_auth_user_id);
  END IF;
END
$$;