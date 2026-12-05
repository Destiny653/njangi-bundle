'use client';

import React, { Suspense } from 'react';
import {
  CreditCard,
  Wallet,
  House,
  PiggyBank,
  ArrowsClockwise,
  HandCoins,
  Bell,
  UserCircle,
} from '@phosphor-icons/react';
import { useParams, useSearchParams } from 'next/navigation';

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
import { useMe, useUserOrganisations } from '@/hooks/use-user-dashboard';

function PortalSidebarMenu({ orgId }: { orgId: string }) {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const navMain = [
    {
      title: 'Overview',
      url: `/portal/${orgId}/dashboard?tab=overview`,
      icon: House,
      isActive: activeTab === 'overview',
    },
    {
      title: 'Accounts',
      url: `/portal/${orgId}/dashboard?tab=accounts`,
      icon: Wallet,
      isActive: activeTab === 'accounts',
    },
    {
      title: 'Savings',
      url: `/portal/${orgId}/dashboard?tab=savings`,
      icon: PiggyBank,
      isActive: activeTab === 'savings',
    },
    {
      title: 'Njangi',
      url: `/portal/${orgId}/dashboard?tab=njangi`,
      icon: ArrowsClockwise,
      isActive: activeTab === 'njangi',
    },
    {
      title: 'Loans',
      url: `/portal/${orgId}/dashboard?tab=loans`,
      icon: HandCoins,
      isActive: activeTab === 'loans',
    },
    {
      title: 'Transactions',
      url: `/portal/${orgId}/dashboard?tab=transactions`,
      icon: CreditCard,
      isActive: activeTab === 'transactions',
    },
    {
      title: 'Notifications',
      url: `/portal/${orgId}/dashboard?tab=notifications`,
      icon: Bell,
      isActive: activeTab === 'notifications',
    },
    {
      title: 'Profile',
      url: `/portal/${orgId}/dashboard?tab=profile`,
      icon: UserCircle,
      isActive: activeTab === 'profile',
    },
  ];

  return <NavMain items={navMain} label="Member Portal" />;
}

export function PortalSidebar({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const params = useParams();
  const orgId = String(params?.orgId || '');
  const { data: user } = useMe();
  const { data: orgs = [] } = useUserOrganisations();
  const activeOrg = orgs.find((o) => o.id === orgId);

  const teams = [
    {
      name: activeOrg?.name || 'Member Portal',
      logo: '/aflofi-logo.png',
      plan: activeOrg?.role ? `${activeOrg.role}` : 'Member',
    },
  ];

  const userData = {
    name: user?.name || 'Member',
    email: user?.email || '',
    avatar: '',
  };

  return (
    <Sidebar
      collapsible="icon"
      mobileItems={[
        {
          title: 'Overview',
          url: `/portal/${orgId}/dashboard?tab=overview`,
          icon: House,
          isActive: false,
        },
        {
          title: 'Accounts',
          url: `/portal/${orgId}/dashboard?tab=accounts`,
          icon: Wallet,
          isActive: false,
        },
        {
          title: 'Savings',
          url: `/portal/${orgId}/dashboard?tab=savings`,
          icon: PiggyBank,
          isActive: false,
        },
      ]}
      {...props}
    >
      <SidebarHeader className="bg-sidebar border-sidebar-border sticky top-0 z-50 border-b">
        <TeamSwitcher teams={teams} />
      </SidebarHeader>
      <SidebarContent>
        <Suspense fallback={null}>
          <PortalSidebarMenu orgId={orgId} />
        </Suspense>
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
