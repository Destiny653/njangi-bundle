ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'voluntary_savings';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'target_savings';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'fixed_savings';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'emergency_fund';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'investment_fund';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'welfare_fund';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'loan_pool';
ALTER TYPE public.fund_type ADD VALUE IF NOT EXISTS 'admin_fee';

ALTER TABLE public.funds RENAME COLUMN default_amount TO amount;
ALTER TABLE public.funds
	ALTER COLUMN amount TYPE numeric(14, 2),
	ALTER COLUMN amount SET DEFAULT 0,
	ALTER COLUMN amount SET NOT NULL,
	ADD COLUMN type public.fund_type DEFAULT 'social_savings' NOT NULL,
	ADD COLUMN currency text DEFAULT 'XAF' NOT NULL,
	ADD COLUMN min_contribution numeric(14, 2),
	ADD COLUMN max_contribution numeric(14, 2),
	ADD COLUMN target_amount numeric(14, 2),
	ADD COLUMN frequency text DEFAULT 'weekly' NOT NULL,
	ADD COLUMN is_mandatory boolean DEFAULT false NOT NULL,
	ADD COLUMN allow_withdrawals boolean DEFAULT true NOT NULL,
	ADD COLUMN requires_withdrawal_approval boolean DEFAULT true NOT NULL,
	ADD COLUMN min_duration_days integer DEFAULT 0 NOT NULL,
	ADD COLUMN interest_rate numeric(6, 3) DEFAULT 0,
	ADD COLUMN late_penalty_amount numeric(14, 2) DEFAULT 0,
	ADD COLUMN maturity_date timestamp,
	ADD COLUMN status text DEFAULT 'active' NOT NULL,
	ADD COLUMN config jsonb,
	ADD COLUMN is_demo boolean DEFAULT false NOT NULL;

ALTER TABLE public.accounts
	ADD COLUMN organisation_id uuid,
	ADD COLUMN account_number text,
	ADD COLUMN status text DEFAULT 'active' NOT NULL,
	ADD COLUMN opening_balance numeric(14, 2) DEFAULT 0 NOT NULL,
	ADD COLUMN interest_earned numeric(14, 2) DEFAULT 0 NOT NULL,
	ADD COLUMN is_demo boolean DEFAULT false NOT NULL;

UPDATE public.accounts
SET account_number = 'NJ' || upper(replace(id::text, '-', ''))
WHERE account_number IS NULL;

UPDATE public.accounts AS account
SET organisation_id = member.organisation_id
FROM public.members AS member
WHERE account.member_id = member.id
	AND account.organisation_id IS NULL;

ALTER TABLE public.accounts ALTER COLUMN account_number SET NOT NULL;
CREATE UNIQUE INDEX accounts_account_number_unique
	ON public.accounts (account_number);

DO $$
BEGIN
	IF NOT EXISTS (
		SELECT 1
		FROM pg_constraint
		WHERE conname = 'accounts_organisation_id_organisations_id_fk'
			AND conrelid = 'public.accounts'::regclass
	) THEN
		ALTER TABLE public.accounts
			ADD CONSTRAINT accounts_organisation_id_organisations_id_fk
			FOREIGN KEY (organisation_id)
			REFERENCES public.organisations (id);
	END IF;
END $$;

CREATE TABLE public.activity_logs (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	organisation_id uuid NOT NULL
		REFERENCES public.organisations (id),
	actor_user_id uuid REFERENCES public.users (id),
	actor_member_id uuid,
	actor_name text,
	event_type text NOT NULL,
	entity_type text NOT NULL,
	entity_id uuid,
	summary text NOT NULL,
	details jsonb,
	is_demo boolean DEFAULT false NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL
);