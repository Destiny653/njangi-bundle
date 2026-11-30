import { Suspense } from 'react';
import { LoginForm } from '@/components/forms/login-form/login-form';
import { AuthLayout } from '@/components/auth-layout';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Organization Login',
  description: 'Log in to your AFLOFI organization dashboard.',
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Organization login"
      subtitle="Sign in to manage your organization."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
