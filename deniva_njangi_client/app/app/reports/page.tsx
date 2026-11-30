'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { useReports } from '@/hooks/use-reports';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  HandCoins,
  Wallet,
  Users,
  ClockAfternoon,
  TrendUp,
  FileText,
  Plus,
} from '@phosphor-icons/react';
import { format } from 'date-fns';

export default function ReportsPage() {
  const { useReportDashboard, useGenerateReport } = useReports();
  const { data: metrics, isLoading } = useReportDashboard();
  const generateReport = useGenerateReport();

  const handleGenerateReport = () => {
    generateReport.mutate({ type: 'transaction' });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 py-6">
        <PageHeader
          title="Financial Reports"
          subtitle="Gain deep insights into your group's performance."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: 'Liquidity',
      value: metrics?.liquidity || 0,
      icon: Wallet,
      color: 'bg-blue-500',
    },
    {
      label: 'Total Loans',
      value: metrics?.loans?.totalVolume || 0,
      icon: HandCoins,
      color: 'bg-green-500',
    },
    {
      label: 'Outstanding Fines',
      value: metrics?.contributions || 0, // Placeholder mapping if needed
      icon: ClockAfternoon,
      color: 'bg-orange-500',
    },
    {
      label: 'Total Members',
      value: metrics?.members?.total || 0,
      icon: Users,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="space-y-6 py-6">
      <div className="flex items-center justify-between">
        <PageHeader
          title="Financial Reports"
          subtitle="Gain deep insights into your group's performance with analytical charts and spreadsheets."
        />
        <Button
          onClick={handleGenerateReport}
          disabled={generateReport.isPending}
        >
          <Plus className="mr-2 h-4 w-4" />
          Generate Report
        </Button>
      </div>

      {/* KPI Badges */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card
            key={kpi.label}
            className="overflow-hidden border-none shadow-sm"
          >
            <div className={`h-1 w-full ${kpi.color}`} />
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{kpi.label}</CardTitle>
              <kpi.icon className={`text-muted-foreground h-4 w-4`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {typeof kpi.value === 'number'
                  ? kpi.value.toLocaleString('en-US', {
                      style: 'currency',
                      currency: 'XAF',
                    })
                  : kpi.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Loan Summary */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendUp className="h-5 w-5 text-green-500" />
              Loan Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Total Count</span>
              <span className="font-semibold">
                {metrics?.loans?.totalCount || 0}
              </span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Outstanding</span>
              <span className="font-semibold">
                {(metrics?.loans?.totalOutstanding || 0).toLocaleString(
                  'en-US',
                  {
                    style: 'currency',
                    currency: 'XAF',
                  },
                )}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="flex flex-col rounded-lg bg-red-50 p-2 text-center text-red-700">
                <span className="text-[10px] uppercase">Pending</span>
                <span className="text-lg font-bold">
                  {metrics?.loans?.statusCounts?.pending || 0}
                </span>
              </div>
              <div className="flex flex-col rounded-lg bg-blue-50 p-2 text-center text-blue-700">
                <span className="text-[10px] uppercase">Active</span>
                <span className="text-lg font-bold">
                  {metrics?.loans?.statusCounts?.active || 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fund Stats */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-500" />
              Fund Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fund</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics?.fundStats?.map((fund) => (
                  <TableRow key={fund.id}>
                    <TableCell>{fund.name}</TableCell>
                    <TableCell className="text-right font-medium">
                      {fund.balance.toLocaleString('en-US', {
                        style: 'currency',
                        currency: 'XAF',
                      })}
                    </TableCell>
                  </TableRow>
                )) || (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center">
                      No fund data available.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics?.recentActivity?.map((activity) => (
                <TableRow key={activity.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={
                            typeof activity.memberAvatar === 'string'
                              ? activity.memberAvatar
                              : activity.memberAvatar?.url
                          }
                        />
                        <AvatarFallback>
                          {typeof activity.memberName === 'string'
                            ? activity.memberName.charAt(0)
                            : activity.memberName?.name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">
                        {typeof activity.memberName === 'string'
                          ? activity.memberName
                          : activity.memberName?.name || 'Unknown'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="capitalize">{activity.type}</span>
                  </TableCell>
                  <TableCell className="font-medium">
                    {activity.amount}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        activity.status === 'completed'
                          ? 'success'
                          : activity.status === 'pending'
                            ? 'warning'
                            : 'secondary'
                      }
                    >
                      {activity.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-right text-sm">
                    {format(new Date(activity.date), 'MMM dd, yyyy')}
                  </TableCell>
                </TableRow>
              )) || (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    No recent activity.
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
