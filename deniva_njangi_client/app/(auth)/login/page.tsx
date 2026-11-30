import { AuthLayout } from '@/components/auth-layout';
import { AuthLoginSwitcher } from '@/components/auth-login-switcher';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login',
  description: 'Log in to your AFLOFI organization or member account.',
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Load your account"
      subtitle="Choose your account type to continue."
    >
      <AuthLoginSwitcher />
    </AuthLayout>
  );
}
