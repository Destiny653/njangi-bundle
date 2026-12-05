'use client';

import { useState, Suspense } from 'react';
import { LoginForm } from '@/components/forms/login-form/login-form';
import { MemberLoginForm } from '@/components/forms/member-login-form/member-login-form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type AccountType = 'organization' | 'member';

export function AuthLoginSwitcher() {
  const [accountType, setAccountType] = useState<AccountType>('organization');

  return (
    <div>
      <Select
        value={accountType}
        onValueChange={(value) => setAccountType(value as AccountType)}
      >
        <SelectTrigger aria-label="Account type" className="mb-6 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="organization">Organization</SelectItem>
          <SelectItem value="member">Member</SelectItem>
        </SelectContent>
      </Select>

      <div>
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
