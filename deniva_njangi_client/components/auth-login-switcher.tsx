'use client';

import { useState, Suspense } from 'react';
import {
  LoginForm,
  LoginFormPrefill,
} from '@/components/forms/login-form/login-form';
import {
  MemberLoginForm,
  MemberLoginPrefill,
} from '@/components/forms/member-login-form/member-login-form';
import { DemoAccessCard } from '@/components/auth/demo-access-card';

type AccountType = 'organization' | 'member';

export function AuthLoginSwitcher() {
  const [accountType, setAccountType] = useState<AccountType>('organization');
  const [orgPrefill, setOrgPrefill] = useState<LoginFormPrefill | null>(null);
  const [memberPrefill, setMemberPrefill] =
    useState<MemberLoginPrefill | null>(null);

  return (
    <div>
      <div
        className="mb-6 grid grid-cols-2 rounded-lg bg-zinc-100 p-1"
        role="tablist"
        aria-label="Choose account type"
      >
        {(['organization', 'member'] as const).map((type) => (
          <button
            key={type}
            id={`login-tab-${type}`}
            type="button"
            role="tab"
            aria-selected={accountType === type}
            aria-controls="login-panel"
            onClick={() => setAccountType(type)}
            className={`min-h-10 rounded-md px-3 text-sm font-semibold capitalize transition-colors ${
              accountType === type
                ? 'bg-white text-[#542177] shadow-sm'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div
        id="login-panel"
        role="tabpanel"
        aria-labelledby={`login-tab-${accountType}`}
      >
        {accountType === 'organization' ? (
          <Suspense>
            <LoginForm showDemoCard={false} prefill={orgPrefill} />
          </Suspense>
        ) : (
          <MemberLoginForm showDemoCard={false} prefill={memberPrefill} />
        )}
      </div>

      <DemoAccessCard
        currentContext={accountType === 'organization' ? 'org' : 'member'}
        onFillCredentials={(acc) => {
          if (acc.loginPage === '/org/login') {
            setAccountType('organization');
            setOrgPrefill({
              slug: acc.slug,
              passcode: acc.password,
              nonce: Date.now(),
            });
          } else if (acc.loginPage === '/login') {
            setAccountType('member');
            setMemberPrefill({
              identifier: acc.email,
              passcode: acc.password,
              nonce: Date.now(),
            });
          }
        }}
      />
    </div>
  );
}
