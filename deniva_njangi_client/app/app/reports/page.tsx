'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { useReports } from '@/hooks/use-reports';
import { enterpriseService } from '@/services/enterprise.service';
import { formatCurrency } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  DownloadSimple,
} from '@phosphor-icons/react';

function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const { useReportDashboard, useGenerateReport } = useReports();
  const { data: metrics, isLoading } = useReportDashboard();
  const generateReport = useGenerateReport();

  const { data: incomeStatement } = useQuery({
    queryKey: ['report-income-statement'],
    queryFn: () => enterpriseService.getIncomeStatement(),
  });
  const { data: balanceSheet } = useQuery({
    queryKey: ['report-balance-sheet'],
    queryFn: () => enterpriseService.getBalanceSheet(),
  });
  const { data: cashFlow } = useQuery({
    queryKey: ['report-cash-flow'],
    queryFn: () => enterpriseService.getCashFlow(),
  });
  const { data: loanAging } = useQuery({
    queryKey: ['report-loan-aging'],
    queryFn: () => enterpriseService.getLoanAgingReport(),
  });
  const { data: savingsReport } = useQuery({
    queryKey: ['report-savings'],
    queryFn: () => enterpriseService.getSavingsReport(),
  });
  const { data: njangiReport = [] } = useQuery({
    queryKey: ['report-njangi'],
    queryFn: () => enterpriseService.getNjangiReport(),
  });

  const handleExport = async (type: 'trial-balance' | 'savings') => {
    try {
      const csv = await enterpriseService.exportReportCsv(type);
      downloadCsv(`aflofi-${type}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
      toast.success('Report exported');
    } catch {
      toast.error('Failed to export CSV');
    }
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
      label: 'Total Loan Volume',
      value: metrics?.loans?.totalVolume || 0,
      icon: HandCoins,
      color: 'bg-green-500',
    },
    {
      label: 'Contributions',
      value: metrics?.contributions || 0,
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

  const incomeRows =
    (incomeStatement?.incomeAccounts as Array<Record<string, unknown>>) || [];
  const expenseRows =
    (incomeStatement?.expenseAccounts as Array<Record<string, unknown>>) || [];

  const assetRows = (balanceSheet?.assets as Array<Record<string, unknown>>) || [];
  const liabilityRows =
    (balanceSheet?.liabilities as Array<Record<string, unknown>>) || [];
  const equityRows = (balanceSheet?.equity as Array<Record<string, unknown>>) || [];

  const savingsAccounts =
    (savingsReport?.accounts as Array<Record<string, unknown>>) || [];

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Financial Reports"
        subtitle="Real-time accounting statements, portfolio aging, savings & Njangi summaries, and CSV exports."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => handleExport('trial-balance')}
            >
              <DownloadSimple className="mr-2 h-4 w-4" />
              Trial Balance CSV
            </Button>
            <Button variant="outline" onClick={() => handleExport('savings')}>
              <DownloadSimple className="mr-2 h-4 w-4" />
              Savings CSV
            </Button>
            <Button
              onClick={() => generateReport.mutate({ type: 'transaction' })}
              disabled={generateReport.isPending}
            >
              <Plus className="mr-2 h-4 w-4" />
              {generateReport.isPending ? 'Generating...' : 'Generate Snapshot'}
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="flex flex-wrap">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="income">Income Statement</TabsTrigger>
          <TabsTrigger value="balance">Balance Sheet</TabsTrigger>
          <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
          <TabsTrigger value="aging">Loan Aging</TabsTrigger>
          <TabsTrigger value="savings">Savings</TabsTrigger>
          <TabsTrigger value="njangi">Njangi</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <Card
                key={kpi.label}
                className="overflow-hidden border-none shadow-sm"
              >
                <div className={`h-1 w-full ${kpi.color}`} />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {kpi.label}
                  </CardTitle>
                  <kpi.icon className="text-muted-foreground h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold tabular-nums">
                    {kpi.label === 'Total Members'
                      ? kpi.value
                      : formatCurrency(kpi.value)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
                  <span className="font-semibold tabular-nums">
                    {metrics?.loans?.totalCount || 0}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(metrics?.loans?.totalOutstanding || 0)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 pt-2">
                  <div className="flex flex-col rounded-lg bg-amber-50 p-2 text-center text-amber-800">
                    <span className="text-[10px] uppercase">Pending</span>
                    <span className="text-lg font-bold tabular-nums">
                      {metrics?.loans?.statusCounts?.pending || 0}
                    </span>
                  </div>
                  <div className="flex flex-col rounded-lg bg-blue-50 p-2 text-center text-blue-700">
                    <span className="text-[10px] uppercase">Active</span>
                    <span className="text-lg font-bold tabular-nums">
                      {metrics?.loans?.statusCounts?.active || 0}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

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
                        <TableCell className="text-right font-medium tabular-nums">
                          {formatCurrency(fund.balance)}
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
                      <TableCell className="capitalize">
                        {activity.type.replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {formatCurrency(activity.amount)}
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
        </TabsContent>

        <TabsContent value="income">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Income & Expense Statement</CardTitle>
              <CardDescription>
                Net Surplus:{' '}
                <strong className="text-zinc-900 tabular-nums">
                  {formatCurrency(Number(incomeStatement?.netSurplus || 0))}
                </strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <h4 className="mb-2 text-sm font-semibold text-emerald-700">
                  Income Accounts ({formatCurrency(Number(incomeStatement?.totalIncome || 0))})
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Account</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {incomeRows.map((a) => (
                      <TableRow key={String(a.accountId)}>
                        <TableCell>
                          <span className="font-mono text-xs text-zinc-500">
                            {String(a.code)}
                          </span>{' '}
                          {String(a.name)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(Number(a.netBalance || 0))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-rose-700">
                  Expense Accounts ({formatCurrency(Number(incomeStatement?.totalExpenses || 0))})
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Account</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenseRows.map((a) => (
                      <TableRow key={String(a.accountId)}>
                        <TableCell>
                          <span className="font-mono text-xs text-zinc-500">
                            {String(a.code)}
                          </span>{' '}
                          {String(a.name)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(Number(a.netBalance || 0))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="balance">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Balance Sheet</CardTitle>
                  <CardDescription>
                    Assets = Liabilities + Equity verification
                  </CardDescription>
                </div>
                <Badge variant={balanceSheet?.balances ? 'success' : 'warning'}>
                  {balanceSheet?.balances ? 'Balanced' : 'Review Required'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-zinc-500">Total Assets</p>
                  <p className="text-lg font-bold tabular-nums">
                    {formatCurrency(Number(balanceSheet?.totalAssets || 0))}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-zinc-500">Total Liabilities</p>
                  <p className="text-lg font-bold tabular-nums">
                    {formatCurrency(Number(balanceSheet?.totalLiabilities || 0))}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-zinc-500">Total Equity + Surplus</p>
                  <p className="text-lg font-bold tabular-nums">
                    {formatCurrency(Number(balanceSheet?.totalEquity || 0))}
                  </p>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Category</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead className="text-right">Net Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...assetRows, ...liabilityRows, ...equityRows].map((a) => (
                    <TableRow key={String(a.accountId)}>
                      <TableCell className="capitalize">{String(a.category)}</TableCell>
                      <TableCell>
                        <span className="font-mono text-xs text-zinc-500">
                          {String(a.code)}
                        </span>{' '}
                        {String(a.name)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(a.netBalance || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cashflow">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cash Flow Summary</CardTitle>
              <CardDescription>
                Completed cash inflows vs. outflows across all payment channels.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableBody>
                  {[
                    ['Deposits & Contributions (Inflow)', cashFlow?.depositsAndContributions],
                    ['Loan Repayments (Inflow)', cashFlow?.loanRepayments],
                    ['Fees & Penalties (Inflow)', cashFlow?.feesAndPenalties],
                    ['Total Cash Inflows', cashFlow?.totalInflows],
                    ['Withdrawals & Njangi Payouts (Outflow)', cashFlow?.withdrawalsAndPayouts],
                    ['Loan Disbursements (Outflow)', cashFlow?.loanDisbursements],
                    ['Total Cash Outflows', cashFlow?.totalOutflows],
                    ['Net Cash Flow', cashFlow?.netCashFlow],
                  ].map(([label, val]) => (
                    <TableRow key={String(label)}>
                      <TableCell className="font-medium">{String(label)}</TableCell>
                      <TableCell className="text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(String(val || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="aging">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Loan Portfolio Aging & PAR</CardTitle>
              <CardDescription>
                Recovery Rate: {String(loanAging?.recoveryRatePercent ?? 100)}% · PAR &gt; 30 Days:{' '}
                {String(loanAging?.par30Percent ?? 0)}%
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Delinquency Bucket</TableHead>
                    <TableHead className="text-right">Outstanding Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(
                    (loanAging?.agingBuckets as Record<string, string>) || {},
                  ).map(([bucket, val]) => (
                    <TableRow key={bucket}>
                      <TableCell className="font-medium uppercase">{bucket}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(val || '0')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="savings">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Savings Portfolio Report</CardTitle>
              <CardDescription>
                Total Balance:{' '}
                <strong className="text-zinc-900">
                  {formatCurrency(String(savingsReport?.totalSavingsBalance || 0))}
                </strong>{' '}
                · Accrued Interest:{' '}
                {formatCurrency(String(savingsReport?.totalInterestEarned || 0))}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account #</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Fund</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {savingsAccounts.map((a) => (
                    <TableRow key={String(a.id)}>
                      <TableCell className="font-mono text-xs">
                        {String(a.accountNumber)}
                      </TableCell>
                      <TableCell>{String(a.memberName)}</TableCell>
                      <TableCell>{String(a.fundName)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(String(a.balance || 0))}
                      </TableCell>
                      <TableCell className="capitalize">{String(a.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="njangi">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Njangi Cycles Report</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cycle</TableHead>
                    <TableHead>Frequency</TableHead>
                    <TableHead className="text-right">Contribution</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {njangiReport.map((c) => (
                    <TableRow key={String(c.id)}>
                      <TableCell className="font-medium">{String(c.name)}</TableCell>
                      <TableCell className="capitalize">{String(c.frequency)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(String(c.contributionAmount || 0))}
                      </TableCell>
                      <TableCell className="capitalize">{String(c.status)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
