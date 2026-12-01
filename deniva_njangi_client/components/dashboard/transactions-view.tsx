'use client';

import React, { useMemo } from 'react';
import { format } from 'date-fns';
import { ColumnDef } from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Transaction } from '@/lib/schemas/index.schema';
import { useMembers } from '@/hooks/use-members';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DataTable } from '@/components/ui/data-table';

interface TransactionsViewProps {
  transactions: Transaction[] | { data: Transaction[] }; // Handle potential API response wrapper
  isLoading: boolean;
  customActions: React.ReactNode;
  onReverseTransaction?: (tx: Transaction) => void;
}

export function TransactionsView({
  transactions,
  isLoading,
  customActions,
  onReverseTransaction,
}: TransactionsViewProps) {
  const { useAllMembers } = useMembers();
  const { data: membersResponse } = useAllMembers(1, 100);
  const members = membersResponse?.data || [];

  const data = Array.isArray(transactions)
    ? transactions
    : transactions?.data || [];

  const columns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'createdAt',
        header: 'Date',
        cell: ({ row }) => {
          const date = new Date(row.getValue('createdAt'));
          return (
            <div className="flex flex-col">
              <span className="font-medium">{format(date, 'MMM d, yyyy')}</span>
              <span className="text-muted-foreground text-xs">
                {format(date, 'p')}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: 'memberId',
        header: 'Member',
        cell: ({ row }) => {
          const memberId = row.getValue('memberId') as string;
          const member = members.find((m) => m.id === memberId);
          const name = member?.user?.name || member?.alias || 'Unknown Member';

          return (
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="text-xs">
                  {name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{name}</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'channel',
        header: 'Channel',
        cell: ({ row }) => {
          const val = row.getValue('channel') as string;
          return <div className="capitalize">{val?.replaceAll('_', ' ')}</div>;
        },
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => (
          <div className="capitalize">
            {String(row.getValue('type') || '').replaceAll('_', ' ')}
          </div>
        ),
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => {
          const amount = parseFloat(row.getValue('amount'));
          return (
            <div className="font-medium tabular-nums">
              {amount.toLocaleString()} XAF
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const status = row.getValue('status') as string;
          return (
            <Badge
              variant="outline"
              className={`capitalize ${
                status === 'completed'
                  ? 'border-green-500 bg-green-50 text-green-600'
                  : status === 'failed' || status === 'reversed'
                    ? 'border-red-500 bg-red-50 text-red-600'
                    : 'border-yellow-500 bg-yellow-50 text-yellow-600'
              }`}
            >
              {status}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <div
            className="max-w-[200px] truncate"
            title={row.getValue('description')}
          >
            {row.getValue('description') || '-'}
          </div>
        ),
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const transaction = row.original;

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => navigator.clipboard.writeText(transaction.id)}
                >
                  Copy ID
                </DropdownMenuItem>
                {onReverseTransaction &&
                  transaction.status === 'completed' &&
                  String(transaction.type) !== 'reversal' && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => onReverseTransaction(transaction)}
                      >
                        Reverse Transaction
                      </DropdownMenuItem>
                    </>
                  )}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        },
      },
    ],
    [members, onReverseTransaction],
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      customActions={customActions}
      isLoading={isLoading}
      searchKey="description" // optional, assuming description search might be useful if column existed or we add it, otherwise can removec
    />
  );
}
