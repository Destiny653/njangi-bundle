'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { use, useState, useMemo } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Transaction, Account } from '@/lib/schemas/index.schema';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { MemberRecordTransactionSheet } from '@/components/portal/member-record-transaction-sheet';
import { PageHeader } from '@/components/shared/page-header';
import { Plus } from 'lucide-react';
import { useReports } from '@/hooks/use-reports';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { formatCurrency } from '@/lib/utils';

export default function MemberDashboardPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');

  const activeTab = tabParam || 'overview';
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

  const transactions = transactionsData?.data || [];

  // Get memberId from accounts if available
  const memberId = accounts.length > 0 ? accounts[0].memberId : '';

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
          <span className="text-primary font-bold">
            {formatCurrency(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {row.original.type}
          </Badge>
        ),
      },
      {
        accessorKey: 'channel',
        header: 'Channel',
        cell: ({ row }) => (
          <span className="capitalize">
            {row.original.channel?.replace('_', ' ')}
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
          <span className="text-xl font-normal text-green-800">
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
    <div className="container space-y-6 p-6">
      <PageHeader
        title="Member Dashboard"
        subtitle={`Welcome back, ${memberInfo?.name || 'Member'}. View your financial summary and activity.`}
        actions={
          <div className="flex gap-2">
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

      {/* Overview Section */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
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
                  <div className="text-2xl font-bold">
                    {kpi.label === 'Assigned Loans'
                      ? kpi.value
                      : formatCurrency(kpi.value)}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Loan Summary */}
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Loan Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">
                    Total Loans Volume
                  </span>
                  <span className="font-semibold">
                    {formatCurrency(userMetrics?.loans?.totalVolume || 0)}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">
                    Outstanding Balance
                  </span>
                  <span className="font-semibold text-red-600">
                    {formatCurrency(userMetrics?.loans?.totalOutstanding || 0)}
                  </span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Active Loans</span>
                  <span className="font-semibold">
                    {userMetrics?.loans?.statusCounts?.active || 0}
                  </span>
                </div>
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Overall Repayment Progress
                    </span>
                    <span className="text-sm font-medium">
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
                            ? ((userMetrics.loans.totalVolume -
                                userMetrics.loans.totalOutstanding) /
                                userMetrics.loans.totalVolume) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Fund Breakdown */}
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Fund Breakdown</CardTitle>
                <CardDescription>
                  Your balances across different funds
                </CardDescription>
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
                      <span className="text-sm font-semibold">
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

            {/* Recent Activity */}
            <div className="lg:col-span-2">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Activity</CardTitle>
                  <CardDescription>
                    Your latest financial actions
                  </CardDescription>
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
                              {activity.type}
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

      {/* Transactions Section */}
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

      {/* Accounts Section */}
      {activeTab === 'accounts' && (
        <Card className="border-none shadow-none">
          <CardHeader>
            <CardTitle>Your Accounts</CardTitle>
            <CardDescription>
              View your balance across clinical funds.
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
      )}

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
