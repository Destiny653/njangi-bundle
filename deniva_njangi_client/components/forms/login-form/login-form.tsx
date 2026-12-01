'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  OrgLoginSchema,
  OrgLoginFormValues,
  OrgVerificationSchema,
  OrgVerificationFormValues,
} from '@/lib/schemas/user.schema';
import { useAuth } from '@/hooks/use-auth';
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Link as LinkIcon, Lock, ShieldCheck } from 'lucide-react';
import { DemoAccessCard } from '@/components/auth/demo-access-card';

type Step = 'login' | 'verify';

export interface LoginFormPrefill {
  slug?: string;
  passcode: string;
  nonce: number;
}

export function LoginForm({
  showDemoCard = true,
  prefill,
}: {
  showDemoCard?: boolean;
  prefill?: LoginFormPrefill | null;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [step, setStep] = useState<Step>('login');
  const [demoOtp, setDemoOtp] = useState<string | null>(null);

  const { useOrgLogin, useOrgVerify } = useAuth();
  const loginMutation = useOrgLogin();
  const verifyMutation = useOrgVerify();

  const loginForm = useForm<OrgLoginFormValues>({
    resolver: zodResolver(OrgLoginSchema),
    defaultValues: {
      slug: '',
      passcode: '',
    },
  });

  const verifyForm = useForm<OrgVerificationFormValues>({
    resolver: zodResolver(OrgVerificationSchema),
    defaultValues: {
      slug: '',
      code: '',
    },
  });

  const onLoginSubmit = (values: OrgLoginFormValues) => {
    loginMutation.mutate(values, {
      onSuccess: (data) => {
        verifyForm.setValue('slug', values.slug);
        setDemoOtp(data?.demoMode && data?.demoOtp ? data.demoOtp : null);
        setStep('verify');
      },
    });
  };

  const onVerifySubmit = (values: OrgVerificationFormValues) => {
    verifyMutation.mutate(values);
  };

  const handleBackToLogin = () => {
    setStep('login');
    setDemoOtp(null);
    verifyForm.reset();
  };

  useEffect(() => {
    if (prefill) {
      if (prefill.slug) loginForm.setValue('slug', prefill.slug);
      loginForm.setValue('passcode', prefill.passcode);
    }
  }, [loginForm, prefill]);

  useEffect(() => {
    const urlSlug = searchParams.get('slug');

    if (urlSlug) {
      loginForm.setValue('slug', urlSlug);
    }
    if (searchParams.has('passcode')) {
      router.replace(
        urlSlug ? `/org/login?slug=${encodeURIComponent(urlSlug)}` : '/org/login',
      );
    }
  }, [loginForm, router, searchParams]);

  if (step === 'verify') {
    return (
      <Card className="w-full border-none shadow-none lg:w-100">
        <CardHeader className="space-y-1 px-0 text-center">
          <div className="bg-primary/10 mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full">
            <ShieldCheck className="text-primary h-7 w-7" />
          </div>
          <CardTitle className="text-xl font-semibold tracking-tight text-gray-900">
            Verify Access
          </CardTitle>
          <CardDescription className="text-base text-gray-500">
            A verification code has been emailed to your organization admin.
            Enter it below to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center px-0">
          {demoOtp && (
            <div className="mb-4 flex w-full items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <span>
                Demo Mode OTP:{' '}
                <strong className="font-mono">{demoOtp}</strong>
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 bg-white px-2 text-xs"
                onClick={() => verifyForm.setValue('code', demoOtp)}
              >
                Use Code
              </Button>
            </div>
          )}
          <Form {...verifyForm}>
            <form
              onSubmit={verifyForm.handleSubmit(onVerifySubmit)}
              className="w-full space-y-6"
            >
              <FormField
                control={verifyForm.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      OTP Code
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                          placeholder="Enter OTP"
                          type="password"
                          className="focus:border-primary h-10 border-zinc-200 bg-zinc-50 pr-4 pl-10 text-sm transition-all focus:bg-white focus:ring-0"
                          {...field}
                          autoComplete="one-time-code"
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-3">
                <Button
                  type="submit"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-lg text-sm font-semibold"
                  disabled={verifyMutation.isPending}
                >
                  {verifyMutation.isPending ? (
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>Verifying...</span>
                    </div>
                  ) : (
                    'Verify & Continue'
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-gray-500 hover:bg-zinc-100"
                  onClick={handleBackToLogin}
                >
                  Back to Login
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full border-none shadow-none lg:w-100">
      <CardHeader className="space-y-1 px-0 text-center">
        <CardTitle className="text-lg font-semibold tracking-tight text-gray-900">
          Organization details
        </CardTitle>
        <CardDescription className="text-base text-gray-500">
          Enter your organization slug and passcode to continue
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Form {...loginForm}>
          <form
            onSubmit={loginForm.handleSubmit(onLoginSubmit)}
            className="space-y-6"
          >
            <div className="space-y-4">
              <FormField
                control={loginForm.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Organisation Slug
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <LinkIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                          placeholder="my-organisation"
                          className="focus:border-primary h-10 border-zinc-200 bg-zinc-50 pr-4 pl-10 text-sm transition-all focus:bg-white focus:ring-0"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={loginForm.control}
                name="passcode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Passcode
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className="focus:border-primary h-10 border-zinc-200 bg-zinc-50 pr-4 pl-10 text-sm transition-all focus:bg-white focus:ring-0"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <Button
              type="submit"
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-lg text-sm font-semibold"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Authenticating...</span>
                </div>
              ) : (
                'Login to Organisation'
              )}
            </Button>
          </form>
        </Form>

        {showDemoCard && (
          <DemoAccessCard
            currentContext="org"
            onFillCredentials={(acc) => {
              if (acc.slug) loginForm.setValue('slug', acc.slug);
              loginForm.setValue('passcode', acc.password);
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
