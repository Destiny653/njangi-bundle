'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useTransactions } from '@/hooks/use-transactions';
import { Transaction, TransactionQueryValues } from '@/lib/schemas/index.schema';
import { enterpriseService } from '@/services/enterprise.service';
import { TransactionsView } from '@/components/dashboard/transactions-view';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PageHeader } from '@/components/shared/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

export default function TransactionsPage() {
  const qc = useQueryClient();
  const [filters, setFilters] = useState<{
    page: string;
    limit: string;
    status: TransactionQueryValues['status'];
    channel: TransactionQueryValues['channel'];
  }>({
    page: '1',
    limit: '50',
    status: undefined,
    channel: undefined,
  });

  const [reversingTx, setReversingTx] = useState<Transaction | null>(null);
  const [reason, setReason] = useState('');

  const { useAllTransactions } = useTransactions();
  const { data: transactionsResponse, isLoading } = useAllTransactions({
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
    channel: filters.channel,
  });

  const reverseMutation = useMutation({
    mutationFn: () =>
      enterpriseService.reverseTransaction(
        reversingTx!.id,
        reason.trim() || 'Administrative reversal',
      ),
    onSuccess: () => {
      toast.success('Transaction reversed with compensating ledger entry');
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['report-dashboard'] });
      setReversingTx(null);
      setReason('');
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Reversal failed');
    },
  });

  const handleExportCsv = async () => {
    try {
      const csv = await enterpriseService.exportTransactionsCsv();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `aflofi-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('Transactions exported to CSV');
    } catch {
      toast.error('Failed to export CSV');
    }
  };

  const transactions = transactionsResponse?.data || [];

  return (
    <div className="flex flex-col gap-6 py-4">
      <PageHeader
        title="Transactions"
        subtitle="Review financial ledger activities, export CSV statements, and process authorized reversals."
        actions={
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        }
      />

      <TransactionsView
        transactions={transactions}
        isLoading={isLoading}
        onReverseTransaction={(tx) => {
          setReversingTx(tx);
          setReason('');
        }}
        customActions={
          <div className="flex flex-wrap items-center gap-3">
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

      <Sheet
        open={Boolean(reversingTx)}
        onOpenChange={(open) => !open && setReversingTx(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Reverse Transaction</SheetTitle>
            <SheetDescription>
              Reversing posts a compensating double-entry journal reversal rather than deleting financial history.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="rounded-lg border bg-zinc-50 p-3 text-sm">
              <p>
                Amount:{' '}
                <strong className="tabular-nums">
                  {Number(reversingTx?.amount || 0).toLocaleString()} XAF
                </strong>
              </p>
              <p className="text-xs text-zinc-500 capitalize">
                Type: {String(reversingTx?.type || '').replaceAll('_', ' ')}
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reversal-reason">Reversal Reason</Label>
              <Textarea
                id="reversal-reason"
                placeholder="Duplicate entry, incorrect channel, or member dispute..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setReversingTx(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => reverseMutation.mutate()}
              disabled={reverseMutation.isPending}
            >
              {reverseMutation.isPending ? 'Reversing...' : 'Confirm Reversal'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
