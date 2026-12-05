'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';
import { useCreateOrgStore } from '@/hooks/use-create-org-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  getNeonAuthErrorMessage,
  sendNeonAuthVerification,
  signUpWithNeonAuth,
  verifyNeonAuthEmail,
} from '@/services/auth';

function SignupForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const requestedOrgSlug = searchParams.get('orgSlug');
  const orgSlug =
    requestedOrgSlug && /^[a-z0-9-]+$/.test(requestedOrgSlug)
      ? requestedOrgSlug
      : null;
  const founderEmail = useCreateOrgStore(
    (state) => state.formData.founderEmail,
  );
  const founderName = useCreateOrgStore(
    (state) => state.formData.founderName,
  );
  const resetOrgForm = useCreateOrgStore((state) => state.reset);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [verificationPending, setVerificationPending] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    if (orgSlug && founderEmail) {
      setEmail(founderEmail.trim().toLowerCase());
    }
    if (orgSlug && founderName) {
      setName(founderName.trim());
    }
  }, [founderEmail, founderName, orgSlug]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsPending(true);

    try {
      await signUpWithNeonAuth({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      setVerificationPending(true);
      await sendNeonAuthVerification(email.trim().toLowerCase());
      setMessage(
        'Account created. Enter the verification code sent to your email.',
      );
    } catch (signupError) {
      setError(
        getNeonAuthErrorMessage(
          signupError,
          'Unable to create the account or send a verification code.',
        ),
      );
    } finally {
      setIsPending(false);
    }
  };

  const handleVerify = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setIsPending(true);
    try {
      await verifyNeonAuthEmail(email.trim().toLowerCase(), verificationCode);
      setMessage('Email verified. You can now sign in.');
      setVerificationPending(false);
      if (orgSlug) {
        resetOrgForm();
        router.replace(`/org/login?slug=${encodeURIComponent(orgSlug)}`);
      }
    } catch (verificationError) {
      setError(
        getNeonAuthErrorMessage(
          verificationError,
          'Unable to verify this email address.',
        ),
      );
    } finally {
      setIsPending(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setMessage('');
    setIsResending(true);
    try {
      await sendNeonAuthVerification(email.trim().toLowerCase());
      setMessage('A new verification code has been sent to your email.');
    } catch (resendError) {
      setError(
        getNeonAuthErrorMessage(
          resendError,
          'Unable to resend the verification code.',
        ),
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthLayout
      title={
        orgSlug ? 'Create your login account' : 'Create a Neon Auth account'
      }
      subtitle={
        orgSlug
          ? 'Create a login password using the same email address you entered as the organization founder. This is separate from the organization join passcode.'
          : 'Use the same email address associated with your AFLOFI account.'
      }
    >
      {verificationPending ? (
        <form onSubmit={handleVerify} className="w-full space-y-5">
          <div className="space-y-2">
            <Label htmlFor="verification-code">Email verification code</Label>
            <Input
              id="verification-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={verificationCode}
              onChange={(event) => setVerificationCode(event.target.value)}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? 'Verifying...' : 'Verify email'}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isPending || isResending}
            onClick={handleResendCode}
          >
            {isResending ? 'Sending code...' : 'Resend verification code'}
          </Button>
          {message && <p className="text-sm text-green-700">{message}</p>}
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          <div className="space-y-2">
            <Label htmlFor="signup-name">Full name</Label>
            <Input
              id="signup-name"
              autoComplete="name"
              minLength={2}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-email">Email address</Label>
            <Input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              readOnly={Boolean(orgSlug && founderEmail)}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-password">Password</Label>
            <Input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          {message && <p className="text-sm text-green-700">{message}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link
              href={
                orgSlug
                  ? `/org/login?slug=${encodeURIComponent(orgSlug)}`
                  : '/org/login'
              }
              className="text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
          <p className="text-center text-xs text-muted-foreground">
            Creating an account does not grant platform or organization access.
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
