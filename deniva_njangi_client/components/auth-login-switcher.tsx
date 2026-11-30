'use client';

import { useState } from 'react';
import { Suspense } from 'react';
import { LoginForm } from '@/components/forms/login-form/login-form';
import { MemberLoginForm } from '@/components/forms/member-login-form/member-login-form';

type AccountType = 'organization' | 'member';

export function AuthLoginSwitcher() {
  const [accountType, setAccountType] = useState<AccountType>('organization');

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
            <LoginForm />
          </Suspense>
        ) : (
          <MemberLoginForm />
        )}
      </div>
    </div>
  );
}
