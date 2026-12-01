'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { useMembers } from '@/hooks/use-members';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

export default function SavingsPage() {
  const qc = useQueryClient();
  const { useAllMembers } = useMembers();
  const { data: membersRes } = useAllMembers(1, 100);
  const members = membersRes?.data || [];

  const [sheetMode, setSheetMode] = useState<'product' | 'deposit' | 'withdraw' | 'transfer' | null>(null);
  const [productForm, setProductForm] = useState({
    name: '',
    type: 'regular',
    interestRate: '3',
    interestFrequency: 'monthly',
    minDeposit: '1000',
  });
  const [txForm, setTxForm] = useState({
    accountId: '',
    memberId: '',
    productId: '',
    targetAccountId: '',
    amount: '',
    channel: 'physical_cash',
    notes: '',
  });

  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['savings-products'],
    queryFn: () => enterpriseService.listSavingsProducts(),
  });

  const { data: accounts = [], isLoading: loadingAccounts } = useQuery({
    queryKey: ['savings-accounts'],
    queryFn: () => enterpriseService.listSavingsAccounts(),
  });

  const createProductMutation = useMutation({
    mutationFn: () =>
      enterpriseService.createSavingsProduct({
        name: productForm.name,
        type: productForm.type,
        interestRate: Number(productForm.interestRate) || 0,
        interestFrequency: productForm.interestFrequency,
        minDeposit: Number(productForm.minDeposit) || 0,
      }),
    onSuccess: () => {
      toast.success('Savings product created');
      qc.invalidateQueries({ queryKey: ['savings-products'] });
      setSheetMode(null);
    },
    onError: () => toast.error('Failed to create savings product'),
  });

  const depositMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsDeposit({
        accountId: txForm.accountId || undefined,
        memberId: txForm.memberId || undefined,
        productId: txForm.productId || undefined,
        amount: Number(txForm.amount),
        channel: txForm.channel,
        notes: txForm.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Savings deposit recorded');
      qc.invalidateQueries({ queryKey: ['savings-accounts'] });
      qc.invalidateQueries({ queryKey: ['report-dashboard'] });
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Deposit failed');
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsWithdraw({
        accountId: txForm.accountId,
        amount: Number(txForm.amount),
        channel: txForm.channel,
        notes: txForm.notes || undefined,
      }),
    onSuccess: (res) => {
      toast.success(
        res?.requiresApproval
          ? 'Withdrawal queued for approval'
          : 'Savings withdrawal processed',
      );
      qc.invalidateQueries({ queryKey: ['savings-accounts'] });
      qc.invalidateQueries({ queryKey: ['approvals'] });
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Withdrawal failed');
    },
  });

  const transferMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsTransfer({
        sourceAccountId: txForm.accountId,
        targetAccountId: txForm.targetAccountId,
        amount: Number(txForm.amount),
        notes: txForm.notes || undefined,
      }),
    onSuccess: () => {
      toast.success('Transfer completed');
      qc.invalidateQueries({ queryKey: ['savings-accounts'] });
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Transfer failed');
    },
  });

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Savings Management"
        subtitle="Manage savings products, member savings accounts, deposits, withdrawals, and internal transfers."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setSheetMode('transfer')}>
              Transfer
            </Button>
            <Button variant="outline" onClick={() => setSheetMode('withdraw')}>
              Withdraw
            </Button>
            <Button variant="outline" onClick={() => setSheetMode('deposit')}>
              Record Deposit
            </Button>
            <Button onClick={() => setSheetMode('product')}>
              New Savings Product
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="accounts">
        <TabsList>
          <TabsTrigger value="accounts">Member Savings Accounts</TabsTrigger>
          <TabsTrigger value="products">Savings Products</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account #</TableHead>
                    <TableHead>Member</TableHead>
                    <TableHead>Product / Fund</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="text-right">Interest Earned</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingAccounts ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center text-sm">
                        Loading savings accounts...
                      </TableCell>
                    </TableRow>
                  ) : accounts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center text-sm">
                        No savings accounts found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    accounts.map((acc) => (
                      <TableRow key={String(acc.id)}>
                        <TableCell className="font-mono text-xs">
                          {String(acc.accountNumber)}
                        </TableCell>
                        <TableCell className="font-medium">
                          {String(acc.memberName || acc.memberId)}
                        </TableCell>
                        <TableCell>
                          {String(acc.productName || acc.fundName || 'Savings')}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold tabular-nums">
                          {formatCurrency(Number(acc.balance || 0))}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {formatCurrency(Number(acc.interestEarned || 0))}
                        </TableCell>
                        <TableCell className="capitalize">
                          {String(acc.status || 'active')}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="mt-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {loadingProducts ? (
              <Card className="h-40 animate-pulse border shadow-none" />
            ) : products.length === 0 ? (
              <Card className="col-span-full border p-8 text-center text-sm shadow-none">
                No savings products created yet.
              </Card>
            ) : (
              products.map((prod) => (
                <Card key={String(prod.id)} className="border shadow-none">
                  <CardHeader>
                    <CardDescription className="text-xs uppercase">
                      {String(prod.type || 'regular').replaceAll('_', ' ')}
                    </CardDescription>
                    <CardTitle className="text-base">{String(prod.name)}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1.5 text-xs text-zinc-600">
                    <div className="flex justify-between">
                      <span>Interest Rate</span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {String(prod.interestRate || 0)}% ({String(prod.interestFrequency || 'monthly')})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Min Deposit</span>
                      <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {formatCurrency(Number(prod.minDeposit || 0))}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Sheet open={sheetMode !== null} onOpenChange={(o) => !o && setSheetMode(null)}>
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              {sheetMode === 'product'
                ? 'Create Savings Product'
                : sheetMode === 'deposit'
                  ? 'Record Savings Deposit'
                  : sheetMode === 'withdraw'
                    ? 'Process / Request Withdrawal'
                    : 'Transfer Between Accounts'}
            </SheetTitle>
            <SheetDescription>
              All transactions post atomically to the double-entry ledger.
            </SheetDescription>
          </SheetHeader>

          {sheetMode === 'product' ? (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="sp-name">Product Name</Label>
                <Input
                  id="sp-name"
                  placeholder="Regular Weekly Savings"
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sp-type">Type</Label>
                <Select
                  value={productForm.type}
                  onValueChange={(v) => setProductForm((p) => ({ ...p, type: v }))}
                >
                  <SelectTrigger id="sp-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="regular">Regular Savings</SelectItem>
                    <SelectItem value="target">Target Savings</SelectItem>
                    <SelectItem value="fixed">Fixed Deposit</SelectItem>
                    <SelectItem value="emergency">Emergency Savings</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="sp-rate">Interest (%)</Label>
                  <Input
                    id="sp-rate"
                    type="number"
                    value={productForm.interestRate}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, interestRate: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sp-min">Min Deposit</Label>
                  <Input
                    id="sp-min"
                    type="number"
                    value={productForm.minDeposit}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, minDeposit: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Account</Label>
                <Select
                  value={txForm.accountId}
                  onValueChange={(v) => setTxForm((p) => ({ ...p, accountId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select savings account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={String(a.id)} value={String(a.id)}>
                        {String(a.memberName || a.accountNumber)} —{' '}
                        {formatCurrency(Number(a.balance || 0))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {sheetMode === 'deposit' && !txForm.accountId && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Or Member</Label>
                    <Select
                      value={txForm.memberId}
                      onValueChange={(v) => setTxForm((p) => ({ ...p, memberId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Member" />
                      </SelectTrigger>
                      <SelectContent>
                        {members.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.user?.name || m.alias || m.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Product</Label>
                    <Select
                      value={txForm.productId}
                      onValueChange={(v) => setTxForm((p) => ({ ...p, productId: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((pr) => (
                          <SelectItem key={String(pr.id)} value={String(pr.id)}>
                            {String(pr.name)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {sheetMode === 'transfer' && (
                <div className="space-y-1.5">
                  <Label>Destination Account</Label>
                  <Select
                    value={txForm.targetAccountId}
                    onValueChange={(v) =>
                      setTxForm((p) => ({ ...p, targetAccountId: v }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts
                        .filter((a) => String(a.id) !== txForm.accountId)
                        .map((a) => (
                          <SelectItem key={String(a.id)} value={String(a.id)}>
                            {String(a.memberName || a.accountNumber)}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="sv-amount">Amount</Label>
                <Input
                  id="sv-amount"
                  type="number"
                  value={txForm.amount}
                  onChange={(e) => setTxForm((p) => ({ ...p, amount: e.target.value }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sv-notes">Notes</Label>
                <Input
                  id="sv-notes"
                  value={txForm.notes}
                  onChange={(e) => setTxForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
            </div>
          )}

          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetMode(null)}>
              Cancel
            </Button>
            {sheetMode === 'product' ? (
              <Button
                disabled={!productForm.name || createProductMutation.isPending}
                onClick={() => createProductMutation.mutate()}
              >
                Save Product
              </Button>
            ) : sheetMode === 'deposit' ? (
              <Button
                disabled={!txForm.amount || depositMutation.isPending}
                onClick={() => depositMutation.mutate()}
              >
                Confirm Deposit
              </Button>
            ) : sheetMode === 'withdraw' ? (
              <Button
                disabled={!txForm.accountId || !txForm.amount || withdrawMutation.isPending}
                onClick={() => withdrawMutation.mutate()}
              >
                Submit Withdrawal
              </Button>
            ) : (
              <Button
                disabled={
                  !txForm.accountId ||
                  !txForm.targetAccountId ||
                  !txForm.amount ||
                  transferMutation.isPending
                }
                onClick={() => transferMutation.mutate()}
              >
                Confirm Transfer
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
