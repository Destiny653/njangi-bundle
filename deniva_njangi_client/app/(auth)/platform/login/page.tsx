'use client';

import React, { useState } from 'react';
import { AuthLayout } from '@/components/auth-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { Lock, Mail, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function PlatformLoginPage() {
  const { usePlatformLogin } = useAuth();
  const mutation = usePlatformLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate({ email, password });
  };

  return (
    <AuthLayout
      title="Platform administration"
      subtitle="Sign in to monitor cooperatives, subscriptions, and global ledger operations."
    >
      <Card className="w-full border-none shadow-none">
        <CardHeader className="space-y-1 px-0 pb-5 text-left">
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#542177]">
            <ShieldCheck className="h-4 w-4" />
            <span>AFLOFI SaaS Control Plane</span>
          </div>
          <CardTitle className="text-lg font-semibold tracking-tight text-gray-900">
            Administrator Sign In
          </CardTitle>
          <CardDescription className="text-sm text-gray-500">
            Enter your platform administrator email and password
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="platform-email">Administrator Email</Label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="platform-email"
                  type="email"
                  required
                  placeholder="platform.admin@aflofi.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 border-zinc-200 bg-zinc-50 pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="platform-password">Password</Label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  id="platform-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 border-zinc-200 bg-zinc-50 pr-10 pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={mutation.isPending}
              className="bg-primary text-primary-foreground hover:bg-primary/90 h-11 w-full rounded-lg text-sm font-semibold"
            >
              {mutation.isPending ? 'Signing in...' : 'Sign In to Platform Console'}
            </Button>

            <div className="text-center text-xs">
              <Link
                href="/set-password?context=platform"
                className="text-primary font-medium hover:underline"
              >
                Forgot password?
              </Link>
              <span className="mx-2 text-muted-foreground">|</span>
              <Link href="/signup" className="text-primary font-medium hover:underline">
                Create account
              </Link>
            </div>

            <div className="flex items-center justify-between text-xs text-zinc-500">
              <Link href="/org/login" className="hover:text-[#542177] hover:underline">
                Organization Login
              </Link>
              <Link href="/login" className="hover:text-[#542177] hover:underline">
                Member Portal Login
              </Link>
            </div>
          </form>

        </CardContent>
      </Card>
    </AuthLayout>
  );
}
