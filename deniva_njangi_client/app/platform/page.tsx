'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { format } from 'date-fns';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function PlatformOverviewPage() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['platform-overview'],
    queryFn: platformService.getOverview,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  const totals = overview?.totals;
  const kpis = [
    {
      label: 'Total Organizations',
      value: totals?.organisations ?? 0,
      meta: `${totals?.suspendedOrgs ?? 0} suspended · ${totals?.restrictedOrgs ?? 0} restricted`,
    },
    {
      label: 'Platform Users & Members',
      value: `${totals?.users ?? 0} / ${totals?.members ?? 0}`,
      meta: `${totals?.platformAdmins ?? 0} platform admins`,
    },
    {
      label: 'Monthly Recurring Revenue',
      value: formatCurrency(totals?.mrr ?? 0),
      meta: `${totals?.activeSubscriptions ?? 0} active subscriptions`,
    },
    {
      label: 'Global Ledger Volume',
      value: `${totals?.transactions ?? 0} txns`,
      meta: `${totals?.loans ?? 0} loans · ${totals?.openSupportTickets ?? 0} open tickets`,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Overview"
        subtitle="Monitor registered cooperatives, subscription health, and system-wide activity."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild className="whitespace-nowrap shrink-0">
              <Link href="/platform/subscriptions">Manage Plans</Link>
            </Button>
            <Button asChild className="whitespace-nowrap shrink-0">
              <Link href="/platform/organizations">View Organizations</Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border shadow-none">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-medium">
                {kpi.label}
              </CardDescription>
              <CardTitle className="font-mono text-2xl font-bold tabular-nums">
                {kpi.value}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-xs">{kpi.meta}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Organizations</CardTitle>
              <CardDescription>
                Latest cooperatives onboarded to AFLOFI
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/platform/organizations">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview?.recentOrganisations?.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="font-medium">{org.name}</div>
                      <div className="text-muted-foreground font-mono text-xs">
                        {org.slug}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium capitalize">
                      {org.accessStatus}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                      {format(new Date(org.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                ))}
                {!overview?.recentOrganisations?.length && (
                  <TableRow>
                    <TableCell colSpan={3} className="h-24 text-center text-sm">
                      No organizations found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Recent Platform Audit Log</CardTitle>
              <CardDescription>
                Administrative governance and tenant controls
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/platform/monitoring">Monitoring</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview?.recentActivity?.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-4 border-b pb-3 last:border-b-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium capitalize">
                    {act.action.replaceAll('.', ' ')}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {act.actorName || 'System'} · {act.targetType}
                  </p>
                </div>
                <span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">
                  {format(new Date(act.createdAt), 'MMM d, HH:mm')}
                </span>
              </div>
            ))}
            {!overview?.recentActivity?.length && (
              <p className="text-muted-foreground py-8 text-center text-sm">
                No recent platform audit records.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
