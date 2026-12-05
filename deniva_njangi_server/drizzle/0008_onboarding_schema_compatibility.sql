ALTER TYPE public.member_role ADD VALUE IF NOT EXISTS 'owner';
--> statement-breakpoint
ALTER TYPE public.member_role ADD VALUE IF NOT EXISTS 'treasurer';
--> statement-breakpoint
ALTER TYPE public.member_role ADD VALUE IF NOT EXISTS 'accountant';
--> statement-breakpoint
ALTER TYPE public.member_role ADD VALUE IF NOT EXISTS 'loan_officer';
--> statement-breakpoint
ALTER TYPE public.member_role ADD VALUE IF NOT EXISTS 'auditor';
--> statement-breakpoint
ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS member_code text,
  ADD COLUMN IF NOT EXISTS custom_role_name text,
  ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '[]'::jsonb NOT NULL,
  ADD COLUMN IF NOT EXISTS approval_limit numeric(14, 2),
  ADD COLUMN IF NOT EXISTS kyc_status text DEFAULT 'verified' NOT NULL,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'Regular',
  ADD COLUMN IF NOT EXISTS department text,
  ADD COLUMN IF NOT EXISTS branch text,
  ADD COLUMN IF NOT EXISTS emergency_contact text,
  ADD COLUMN IF NOT EXISTS next_of_kin text,
  ADD COLUMN IF NOT EXISTS is_demo boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS cycle_id uuid,
  ADD COLUMN IF NOT EXISTS fund_id uuid,
  ADD COLUMN IF NOT EXISTS session_number integer DEFAULT 1 NOT NULL,
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS payout_confirmed boolean DEFAULT false NOT NULL,
  ADD COLUMN IF NOT EXISTS payout_amount numeric(14, 2),
  ADD COLUMN IF NOT EXISTS payout_transaction_id uuid,
  ADD COLUMN IF NOT EXISTS payout_confirmed_at timestamp,
  ADD COLUMN IF NOT EXISTS is_demo boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE public.sessions
SET code = 'SES-LEGACY-' || id::text
WHERE code IS NULL;
--> statement-breakpoint
ALTER TABLE public.sessions
  ALTER COLUMN code SET NOT NULL;
--> statement-breakpoint
ALTER TABLE public.sessions
  ADD CONSTRAINT sessions_code_unique UNIQUE (code);
--> statement-breakpoint
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS channel text DEFAULT 'in_app' NOT NULL,
  ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal' NOT NULL,
  ADD COLUMN IF NOT EXISTS delivery_status text DEFAULT 'delivered' NOT NULL,
  ADD COLUMN IF NOT EXISTS is_demo boolean DEFAULT false NOT NULL;
