'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthToken } from '@/services/auth';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/hooks/use-user-dashboard';

export function PortalAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  const { data: user, isLoading, isError } = useMe();

  useEffect(() => {
    if (!isLoading) {
      const token = getAuthToken();
      if (!token || isError || !user) {
        router.push('/org/login'); // Or a member-specific login if applicable
      }
    }
  }, [isLoading, user, isError, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center p-4">
        <div className="flex flex-col space-y-3">
          <Skeleton className="h-[125px] w-[250px] rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}
