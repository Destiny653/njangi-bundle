'use client';

import React, { useState } from 'react';
import { useTransactions } from '@/hooks/use-transactions';
import { TransactionQueryValues } from '@/lib/schemas/index.schema';
import { TransactionsView } from '@/components/dashboard/transactions-view';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PageHeader } from '@/components/shared/page-header';

export default function TransactionsPage() {
  const [filters, setFilters] = useState<{
    page: string;
    limit: string;
    status: TransactionQueryValues['status'];
    channel: TransactionQueryValues['channel'];
  }>({
    page: '1',
    limit: '20',
    status: undefined,
    channel: undefined,
  });

  const { useAllTransactions } = useTransactions();
  const { data: transactionsResponse, isLoading } = useAllTransactions({
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
    channel: filters.channel,
  });

  const transactions = transactionsResponse?.data || [];

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="Transactions"
        subtitle="Review and record all financial activities."
      />

      <TransactionsView
        transactions={transactions}
        isLoading={isLoading}
        customActions={
          <div className="flex items-center gap-4">
            <Select
              value={filters.status}
              onValueChange={(val) =>
                setFilters((prev) => ({
                  ...prev,
                  status:
                    val === 'all'
                      ? undefined
                      : (val as TransactionQueryValues['status']),
                }))
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={filters.channel}
              onValueChange={(val) =>
                setFilters((prev) => ({
                  ...prev,
                  channel:
                    val === 'all'
                      ? undefined
                      : (val as TransactionQueryValues['channel']),
                }))
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Channel" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Channels</SelectItem>
                <SelectItem value="physical_cash">Physical Cash</SelectItem>
                <SelectItem value="mobile_money">Mobile Money</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
    </div>
  );
}
