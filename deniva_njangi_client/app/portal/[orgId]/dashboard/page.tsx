'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Suspense, use, useState, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Wallet,
  HandCoins,
  TrendUp,
  ChartLineUp,
} from '@phosphor-icons/react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  useMe,
  useUserTransactions,
  useUserAccounts,
} from '@/hooks/use-user-dashboard';
import { useQuery } from '@tanstack/react-query';
import { enterpriseService } from '@/services/enterprise.service';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Transaction, Account } from '@/lib/schemas/index.schema';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { MemberRecordTransactionSheet } from '@/components/portal/member-record-transaction-sheet';
import { PageHeader } from '@/components/shared/page-header';
import { Plus } from 'lucide-react';
import { useReports } from '@/hooks/use-reports';
import { formatCurrency } from '@/lib/utils';
import {
  MemberNjangiTab,
  MemberSavingsTab,
} from '@/components/portal/member-savings-njangi-tabs';
import {
  MemberLoansTab,
  MemberNotificationsTab,
  MemberProfileTab,
} from '@/components/portal/member-loans-profile-tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function MemberDashboardContent({ orgId }: { orgId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const [isRecordSheetOpen, setIsRecordSheetOpen] = useState(false);

  const { data: memberInfo, isLoading: isLoadingUser } = useMe();
  const { useUserReportDashboard } = useReports();
  const { data: userMetrics, isLoading: isLoadingMetrics } =
    useUserReportDashboard(orgId);

  const { data: transactionsData, isLoading: isLoadingTransactions } =
    useUserTransactions({
      organisationId: orgId,
      limit: 100,
    });

  const { data: accounts = [], isLoading: isLoadingAccounts } = useUserAccounts(
    {
      organisationId: orgId,
    },
  );

  const { data: documents = [] } = useQuery({
    queryKey: ['member-documents', orgId],
    queryFn: () => enterpriseService.listDocuments(orgId),
    enabled: activeTab === 'accounts' || activeTab === 'transactions',
  });

  const transactions = transactionsData?.data || [];
  const memberId = accounts.length > 0 ? accounts[0].memberId || '' : '';

  const transactionColumns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">
              {format(new Date(row.original.createdAt), 'MMM d, yyyy')}
            </span>
            <span className="text-muted-foreground text-xs">
              {format(new Date(row.original.createdAt), 'p')}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => (
          <span className="text-primary font-bold tabular-nums">
            {formatCurrency(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {(row.original.type || '').replaceAll('_', ' ')}
          </Badge>
        ),
      },
      {
        accessorKey: 'channel',
        header: 'Channel',
        cell: ({ row }) => (
          <span className="capitalize">
            {row.original.channel?.replaceAll('_', ' ')}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.original.status;
          return (
            <Badge
              variant={
                status === 'completed'
                  ? 'success'
                  : status === 'failed'
                    ? 'destructive'
                    : 'warning'
              }
              className="capitalize"
            >
              {status}
            </Badge>
          );
        },
      },
    ],
    [],
  );

  const accountColumns = useMemo<ColumnDef<Account>[]>(
    () => [
      {
        accessorKey: 'fundName',
        header: 'Fund Name',
        cell: ({ row }) => (
          <span className="font-medium">{row.original.fundName}</span>
        ),
      },
      {
        accessorKey: 'accountNumber',
        header: 'Account Number',
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {row.original.accountNumber}
          </span>
        ),
      },
      {
        accessorKey: 'balance',
        header: 'Current Balance',
        cell: ({ row }) => (
          <span className="text-xl font-normal text-green-800 tabular-nums">
            {formatCurrency(row.original.balance)}
          </span>
        ),
      },
    ],
    [],
  );

  const kpis = [
    {
      label: 'Portfolio Liquidity',
      value: userMetrics?.liquidity || 0,
      icon: Wallet,
      color: 'bg-blue-500',
    },
    {
      label: 'Total Contributions',
      value: userMetrics?.contributions || 0,
      icon: TrendUp,
      color: 'bg-green-500',
    },
    {
      label: 'Loan Outstanding',
      value: userMetrics?.loans?.totalOutstanding || 0,
      icon: HandCoins,
      color: 'bg-orange-500',
    },
    {
      label: 'Assigned Loans',
      value: userMetrics?.loans?.totalCount || 0,
      icon: ChartLineUp,
      color: 'bg-purple-500',
    },
  ];

  if (isLoadingUser || isLoadingAccounts || isLoadingMetrics) {
    return (
      <div className="container mx-auto space-y-6 p-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="container space-y-6 py-4">
      <PageHeader
        title="Member Dashboard"
        subtitle={`Welcome back, ${memberInfo?.name || 'Member'}. Manage your savings, Njangi contributions, loans, and receipts.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => router.push('/portal')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Switch Organization
            </Button>
            <Button onClick={() => setIsRecordSheetOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Record Transaction
            </Button>
          </div>
        }
      />

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {(userMetrics?.pendingObligationsCount || 0) > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>
                You have{' '}
                <strong>{userMetrics?.pendingObligationsCount}</strong> pending
                Njangi contribution obligation(s).
              </span>
              <Button size="sm" variant="outline" className="bg-white" asChild>
                <Link href={`/portal/${orgId}/dashboard?tab=njangi`}>
                  View Obligations
                </Link>
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {kpis.map((kpi) => (
              <Card
                key={kpi.label}
                className="overflow-hidden border-none shadow-sm"
              >
                <div className={`h-1 w-full ${kpi.color}`} />
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <span className="text-muted-foreground text-sm font-medium">
                    {kpi.label}
                  </span>
                  <kpi.icon className="text-muted-foreground h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold tabular-nums">
                    {kpi.label === 'Assigned Loans'
                      ? kpi.value
                      : formatCurrency(kpi.value)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Loan Summary</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/portal/${orgId}/dashboard?tab=loans`}>
                    Manage Loans
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">
                    Total Loans Volume
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(userMetrics?.loans?.totalVolume || 0)}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">
                    Outstanding Balance
                  </span>
                  <span className="font-semibold text-red-600 tabular-nums">
                    {formatCurrency(userMetrics?.loans?.totalOutstanding || 0)}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Active Loans</span>
                  <span className="font-semibold tabular-nums">
                    {userMetrics?.loans?.statusCounts?.active || 0}
                  </span>
                </div>
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Overall Repayment Progress
                    </span>
                    <span className="text-sm font-medium tabular-nums">
                      {userMetrics?.loans?.totalVolume &&
                      userMetrics?.loans?.totalVolume > 0
                        ? Math.round(
                            ((userMetrics.loans.totalVolume -
                              userMetrics.loans.totalOutstanding) /
                              userMetrics.loans.totalVolume) *
                              100,
                          )
                        : 0}
                      %
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-100">
                    <div
                      className="h-2 rounded-full bg-blue-500"
                      style={{
                        width: `${
                          userMetrics?.loans?.totalVolume &&
                          userMetrics?.loans?.totalVolume > 0
                            ? Math.min(
                                100,
                                Math.max(
                                  0,
                                  ((userMetrics.loans.totalVolume -
                                    userMetrics.loans.totalOutstanding) /
                                    userMetrics.loans.totalVolume) *
                                    100,
                                ),
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Fund Breakdown</CardTitle>
                  <CardDescription>
                    Your balances across cooperative funds
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href={`/portal/${orgId}/dashboard?tab=savings`}>
                    Open Savings
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {userMetrics?.fundStats?.map((fund) => (
                    <div
                      key={fund.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <div className="bg-primary h-2 w-2 rounded-full" />
                        <span className="text-sm font-medium">{fund.name}</span>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatCurrency(fund.balance)}
                      </span>
                    </div>
                  ))}
                  {(!userMetrics?.fundStats ||
                    userMetrics.fundStats.length === 0) && (
                    <p className="text-muted-foreground py-4 text-center text-sm">
                      No fund data available
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="lg:col-span-2">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Activity</CardTitle>
                  <CardDescription>Your latest financial actions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {userMetrics?.recentActivity?.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start justify-between"
                      >
                        <div className="flex gap-4">
                          <div
                            className={`mt-1 rounded-full p-2 ${
                              activity.type === 'contribution'
                                ? 'bg-green-100 text-green-600'
                                : activity.type === 'loan'
                                  ? 'bg-blue-100 text-blue-600'
                                  : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {activity.type === 'contribution' ? (
                              <TrendUp className="h-4 w-4" />
                            ) : (
                              <HandCoins className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold capitalize">
                              {activity.type.replaceAll('_', ' ')}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {activity.description ||
                                `Transaction of ${formatCurrency(activity.amount)}`}
                            </p>
                            <p className="text-muted-foreground mt-1 text-[10px]">
                              {format(
                                new Date(activity.date),
                                'MMM dd, yyyy p',
                              )}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={
                            activity.status === 'completed'
                              ? 'success'
                              : 'warning'
                          }
                          className="text-[10px] capitalize"
                        >
                          {activity.status}
                        </Badge>
                      </div>
                    ))}
                    {(!userMetrics?.recentActivity ||
                      userMetrics.recentActivity.length === 0) && (
                      <p className="text-muted-foreground py-8 text-center text-sm">
                        No recent activity detected
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'accounts' && (
        <div className="space-y-6">
          <Card className="border-none shadow-none">
            <CardHeader>
              <CardTitle>Your Accounts</CardTitle>
              <CardDescription>
                View your balances across cooperative funds.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DataTable
                columns={accountColumns}
                data={accounts}
                isLoading={isLoadingAccounts}
                searchKey="fundName"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Issued Receipts & Documents</CardTitle>
              <CardDescription>
                Official transaction receipts and loan schedules.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document #</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-right">Issued</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((doc) => (
                    <TableRow key={String(doc.id)}>
                      <TableCell className="font-mono text-xs">
                        {String(doc.documentNumber || doc.id)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {String(doc.title)}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(doc.documentType || '').replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {doc.amount ? formatCurrency(String(doc.amount)) : '—'}
                      </TableCell>
                      <TableCell className="text-right text-xs text-zinc-500">
                        {doc.createdAt
                          ? format(new Date(String(doc.createdAt)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                  {documents.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="py-6 text-center text-sm text-zinc-500"
                      >
                        No documents issued yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'savings' && (
        <MemberSavingsTab orgId={orgId} memberId={memberId} />
      )}

      {activeTab === 'njangi' && (
        <MemberNjangiTab orgId={orgId} memberId={memberId} />
      )}

      {activeTab === 'loans' && (
        <MemberLoansTab orgId={orgId} memberId={memberId} />
      )}

      {activeTab === 'transactions' && (
        <Card className="border-none shadow-none">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>
              A list of all your transactions in this organization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={transactionColumns}
              data={transactions}
              isLoading={isLoadingTransactions}
              searchKey="type"
            />
          </CardContent>
        </Card>
      )}

      {activeTab === 'notifications' && <MemberNotificationsTab />}

      {activeTab === 'profile' && <MemberProfileTab />}

      {memberId && (
        <MemberRecordTransactionSheet
          open={isRecordSheetOpen}
          onOpenChange={setIsRecordSheetOpen}
          memberId={memberId}
          organisationId={orgId}
        />
      )}
    </div>
  );
}

export default function MemberDashboardPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = use(params);
  return (
    <Suspense fallback={<div className="p-6 text-sm text-zinc-500">Loading...</div>}>
      <MemberDashboardContent orgId={orgId} />
    </Suspense>
  );
}
