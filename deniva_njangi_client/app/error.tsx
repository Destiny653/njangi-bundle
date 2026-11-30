'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { WarningCircle, ArrowsCounterClockwise } from '@phosphor-icons/react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center space-y-4 px-4 text-center">
      <div className="space-y-2">
        <div className="flex justify-center">
          <div className="bg-destructive/10 rounded-full p-4">
            <WarningCircle className="text-destructive h-12 w-12" />
          </div>
        </div>
        <h1 className="text-destructive text-2xl font-bold sm:text-2xl">
          Something went wrong!
        </h1>
        <p className="text-muted-foreground max-w-[600px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
          An unexpected error occurred. We&apos;ve been notified and are working
          on a fix.
        </p>
        {error.digest && (
          <p className="text-muted-foreground mt-2 font-mono text-xs">
            Error Digest: {error.digest}
          </p>
        )}
      </div>
      <div className="flex gap-4">
        <Button
          onClick={() => reset()}
          variant="default"
          className="gap-2 rounded-full px-8"
        >
          <ArrowsCounterClockwise className="h-4 w-4" />
          Try again
        </Button>
        <Button asChild variant="outline" className="rounded-full px-8">
          <Link href="/">Go Home</Link>
        </Button>
      </div>
    </div>
  );
}
