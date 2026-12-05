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
  House,
  PiggyBank,
  ArrowsClockwise,
  CheckSquareOffset,
  BookOpen,
  ClockCounterClockwise,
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
import { getOfficialMeta } from '@/services/auth';

const navOperations = [
  { title: 'Overview', url: '/app', icon: House },
  { title: 'Calendar', url: '/app/calendar', icon: Calendar },
  { title: 'Members', url: '/app/members', icon: Users },
  { title: 'Funds', url: '/app/funds', icon: Wallet },
  { title: 'Savings', url: '/app/savings', icon: PiggyBank },
  { title: 'Njangi', url: '/app/njangi', icon: ArrowsClockwise },
];

const navLedger = [
  { title: 'Loans', url: '/app/loans', icon: HandCoins },
  { title: 'Disbursements', url: '/app/disbursements', icon: HandCoins },
  { title: 'Transactions', url: '/app/transactions', icon: CreditCard },
  { title: 'Approvals', url: '/app/approvals', icon: CheckSquareOffset },
  { title: 'Accounting', url: '/app/accounting', icon: BookOpen },
];

const navGovernance = [
  { title: 'Reports', url: '/app/reports', icon: FileText },
  { title: 'Activity', url: '/app/activity', icon: ClockCounterClockwise },
  { title: 'Settings', url: '/app/settings', icon: Gear },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { organisation } = useOrg();
  const { open } = useTransactionSheet();
  const { activeSessionId, activeSessionCode, activeSessionDate } =
    useSessionStore();
  const official = getOfficialMeta();

  const user = {
    name: official?.name || organisation?.name || 'Administrator',
    email:
      official?.email ||
      (organisation ? `admin@${organisation.slug}.demo` : 'admin@aflofi.com'),
    avatar: '',
  };

  const teams = [
    {
      name: organisation?.name || 'AFLOFI',
      logo: '/aflofi-logo.png',
      plan: organisation?.category || 'Cooperative',
    },
  ];

  return (
    <Sidebar
      collapsible="icon"
      mobileItems={[navOperations[0], navOperations[2], navOperations[3]]}
      {...props}
    >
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
              <span className="text-sidebar-primary-foreground/70 text-[10px] font-bold tracking-wider uppercase">
                Active Session
              </span>
              <div className="flex flex-col">
                <span className="font-mono text-sm leading-none font-bold tabular-nums">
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
        <NavMain items={navOperations} label="Operations" />
        <NavMain items={navLedger} label="Credit & Ledger" />
        <NavMain items={navGovernance} label="Governance" />
        <NavFunds />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
