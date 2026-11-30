'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { useFunds } from '@/hooks/use-funds';
import { useAccounts } from '@/hooks/use-accounts';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Account } from '@/lib/schemas/index.schema';
import { Badge } from '@/components/ui/badge';
import { Wallet, Users, Coins } from '@phosphor-icons/react';
import { PageHeader } from '@/components/shared/page-header';

export default function FundDetailsPage() {
  const params = useParams();
  const fundId = params.id as string;

  const { useFundById } = useFunds();
  const { data: fund, isLoading: isFundLoading } = useFundById(fundId);

  const { useAccountsByFund } = useAccounts();
  const { data: accountsResponse, isLoading: isAccountsLoading } =
    useAccountsByFund(fundId);

  const accounts = accountsResponse?.data || [];

  const totalAccountBalance = accounts.reduce(
    (sum, account) => sum + (Number(account.balance) || 0),
    0,
  );

  interface EnrichedAccount extends Omit<Account, 'balance'> {
    memberName: string;
    accountNumber: string;
    memberPhone: string;
    memberAlias: string;
    balance: number | string;
  }

  const columns: ColumnDef<EnrichedAccount>[] = [
    {
      accessorKey: 'memberName',
      header: 'Member',
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.getValue('memberName')}</span>
          <span className="text-muted-foreground text-xs">
            {row.original.memberAlias}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'accountNumber',
      header: 'Account Number',
      cell: ({ row }) => (
        <span className="font-mono text-sm font-bold">
          {row.getValue('accountNumber')}
        </span>
      ),
    },
    {
      accessorKey: 'balance',
      header: 'Balance',
      cell: ({ row }) => {
        const amount = Number(row.getValue('balance'));
        const formatted = new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'XAF',
        }).format(amount);
        return <div className="font-medium text-green-600">{formatted}</div>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: () => (
        <Badge
          variant="outline"
          className="border-none bg-green-50 text-green-700"
        >
          Active
        </Badge>
      ),
    },
  ];

  if (isFundLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:justify-between">
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-[300px]" />
      </div>
    );
  }

  if (!fund) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-muted-foreground">Fund not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title={fund.name}
        subtitle={fund.description || 'No description for this fund.'}
      />

      {/* Stats Cards */}
      {/* Stats Cards */}
      <div className="flex flex-wrap items-start justify-start gap-2">
        <Card className="w-[180px] border-none bg-gray-50/50 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Fund Target
            </CardTitle>
            <Wallet className="text-muted-foreground/50 h-3 w-3" />
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="text-lg font-bold">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'XAF',
              }).format(Number(fund.amount))}
            </div>
          </CardContent>
        </Card>

        <Card className="w-[180px] border-none bg-gray-50/50 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Total Collected
            </CardTitle>
            <Coins className="text-muted-foreground/50 h-3 w-3" />
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="text-lg font-bold text-green-600">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'XAF',
              }).format(totalAccountBalance)}
            </div>
          </CardContent>
        </Card>

        <Card className="w-[180px] border-none bg-gray-50/50 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
            <CardTitle className="text-muted-foreground text-xs font-medium">
              Total Accounts
            </CardTitle>
            <Users className="text-muted-foreground/50 h-3 w-3" />
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="text-lg font-bold">{accounts.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Accounts Table */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold tracking-tight">
          Member Accounts
        </h2>
        <Card className="rounded-sm border-none bg-gray-50/50 p-1 shadow-none">
          <DataTable
            columns={columns}
            data={accounts as unknown as EnrichedAccount[]}
            isLoading={isAccountsLoading}
            searchKey="memberName"
            showPagination={true}
          />
        </Card>
      </div>
    </div>
  );
}
