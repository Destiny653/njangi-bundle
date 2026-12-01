'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { getAuthToken, removeAuthToken } from '@/services/auth';
import { platformService } from '@/services/platform.service';
import { Skeleton } from '@/components/ui/skeleton';

export function PlatformAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = getAuthToken();

  const { data: admin, isLoading, isError } = useQuery({
    queryKey: ['platform-me'],
    queryFn: platformService.getMe,
    enabled: Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (!token) {
      router.replace('/platform/login');
      return;
    }
    if (!isLoading && (isError || !admin)) {
      removeAuthToken();
      router.replace('/platform/login');
    }
  }, [token, isLoading, isError, admin, router]);

  if (!token || isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-8 w-1/2" />
        </div>
      </div>
    );
  }

  if (!admin) return null;

  return <>{children}</>;
}
