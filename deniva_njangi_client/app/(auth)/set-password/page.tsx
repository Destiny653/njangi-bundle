'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  getNeonAuthErrorMessage,
  requestNeonAuthPasswordReset,
  resetNeonAuthPassword,
} from '@/services/auth';

function PasswordResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const organizationSlug = searchParams.get('slug');
  const signInHref =
    searchParams.get('context') === 'platform'
      ? '/platform/login'
      : organizationSlug
        ? `/org/login?slug=${encodeURIComponent(organizationSlug)}`
        : '/org/login';
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsPending(true);

    try {
      if (otpSent) {
        await resetNeonAuthPassword(
          email.trim().toLowerCase(),
          otp.trim(),
          password,
        );
        router.replace(signInHref);
        return;
      }

      await requestNeonAuthPasswordReset(email.trim().toLowerCase());
      setOtpSent(true);
      setMessage(
        'If an account exists for that email, a password reset code has been sent. Check your inbox and spam folder.',
      );
    } catch (requestError) {
      setError(
        getNeonAuthErrorMessage(
          requestError,
          'Unable to process the password reset request.',
        ),
      );
    } finally {
      setIsPending(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    setMessage('');
    setIsPending(true);
    try {
      await requestNeonAuthPasswordReset(email.trim().toLowerCase());
      setMessage(
        'If an account exists for that email, a new password reset code has been sent.',
      );
    } catch (requestError) {
      setError(
        getNeonAuthErrorMessage(
          requestError,
          'Unable to send a password reset code.',
        ),
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <AuthLayout
      title={otpSent ? 'Enter your reset code' : 'Reset your password'}
      subtitle={
        otpSent
          ? 'Enter the one-time code sent to your email and choose a new password.'
          : "We'll email you a one-time password reset code."
      }
    >
      <form onSubmit={handleSubmit} className="w-full space-y-5">
        {otpSent ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="reset-otp">Email verification code</Label>
              <Input
                id="reset-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="reset-email">Email address</Label>
            <Input
              id="reset-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        )}
        {message && <p className="text-sm text-green-700">{message}</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending
            ? 'Please wait...'
            : otpSent
              ? 'Update password'
              : 'Send reset code'}
        </Button>
        {otpSent && (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isPending}
            onClick={handleResendCode}
          >
            Resend code
          </Button>
        )}
        <p className="text-center text-sm text-muted-foreground">
          <Link href={signInHref} className="text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default function SetPasswordPage() {
  return (
    <Suspense>
      <PasswordResetForm />
    </Suspense>
  );
}
