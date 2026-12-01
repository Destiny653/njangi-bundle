'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { formatCurrency } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function MemberSavingsTab({
  orgId,
  memberId,
}: {
  orgId: string;
  memberId: string;
}) {
  const qc = useQueryClient();
  const [sheetMode, setSheetMode] = useState<
    'deposit' | 'withdraw' | 'transfer' | null
  >(null);
  const [txForm, setTxForm] = useState({
    accountId: '',
    productId: '',
    targetAccountId: '',
    amount: '',
    channel: 'mobile_money',
    notes: '',
  });

  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['member-savings-products', orgId],
    queryFn: () => enterpriseService.listSavingsProducts(orgId),
  });

  const { data: accounts = [], isLoading: loadingAccounts } = useQuery({
    queryKey: ['member-savings-accounts', orgId, memberId],
    queryFn: () => enterpriseService.listSavingsAccounts(orgId, memberId),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['member-savings-accounts', orgId] });
    qc.invalidateQueries({ queryKey: ['user', 'accounts'] });
    qc.invalidateQueries({ queryKey: ['user', 'transactions'] });
    qc.invalidateQueries({ queryKey: ['user-report-dashboard'] });
  };

  const depositMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsDeposit(
        {
          accountId: txForm.accountId || undefined,
          memberId: memberId || undefined,
          productId: txForm.productId || undefined,
          amount: Number(txForm.amount),
          channel: txForm.channel,
          notes: txForm.notes || undefined,
        },
        orgId,
      ),
    onSuccess: () => {
      toast.success('Savings deposit recorded');
      invalidate();
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Deposit failed');
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsWithdraw(
        {
          accountId: txForm.accountId,
          amount: Number(txForm.amount),
          channel: txForm.channel,
          notes: txForm.notes || undefined,
        },
        orgId,
      ),
    onSuccess: (res) => {
      if (res?.approvalRequired) {
        toast.info('Withdrawal request submitted for admin approval');
      } else {
        toast.success('Savings withdrawal completed');
      }
      invalidate();
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Withdrawal failed');
    },
  });

  const transferMutation = useMutation({
    mutationFn: () =>
      enterpriseService.savingsTransfer(
        {
          fromAccountId: txForm.accountId,
          toAccountId: txForm.targetAccountId,
          amount: Number(txForm.amount),
          notes: txForm.notes || undefined,
        },
        orgId,
      ),
    onSuccess: () => {
      toast.success('Savings transfer completed');
      invalidate();
      setSheetMode(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Transfer failed');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">My Savings Accounts</h2>
          <p className="text-muted-foreground text-sm">
            Deposit, request withdrawals, or transfer between your savings accounts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setTxForm((p) => ({ ...p, amount: '', notes: '' }));
              setSheetMode('withdraw');
            }}
          >
            Withdraw Request
          </Button>
          {accounts.length >= 2 && (
            <Button
              variant="outline"
              onClick={() => {
                setTxForm((p) => ({ ...p, amount: '', notes: '' }));
                setSheetMode('transfer');
              }}
            >
              Transfer
            </Button>
          )}
          <Button
            onClick={() => {
              setTxForm((p) => ({ ...p, amount: '', notes: '' }));
              setSheetMode('deposit');
            }}
          >
            Make Deposit
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Savings Balances</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAccounts ? (
            <p className="py-6 text-center text-sm text-zinc-500">
              Loading savings accounts...
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account #</TableHead>
                  <TableHead>Product / Fund</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead className="text-right">Interest Earned</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accounts.map((acc) => (
                  <TableRow key={String(acc.id)}>
                    <TableCell className="font-mono text-xs">
                      {String(acc.accountNumber)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {String(acc.productName || acc.fundName || 'Savings')}
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {formatCurrency(String(acc.balance || 0))}
                    </TableCell>
                    <TableCell className="text-right text-emerald-700 tabular-nums">
                      {formatCurrency(String(acc.interestEarned || 0))}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(acc.status || 'active')}
                    </TableCell>
                  </TableRow>
                ))}
                {accounts.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-8 text-center text-sm text-zinc-500"
                    >
                      No savings accounts yet. Click &quot;Make Deposit&quot; to open one.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Available Savings Products</CardTitle>
          <CardDescription>
            Cooperative savings tiers offered by this organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingProducts ? (
            <p className="py-4 text-center text-sm text-zinc-500">Loading...</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {products.map((prod) => (
                <div
                  key={String(prod.id)}
                  className="rounded-lg border p-4 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{String(prod.name)}</span>
                    <Badge variant="outline" className="capitalize">
                      {String(prod.type || 'regular')}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Interest: {String(prod.interestRate || 0)}% ({String(prod.interestFrequency || 'monthly')}) · Min Deposit:{' '}
                    {formatCurrency(String(prod.minDeposit || 0))}
                  </p>
                </div>
              ))}
              {products.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  No savings products configured.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet
        open={sheetMode !== null}
        onOpenChange={(open) => !open && setSheetMode(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              {sheetMode === 'deposit'
                ? 'Deposit to Savings'
                : sheetMode === 'withdraw'
                  ? 'Request Savings Withdrawal'
                  : 'Transfer Between Savings Accounts'}
            </SheetTitle>
            <SheetDescription>
              Updates your account balance and posts to the cooperative ledger.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 py-4">
            {accounts.length > 0 && (
              <div className="space-y-2">
                <Label>
                  {sheetMode === 'transfer'
                    ? 'Source Account'
                    : 'Savings Account'}
                </Label>
                <Select
                  value={txForm.accountId}
                  onValueChange={(val) =>
                    setTxForm((p) => ({ ...p, accountId: val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={String(a.id)} value={String(a.id)}>
                        {String(a.accountNumber)} —{' '}
                        {formatCurrency(String(a.balance || 0))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {sheetMode === 'deposit' && !txForm.accountId && products.length > 0 && (
              <div className="space-y-2">
                <Label>Or Open New Account with Product</Label>
                <Select
                  value={txForm.productId}
                  onValueChange={(val) =>
                    setTxForm((p) => ({ ...p, productId: val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select savings product" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((prod) => (
                      <SelectItem key={String(prod.id)} value={String(prod.id)}>
                        {String(prod.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {sheetMode === 'transfer' && (
              <div className="space-y-2">
                <Label>Destination Account</Label>
                <Select
                  value={txForm.targetAccountId}
                  onValueChange={(val) =>
                    setTxForm((p) => ({ ...p, targetAccountId: val }))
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
                          {String(a.accountNumber)} —{' '}
                          {formatCurrency(String(a.balance || 0))}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Amount (XAF)</Label>
              <Input
                type="number"
                min="1"
                value={txForm.amount}
                onChange={(e) =>
                  setTxForm((p) => ({ ...p, amount: e.target.value }))
                }
              />
            </div>

            {sheetMode !== 'transfer' && (
              <div className="space-y-2">
                <Label>Channel</Label>
                <Select
                  value={txForm.channel}
                  onValueChange={(val) =>
                    setTxForm((p) => ({ ...p, channel: val }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mobile_money">Mobile Money</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="physical_cash">Physical Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Notes (Optional)</Label>
              <Input
                value={txForm.notes}
                onChange={(e) =>
                  setTxForm((p) => ({ ...p, notes: e.target.value }))
                }
              />
            </div>
          </div>

          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetMode(null)}>
              Cancel
            </Button>
            <Button
              disabled={
                depositMutation.isPending ||
                withdrawMutation.isPending ||
                transferMutation.isPending ||
                Number(txForm.amount) <= 0
              }
              onClick={() => {
                if (sheetMode === 'deposit') depositMutation.mutate();
                else if (sheetMode === 'withdraw') withdrawMutation.mutate();
                else transferMutation.mutate();
              }}
            >
              Confirm
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function MemberNjangiTab({
  orgId,
  memberId,
}: {
  orgId: string;
  memberId: string;
}) {
  const qc = useQueryClient();
  const [selectedCycleId, setSelectedCycleId] = useState<string>('');

  const { data: cycles = [], isLoading } = useQuery({
    queryKey: ['member-njangi-cycles', orgId],
    queryFn: () => enterpriseService.listNjangiCycles(orgId),
  });

  const activeCycleId = selectedCycleId || String(cycles[0]?.id || '');

  const { data: cycleDetail } = useQuery({
    queryKey: ['member-njangi-cycle-detail', orgId, activeCycleId],
    queryFn: () => enterpriseService.getNjangiCycleDetail(activeCycleId, orgId),
    enabled: Boolean(activeCycleId),
  });

  const contributeMutation = useMutation({
    mutationFn: (vars: { sessionId: string; amount: number }) =>
      enterpriseService.contributeNjangiSession(
        vars.sessionId,
        {
          memberId,
          amount: vars.amount,
          channel: 'mobile_money',
        },
        orgId,
      ),
    onSuccess: () => {
      toast.success('Njangi contribution recorded');
      qc.invalidateQueries({
        queryKey: ['member-njangi-cycle-detail', orgId, activeCycleId],
      });
      qc.invalidateQueries({ queryKey: ['user', 'transactions'] });
      qc.invalidateQueries({ queryKey: ['user-report-dashboard'] });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Contribution failed');
    },
  });

  const sessions =
    (cycleDetail?.sessions as Array<Record<string, unknown>>) || [];
  const obligations =
    (cycleDetail?.obligations as Array<Record<string, unknown>>) || [];
  const myObligations = obligations.filter(
    (o) => String(o.memberId) === memberId,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Njangi / ROSCA Cycles</h2>
          <p className="text-muted-foreground text-sm">
            Track rotating pot payouts and pay your pending contribution obligations.
          </p>
        </div>
        {cycles.length > 0 && (
          <Select value={activeCycleId} onValueChange={setSelectedCycleId}>
            <SelectTrigger className="w-[260px]">
              <SelectValue placeholder="Select Njangi cycle" />
            </SelectTrigger>
            <SelectContent>
              {cycles.map((c) => (
                <SelectItem key={String(c.id)} value={String(c.id)}>
                  {String(c.name)} ({formatCurrency(String(c.contributionAmount || 0))})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-zinc-500">
            Loading Njangi cycles...
          </CardContent>
        </Card>
      ) : cycles.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-zinc-500">
            No rotating Njangi cycles found for this organization.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">My Contribution Obligations</CardTitle>
              <CardDescription>
                Pending obligations for your membership in this cycle.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Due</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myObligations.map((ob) => {
                    const paid = String(ob.status) === 'paid';
                    const amt = Number(ob.expectedAmount || 0) - Number(ob.paidAmount || 0);
                    return (
                      <TableRow key={String(ob.id)}>
                        <TableCell className="text-xs">
                          {ob.dueDate
                            ? format(new Date(String(ob.dueDate)), 'MMM d, yyyy')
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {formatCurrency(String(ob.expectedAmount || 0))}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={paid ? 'success' : 'warning'}
                            className="capitalize"
                          >
                            {String(ob.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {!paid && amt > 0 && ob.sessionId ? (
                            <Button
                              size="sm"
                              disabled={contributeMutation.isPending}
                              onClick={() =>
                                contributeMutation.mutate({
                                  sessionId: String(ob.sessionId),
                                  amount: amt,
                                })
                              }
                            >
                              Pay Now
                            </Button>
                          ) : (
                            <span className="text-xs text-zinc-400">Settled</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {myObligations.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-6 text-center text-sm text-zinc-500"
                      >
                        No obligations assigned to you in this cycle.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Rotation Schedule & Payouts</CardTitle>
              <CardDescription>
                Beneficiary payout order across sessions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Beneficiary</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((s) => (
                    <TableRow key={String(s.id)}>
                      <TableCell className="font-medium">
                        {String(s.roundNumber || s.sessionNumber || '—')}
                      </TableCell>
                      <TableCell className="text-xs">
                        {s.scheduledDate
                          ? format(new Date(String(s.scheduledDate)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                      <TableCell className="text-sm">
                        {String(s.beneficiaryName || 'Assigned')}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(s.status || 'scheduled')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
