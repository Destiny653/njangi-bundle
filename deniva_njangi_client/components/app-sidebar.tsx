'use client';

import {
  Calendar,
  CreditCard,
  FileText,
  Gear,
  HandCoins,
  Users,
  Wallet,
  Plus,
} from '@phosphor-icons/react';

import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { TeamSwitcher } from '@/components/team-switcher';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { NavFunds } from './nav-funds';
import { useOrg } from '@/contexts/org-context';
import { useTransactionSheet } from '@/components/providers/transaction-sheet-provider';
import { useSessionStore } from '@/stores/session-store';
import { format } from 'date-fns';

const navMain = [
  {
    title: 'Calendar',
    url: '/app',
    icon: Calendar,
  },
  {
    title: 'Members',
    url: '/app/members',
    icon: Users,
  },
  {
    title: 'Funds',
    url: '/app/funds',
    icon: Wallet,
  },
  {
    title: 'Disbursements',
    url: '/app/disbursements',
    icon: HandCoins,
  },
  {
    title: 'Loans',
    url: '/app/loans',
    icon: HandCoins, // Using HandCoins for now, though CreditCard or Wallet also work. HandCoins is already imported.
  },
  {
    title: 'Transactions',
    url: '/app/transactions',
    icon: CreditCard,
  },
  {
    title: 'Reports',
    url: '/app/reports',
    icon: FileText,
  },
  {
    title: 'Settings',
    url: '/app/settings',
    icon: Gear,
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { organisation } = useOrg();
  const { open } = useTransactionSheet();
  const { activeSessionId, activeSessionCode, activeSessionDate } =
    useSessionStore();

  const user = {
    name: organisation?.name || 'User',
    email: organisation ? `admin@${organisation.slug}.com` : 'user@example.com',
    avatar: '/avatars/user.jpg',
  };

  const teams = [
    {
      name: organisation?.name || 'AFLOFI',
      logo: '/aflofi-logo.png',
      plan: 'Enterprise',
    },
  ];

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="bg-sidebar border-sidebar-border sticky top-0 z-50 border-b">
        <TeamSwitcher teams={teams} />

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={open}
              disabled={!activeSessionId}
              tooltip="Record Transaction"
              className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground h-9 w-full justify-start gap-2 px-2 shadow-sm transition-all"
            >
              <Plus className="h-4 w-4" weight="bold" />
              <span>Record Transaction</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {activeSessionId && (
          <SidebarGroup className="py-2 group-data-[collapsible=icon]:hidden">
            <div className="bg-sidebar-primary text-sidebar-primary-foreground flex flex-col gap-1 rounded-md border p-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-sidebar-primary-foreground/70 text-[10px] font-bold tracking-wider uppercase">
                  Active Session
                </span>
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-sm leading-none font-bold">
                  {activeSessionCode}
                </span>
                {activeSessionDate && (
                  <span className="text-sidebar-primary-foreground/70 mt-1 text-[10px]">
                    {format(new Date(activeSessionDate), 'PPP')}
                  </span>
                )}
              </div>
            </div>
          </SidebarGroup>
        )}
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} label="Main" />
        <NavFunds />
        {/* <NavProjects projects={projects} /> */}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
