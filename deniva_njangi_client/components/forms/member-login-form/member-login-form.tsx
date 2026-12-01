'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginSchema, LoginFormValues } from '@/lib/schemas/index.schema';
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
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { DemoAccessCard } from '@/components/auth/demo-access-card';

export interface MemberLoginPrefill {
  identifier: string;
  passcode: string;
  nonce: number;
}

export function MemberLoginForm({
  showDemoCard = true,
  prefill,
}: {
  showDemoCard?: boolean;
  prefill?: MemberLoginPrefill | null;
}) {
  const { useMemberLogin } = useAuth();
  const loginMutation = useMemberLogin();
  const [showPasscode, setShowPasscode] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      identifier: '',
      passcode: '',
    },
  });

  useEffect(() => {
    if (prefill) {
      form.setValue('identifier', prefill.identifier);
      form.setValue('passcode', prefill.passcode);
    }
  }, [form, prefill]);

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  return (
    <Card className="w-full border-none shadow-none lg:w-[400px]">
      <CardHeader className="space-y-1 px-0 pb-5 text-left">
        <CardTitle className="text-lg font-semibold tracking-tight text-gray-900">
          Member Login
        </CardTitle>
        <CardDescription className="text-sm text-gray-500">
          Enter your email/phone and passcode to access your account
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="identifier"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium text-gray-700">
                      Email or Phone
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <Input
                          placeholder="member@example.com"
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
                control={form.control}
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
                          type={showPasscode ? 'text' : 'password'}
                          placeholder="••••••••"
                          className="focus:border-primary h-10 border-zinc-200 bg-zinc-50 pr-4 pl-10 text-sm transition-all focus:bg-white focus:ring-0"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasscode(!showPasscode)}
                          className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                          aria-label={showPasscode ? 'Hide password' : 'Show password'}
                        >
                          {showPasscode ? (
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
                'Login'
              )}
            </Button>
            <div className="mt-4 text-center text-sm">
              <Link
                href="/set-password"
                className="text-primary font-medium hover:underline"
              >
                Set Password
              </Link>
            </div>
          </form>
        </Form>

        {showDemoCard && (
          <DemoAccessCard
            currentContext="member"
            onFillCredentials={(acc) => {
              form.setValue('identifier', acc.email);
              form.setValue('passcode', acc.password);
            }}
          />
        )}
      </CardContent>
    </Card>
  );
}
