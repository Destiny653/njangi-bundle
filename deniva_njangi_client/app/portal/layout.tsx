'use client';

import React from 'react';
import Image from 'next/image';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { PortalSidebar } from '@/components/portal/portal-sidebar';
import { PortalAuthGuard } from '@/components/portal/portal-auth-guard';
import { MemberTransactionSheetProvider } from '@/components/portal/member-transaction-sheet-provider';
import { usePathname } from 'next/navigation';
import { DemoModeBanner } from '@/components/shared/demo-mode-banner';

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // Check if we are in an organisation-specific portal page
  const isOrgContext =
    pathname.startsWith('/portal/') && pathname.split('/').length > 2;

  if (!isOrgContext) {
    return (
      <div className="bg-background min-h-screen">
        <header className="bg-sidebar text-sidebar-foreground flex h-16 shrink-0 items-center justify-between gap-2 border-b px-6">
          <div className="flex items-center gap-2 font-semibold">
            <Image
              src="/aflofi-logo.png"
              alt="AFLOFI Logo"
              width={1446}
              height={384}
              className="h-6 w-auto brightness-0 invert"
            />
            <span>Member Portal</span>
          </div>
          <DemoModeBanner />
        </header>
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  return (
    <PortalAuthGuard>
      <MemberTransactionSheetProvider>
        <SidebarProvider defaultOpen={true}>
          <PortalSidebar />
          <SidebarInset>
            <DashboardHeader />
            <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 pt-0">
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
      </MemberTransactionSheetProvider>
    </PortalAuthGuard>
  );
}
