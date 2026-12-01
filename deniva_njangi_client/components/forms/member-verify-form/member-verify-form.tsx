'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MemberVerificationSchema,
  MemberVerificationFormValues,
} from '@/lib/schemas/index.schema';
import { useAuth } from '@/hooks/use-auth';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { getDemoOtpHint } from '@/services/auth';

function VerifyFormContent() {
  const searchParams = useSearchParams();
  const identifier = searchParams.get('identifier') || '';
  const demoHint = getDemoOtpHint(identifier);

  const { useMemberVerify } = useAuth();
  const verifyMutation = useMemberVerify();

  const form = useForm<MemberVerificationFormValues>({
    resolver: zodResolver(MemberVerificationSchema),
    defaultValues: {
      identifier: identifier,
      code: '',
    },
  });

  useEffect(() => {
    if (identifier) {
      form.setValue('identifier', identifier);
    }
  }, [identifier, form]);

  const onSubmit = (values: MemberVerificationFormValues) => {
    verifyMutation.mutate(values);
  };

  return (
    <Card className="w-full border-none shadow-none lg:w-100">
      <CardHeader className="space-y-1 px-0 text-center">
        <div className="bg-primary/10 mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full">
          <ShieldCheck className="text-primary h-8 w-8" />
        </div>
        <CardTitle className="text-xl font-semibold tracking-tight text-gray-900">
          Verify Login
        </CardTitle>
        <CardDescription className="text-base text-gray-500">
          We sent a verification code to <strong>{identifier}</strong>. <br />
          Enter it below to continue.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {demoHint?.code && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>
              Demo Mode OTP:{' '}
              <strong className="font-mono">{demoHint.code}</strong>
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-7 bg-white px-2 text-xs"
              onClick={() => form.setValue('code', demoHint.code)}
            >
              Use Code
            </Button>
          </div>
        )}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">One-Time Password</FormLabel>
                  <FormControl>
                    <div className="flex justify-center">
                      <InputOTP maxLength={6} {...field}>
                        <InputOTPGroup>
                          <InputOTPSlot index={0} />
                          <InputOTPSlot index={1} />
                          <InputOTPSlot index={2} />
                          <InputOTPSlot index={3} />
                          <InputOTPSlot index={4} />
                          <InputOTPSlot index={5} />
                        </InputOTPGroup>
                      </InputOTP>
                    </div>
                  </FormControl>
                  <FormMessage className="text-center" />
                </FormItem>
              )}
            />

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
                'Verify Code'
              )}
            </Button>

            <div className="text-center text-sm text-gray-500">
              Didn&apos;t receive the code?{' '}
              <button
                type="button"
                className="text-primary font-medium hover:underline"
                onClick={() => {
                  // Logic to resend code could go here
                }}
              >
                Resend
              </button>
            </div>

            <div className="text-center text-sm">
              <Link
                href="/login"
                className="text-gray-500 hover:text-gray-900 hover:underline"
              >
                Back to login
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export function MemberVerifyForm() {
  return (
    <Suspense
      fallback={
        <div className="flex h-100 w-full items-center justify-center">
          <div className="border-primary h-8 w-8 animate-spin rounded-full border-2 border-t-transparent" />
        </div>
      }
    >
      <VerifyFormContent />
    </Suspense>
  );
}
