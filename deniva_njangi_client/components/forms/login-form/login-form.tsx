'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  OrgLoginSchema,
  OrgLoginFormValues,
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
import { Link as LinkIcon, Lock, Mail } from 'lucide-react';
import Link from 'next/link';

export function LoginForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const organizationSlug = searchParams.get('slug');
  const resetHref = organizationSlug
    ? `/set-password?context=org&slug=${encodeURIComponent(organizationSlug)}`
    : '/set-password?context=org';
  const { useOrgLogin } = useAuth();
  const loginMutation = useOrgLogin();

  const form = useForm<OrgLoginFormValues>({
    resolver: zodResolver(OrgLoginSchema),
    defaultValues: {
      slug: '',
      email: '',
      passcode: '',
    },
  });

  useEffect(() => {
    const urlSlug = searchParams.get('slug');
    if (urlSlug) form.setValue('slug', urlSlug);
    if (searchParams.has('passcode')) {
      router.replace(
        urlSlug ? `/org/login?slug=${encodeURIComponent(urlSlug)}` : '/org/login',
      );
    }
  }, [form, router, searchParams]);

  return (
    <Card className="w-full border-none shadow-none lg:w-100">
      <CardHeader className="space-y-1 px-0 text-center">
        <CardTitle className="text-lg font-semibold tracking-tight text-gray-900">
          Organization details
        </CardTitle>
        <CardDescription className="text-base text-gray-500">
          Sign in with your Neon Auth email and password.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((values) => loginMutation.mutate(values))}
            className="space-y-6"
          >
            <FormField
              control={form.control}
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
                        autoComplete="organization"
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
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium text-gray-700">
                    Administrator Email
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        type="email"
                        placeholder="admin@example.com"
                        autoComplete="username"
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
                    Neon Auth Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <Input
                        type="password"
                        autoComplete="current-password"
                        className="focus:border-primary h-10 border-zinc-200 bg-zinc-50 pr-4 pl-10 text-sm transition-all focus:bg-white focus:ring-0"
                        {...field}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-12 w-full rounded-lg text-sm font-semibold"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending ? 'Signing in...' : 'Sign in to organisation'}
            </Button>
            <div className="text-center text-sm">
              <Link
                href={resetHref}
                className="text-primary font-medium hover:underline"
              >
                Forgot password?
              </Link>
              <span className="mx-2 text-muted-foreground">|</span>
              <Link href="/org/create" className="text-primary font-medium hover:underline">
                Create account
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
