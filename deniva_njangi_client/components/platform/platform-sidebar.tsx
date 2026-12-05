'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Buildings,
  ChartBar,
  CreditCard,
  Gear,
  Heartbeat,
  Lifebuoy,
  Receipt,
  SignOut,
  Users,
} from '@phosphor-icons/react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { getPlatformMeta, signOut } from '@/services/auth';
import Image from 'next/image';
import { toast } from 'sonner';

const platformNav = [
  { title: 'Overview', url: '/platform', icon: ChartBar },
  { title: 'Organizations', url: '/platform/organizations', icon: Buildings },
  { title: 'Subscriptions', url: '/platform/subscriptions', icon: CreditCard },
  { title: 'Users', url: '/platform/users', icon: Users },
  { title: 'Transactions', url: '/platform/transactions', icon: Receipt },
  { title: 'Monitoring', url: '/platform/monitoring', icon: Heartbeat },
  { title: 'Support', url: '/platform/support', icon: Lifebuoy },
  { title: 'Settings', url: '/platform/settings', icon: Gear },
];

export function PlatformSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const router = useRouter();
  const meta = getPlatformMeta();

  const handleLogout = async () => {
    try {
      signOut();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Unable to sign out',
      );
      return;
    }
    router.push('/platform/login');
  };

  return (
    <Sidebar
      collapsible="icon"
      mobileItems={[platformNav[0], platformNav[1], platformNav[3]]}
      {...props}
    >
      <SidebarHeader className="bg-sidebar border-sidebar-border sticky top-0 z-50 border-b px-3 py-3">
        <Link href="/platform" className="flex items-center gap-2.5">
          <Image
            src="/aflofi-logo.png"
            alt="AFLOFI Platform"
            width={1446}
            height={384}
            className="h-6 w-auto brightness-0 invert"
          />
          <span className="truncate text-xs font-semibold tracking-wide text-white/80 group-data-[collapsible=icon]:hidden">
            Platform
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Platform Control</SidebarGroupLabel>
          <SidebarMenu>
            {platformNav.map((item) => {
              const isActive =
                item.url === '/platform'
                  ? pathname === '/platform'
                  : pathname.startsWith(item.url);

              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={isActive}
                  >
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-sidebar-border border-t p-3">
        <div className="mb-2 group-data-[collapsible=icon]:hidden">
          <p className="truncate text-xs font-semibold text-white">
            {meta?.name || 'Platform Admin'}
          </p>
          <p className="truncate text-[11px] text-white/70">
            {meta?.email || 'platform.admin@aflofi.demo'}
          </p>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip="Log out"
              className="text-white/90 hover:bg-white/10 hover:text-white"
            >
              <SignOut />
              <span>Log out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
