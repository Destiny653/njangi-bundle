'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { FileMagnifyingGlass } from '@phosphor-icons/react';

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center space-y-4 px-4 text-center">
      <div className="space-y-2">
        <div className="flex justify-center">
          <div className="bg-muted rounded-full p-4">
            <FileMagnifyingGlass className="text-primary h-12 w-12 animate-pulse" />
          </div>
        </div>
        <h1 className="text-4xl font-bold tracking-tighter sm:text-6xl">404</h1>
        <p className="text-muted-foreground max-w-[600px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
          Oops! The page you&apos;re looking for doesn&apos;t exist. It might
          have been moved or deleted.
        </p>
      </div>
      <Button asChild className="rounded-full px-8">
        <Link href="/">Return Home</Link>
      </Button>
    </div>
  );
}
