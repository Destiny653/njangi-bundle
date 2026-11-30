import { MemberVerifyForm } from '@/components/forms/member-verify-form/member-verify-form';
import { AuthLayout } from '@/components/auth-layout';

export default function VerifyPage() {
  return (
    <AuthLayout
      title="Verify your account"
      subtitle="Enter the verification code sent to your email or phone."
    >
      <MemberVerifyForm />
    </AuthLayout>
  );
}
