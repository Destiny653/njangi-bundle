'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOrg } from '@/contexts/org-context';
import { getAuthToken } from '@/services/auth';
import { Skeleton } from '@/components/ui/skeleton';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { organisation, isLoading } = useOrg();

  useEffect(() => {
    // If not loading, check for auth
    if (!isLoading) {
      const token = getAuthToken();
      if (!token || !organisation) {
        router.push('/org/login');
      }
    }
  }, [isLoading, organisation, router]);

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

  // If fetching failed or no org, don't render children (redirect happening)
  if (!organisation) {
    return null;
  }

  return <>{children}</>;
}
