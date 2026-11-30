'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  PasswordResetRequestSchema,
  PasswordResetVerifySchema,
  PasswordResetRequestValues,
  PasswordResetVerifyValues,
} from '@/lib/schemas/auth.schema';
import { useAuthMutations } from '@/hooks/use-auth-mutations';
import { useRouter } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Mail, Key, Eye, EyeOff, ArrowLeft, Lock } from 'lucide-react';

export default function SetPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [showPassword, setShowPassword] = useState(false);

  const { useRequestPasswordOtp, useSetPassword } = useAuthMutations();
  const requestOtpMutation = useRequestPasswordOtp();
  const setPasswordMutation = useSetPassword();

  const requestForm = useForm<PasswordResetRequestValues>({
    resolver: zodResolver(PasswordResetRequestSchema),
    defaultValues: {
      identifier: '',
    },
  });

  const verifyForm = useForm<PasswordResetVerifyValues>({
    resolver: zodResolver(PasswordResetVerifySchema),
    defaultValues: {
      identifier: '',
      code: '',
      password: '',
    },
  });

  const onRequestSubmit = (values: PasswordResetRequestValues) => {
    requestOtpMutation.mutate(values, {
      onSuccess: () => {
        setStep('verify');
        verifyForm.setValue('identifier', values.identifier);
      },
    });
  };

  const onVerifySubmit = (values: PasswordResetVerifyValues) => {
    setPasswordMutation.mutate(values, {
      onSuccess: () => {
        router.push('/login');
      },
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <AuthLayout
      title={step === 'request' ? 'Set your password' : 'Verify your identity'}
      subtitle={
        step === 'request'
          ? 'Enter your email or phone to receive a verification code.'
          : 'Enter the code sent to you and choose a new password.'
      }
    >
      <div className="w-full space-y-6">
        <div className="flex flex-col space-y-2 text-center">
          <div className="mb-2 flex justify-start">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() =>
                step === 'verify' ? setStep('request') : router.push('/login')
              }
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {step === 'request' ? (
          <Form {...requestForm}>
            <form
              onSubmit={requestForm.handleSubmit(onRequestSubmit)}
              className="space-y-4"
            >
              <FormField
                control={requestForm.control}
                name="identifier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email or Phone</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                        <Input
                          placeholder="member@example.com"
                          className="h-10 py-1 pl-10 text-sm"
                          {...field}
                          autoComplete="username"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="h-10 w-full font-bold"
                disabled={requestOtpMutation.isPending}
              >
                {requestOtpMutation.isPending ? 'Sending...' : 'Get OTP'}
              </Button>
            </form>
          </Form>
        ) : (
          <Form {...verifyForm}>
            <form
              onSubmit={verifyForm.handleSubmit(onVerifySubmit)}
              className="space-y-6"
            >
              <FormField
                control={verifyForm.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Verification Code</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                        <Input
                          placeholder="Enter code"
                          className="h-10 py-1 pl-10 text-sm"
                          type="password"
                          {...field}
                          autoComplete="off"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={verifyForm.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Key className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="******"
                          className="h-10 py-1 pr-10 pl-10 text-sm"
                          {...field}
                          autoComplete="new-password"
                        />
                        <button
                          type="button"
                          onClick={togglePasswordVisibility}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={verifyForm.control}
                name="identifier"
                render={({ field }) => <input type="hidden" {...field} />}
              />

              <div className="flex flex-col gap-2 pt-2">
                <Button
                  type="submit"
                  className="h-10 w-full font-bold"
                  disabled={setPasswordMutation.isPending}
                >
                  {setPasswordMutation.isPending
                    ? 'Setting Password...'
                    : 'Set Password'}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </div>
    </AuthLayout>
  );
}
