ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS platform_permissions jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'active' NOT NULL,
  ADD COLUMN IF NOT EXISTS is_demo boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS last_login_at timestamp,
  ADD COLUMN IF NOT EXISTS metadata jsonb;