'use client';

import React from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { useOrg } from '@/contexts/org-context';
import { useReports } from '@/hooks/use-reports';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function OrganizationOverviewPage() {
  const { organisation, isLoading: loadingOrg } = useOrg();
  const { useReportDashboard } = useReports();
  const { data: metrics, isLoading: loadingMetrics } = useReportDashboard();

  if (loadingOrg || loadingMetrics) {
    return (
      <div className="space-y-6 py-4">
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

  const currency = organisation?.settings?.currency || 'XAF';
  const cashFlowTrend = metrics?.cashFlowTrend || [];

  const kpis = [
    {
      label: 'Cash Liquidity',
      value: formatCurrency(metrics?.liquidity ?? 0, currency),
      meta: `${metrics?.members?.active ?? metrics?.members?.total ?? 0} active members`,
    },
    {
      label: 'Total Contributions',
      value: formatCurrency(metrics?.contributions ?? 0, currency),
      meta: `${metrics?.njangiCyclesCount ?? 0} Njangi cycles`,
    },
    {
      label: 'Loans Outstanding',
      value: formatCurrency(metrics?.loans?.totalOutstanding ?? 0, currency),
      meta: `${metrics?.loans?.statusCounts?.active ?? 0} active · ${metrics?.loans?.statusCounts?.defaulted ?? 0} overdue`,
    },
    {
      label: 'Pending Approvals',
      value: String(metrics?.pendingApprovalsCount ?? 0),
      meta: `${metrics?.loans?.statusCounts?.pending ?? 0} loan applications awaiting review`,
    },
  ];

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title={organisation?.name || 'Organization Overview'}
        subtitle="Real-time cooperative liquidity, Njangi cycles, loan portfolio, and double-entry accounting health."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild className="whitespace-nowrap shrink-0">
              <Link href="/app/calendar">Session Calendar</Link>
            </Button>
            <Button variant="outline" asChild className="whitespace-nowrap shrink-0">
              <Link href="/app/approvals">
                Approvals ({metrics?.pendingApprovalsCount ?? 0})
              </Link>
            </Button>
            <Button asChild className="whitespace-nowrap shrink-0">
              <Link href="/app/accounting">Accounting Ledger</Link>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="border shadow-none lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Monthly Cash Flow</CardTitle>
            <CardDescription>
              Completed inflows vs outflows across all funds
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {cashFlowTrend.length === 0 ? (
              <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
                No cash flow data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashFlowTrend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar
                    dataKey="inflows"
                    name="Inflows"
                    fill="#542177"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="outflows"
                    name="Outflows"
                    fill="#94a3b8"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Fund Balances</CardTitle>
              <CardDescription>Active pools & accounts</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/app/funds">All Funds</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {metrics?.fundStats?.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between border-b pb-2.5 last:border-b-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium">{f.name}</p>
                  <p className="text-muted-foreground text-xs capitalize">
                    {f.type?.replaceAll('_', ' ') || 'Fund'}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatCurrency(f.balance, currency)}
                </span>
              </div>
            ))}
            {!metrics?.fundStats?.length && (
              <p className="text-muted-foreground py-8 text-center text-sm">
                No funds configured yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border shadow-none">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Recent Financial Activity</CardTitle>
            <CardDescription>
              Latest ledger-backed contributions, deposits, loans, and payouts
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/app/transactions">View Transactions</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics?.recentActivity?.map((act) => (
                <TableRow key={act.id}>
                  <TableCell className="font-medium">
                    {typeof act.memberName === 'string'
                      ? act.memberName
                      : act.memberName?.name || 'Member'}
                  </TableCell>
                  <TableCell className="capitalize">
                    {act.type.replaceAll('_', ' ')}
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-xs truncate text-xs">
                    {act.description || '—'}
                  </TableCell>
                  <TableCell className="capitalize">{act.status}</TableCell>
                  <TableCell className="text-right font-mono font-semibold tabular-nums">
                    {formatCurrency(act.amount, currency)}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                    {format(new Date(act.date), 'MMM d, yyyy')}
                  </TableCell>
                </TableRow>
              ))}
              {!metrics?.recentActivity?.length && (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    No financial activity recorded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
