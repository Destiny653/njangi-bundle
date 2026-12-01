'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function PlatformTransactionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['platform-transactions'],
    queryFn: platformService.listTransactions,
  });

  const transactions = (data?.recentTransactions as Record<string, unknown>[]) || [];
  const totalCount = Number(data?.totalTransactions || transactions.length || 0);
  const completedVolume = Number(data?.completedVolume || 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Transactions"
        subtitle="Global cooperative transaction monitoring and volume summary."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Total Ledger Transactions</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {totalCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Completed Transaction Volume</CardDescription>
            <CardTitle className="font-mono text-2xl tabular-nums">
              {formatCurrency(completedVolume)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-sm">
                    Loading transactions...
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-sm">
                    No transactions recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx) => (
                  <TableRow key={String(tx.id)}>
                    <TableCell className="font-mono text-xs">
                      {String(tx.reference || String(tx.id).slice(0, 8))}
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {String(tx.organisationName || tx.organisationId)}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(tx.type).replaceAll('_', ' ')}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(tx.channel || '—').replaceAll('_', ' ')}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(tx.status)}
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {formatCurrency(Number(tx.amount || 0))}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                      {tx.createdAt
                        ? format(new Date(String(tx.createdAt)), 'MMM d, yyyy')
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
