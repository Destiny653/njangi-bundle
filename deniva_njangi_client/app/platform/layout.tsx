'use client';

import React from 'react';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { PlatformAuthGuard } from '@/components/platform/platform-auth-guard';
import { PlatformSidebar } from '@/components/platform/platform-sidebar';
import { DemoModeBanner } from '@/components/shared/demo-mode-banner';
import { Separator } from '@/components/ui/separator';

export default function PlatformLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <PlatformAuthGuard>
      <SidebarProvider defaultOpen={true}>
        <PlatformSidebar />
        <SidebarInset>
          <DemoModeBanner />
          <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b px-6">
            <div className="flex items-center gap-2">
              <SidebarTrigger className="-ml-1 hidden md:inline-flex" />
              <Separator orientation="vertical" className="mr-2 hidden h-4 md:block" />
              <span className="text-sm font-semibold text-zinc-900">
                AFLOFI Platform Administration
              </span>
            </div>
          </header>
          <main className="flex min-w-0 flex-1 flex-col gap-6 p-6">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </PlatformAuthGuard>
  );
}
