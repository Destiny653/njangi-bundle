'use client';

import { CreditCard, Wallet, House } from '@phosphor-icons/react';

import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { TeamSwitcher } from '@/components/team-switcher';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar';
import { useMe } from '@/hooks/use-user-dashboard';
import { useParams } from 'next/navigation';

export function PortalSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { orgId } = useParams();
  const { data: user } = useMe();

  const navMain = [
    {
      title: 'Overview',
      url: `/portal/${orgId}/dashboard?tab=overview`,
      icon: House,
    },
    {
      title: 'Transactions',
      url: `/portal/${orgId}/dashboard?tab=transactions`,
      icon: CreditCard,
    },
    {
      title: 'Accounts',
      url: `/portal/${orgId}/dashboard?tab=accounts`,
      icon: Wallet,
    },
  ];

  const teams = [
    {
      name: 'Portal',
      logo: '/aflofi-logo.png',
      plan: 'Member',
    },
  ];

  const userData = {
    name: user?.name || 'User',
    email: user?.email || 'user@example.com',
    avatar: '',
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="bg-sidebar border-sidebar-border sticky top-0 z-50 border-b">
        <TeamSwitcher teams={teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} label="Member Menu" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
