'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import {
  useMe,
  useUserNotifications,
} from '@/hooks/use-user-dashboard';
import {
  changeMyPassword,
  markMyNotificationRead,
  updateMe,
} from '@/services/user-dashboard.service';
import { useFunds } from '@/hooks/use-funds';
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
import { Textarea } from '@/components/ui/textarea';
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

export function MemberLoansTab({
  orgId,
  memberId,
}: {
  orgId: string;
  memberId: string;
}) {
  const qc = useQueryClient();
  const { useAllFunds } = useFunds();
  const { data: fundsData = [] } = useAllFunds(orgId);
  const funds = Array.isArray(fundsData) ? fundsData : [];

  const [openApply, setOpenApply] = useState(false);
  const [scheduleLoanId, setScheduleLoanId] = useState<string>('');
  const [repayingLoan, setRepayingLoan] = useState<Record<string, unknown> | null>(
    null,
  );
  const [repayAmount, setRepayAmount] = useState('');
  const [form, setForm] = useState({
    fundId: '',
    productId: '',
    principalAmount: '50000',
    interestMethod: 'flat_rate',
    interestRate: '5',
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: '6',
    purpose: '',
  });
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);

  const { data: loans = [], isLoading } = useQuery({
    queryKey: ['member-loans', orgId, memberId],
    queryFn: () => enterpriseService.getMemberLoans(memberId, orgId),
    enabled: Boolean(memberId),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['member-loan-products', orgId],
    queryFn: () => enterpriseService.listLoanProducts(orgId),
  });

  const { data: schedule = [], isLoading: loadingSchedule } = useQuery({
    queryKey: ['member-loan-schedule', orgId, scheduleLoanId],
    queryFn: () =>
      enterpriseService.getLoanRepaymentSchedule(scheduleLoanId, orgId),
    enabled: Boolean(scheduleLoanId),
  });

  const previewMutation = useMutation({
    mutationFn: () =>
      enterpriseService.previewLoan(
        {
          principalAmount: Number(form.principalAmount) || 0,
          interestMethod: form.interestMethod,
          interestRate: Number(form.interestRate) || 0,
          ratePeriod: form.ratePeriod,
          repaymentFrequency: form.repaymentFrequency,
          numberOfInstallments: Number(form.numberOfInstallments) || 1,
        },
        orgId,
      ),
    onSuccess: (res) => setPreview(res),
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Unable to preview schedule');
    },
  });

  const applyMutation = useMutation({
    mutationFn: () =>
      enterpriseService.applyForLoan(
        {
          memberId,
          fundId: form.fundId || funds[0]?.id,
          productId: form.productId || undefined,
          principalAmount: Number(form.principalAmount),
          interestMethod: form.interestMethod,
          interestRate: Number(form.interestRate),
          ratePeriod: form.ratePeriod,
          repaymentFrequency: form.repaymentFrequency,
          numberOfInstallments: Number(form.numberOfInstallments),
          purpose: form.purpose || undefined,
        },
        orgId,
      ),
    onSuccess: () => {
      toast.success('Loan application submitted');
      qc.invalidateQueries({ queryKey: ['member-loans', orgId, memberId] });
      qc.invalidateQueries({ queryKey: ['user-report-dashboard'] });
      setOpenApply(false);
      setPreview(null);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Application failed');
    },
  });

  const repayMutation = useMutation({
    mutationFn: () =>
      enterpriseService.repayLoanMember(
        String(repayingLoan?.id),
        { amount: Number(repayAmount), channel: 'mobile_money' },
        orgId,
      ),
    onSuccess: () => {
      toast.success('Loan repayment recorded');
      qc.invalidateQueries({ queryKey: ['member-loans', orgId, memberId] });
      qc.invalidateQueries({ queryKey: ['user', 'transactions'] });
      qc.invalidateQueries({ queryKey: ['user-report-dashboard'] });
      setRepayingLoan(null);
      setRepayAmount('');
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Repayment failed');
    },
  });

  const handleSelectProduct = (productId: string) => {
    const prod = products.find((p) => String(p.id) === productId);
    if (!prod) {
      setForm((p) => ({ ...p, productId: '' }));
      return;
    }
    setForm((p) => ({
      ...p,
      productId,
      fundId: prod.fundId ? String(prod.fundId) : p.fundId || funds[0]?.id || '',
      interestMethod: String(prod.interestMethod || p.interestMethod),
      interestRate: String(prod.interestRate ?? p.interestRate),
      ratePeriod: String(prod.ratePeriod || p.ratePeriod),
      repaymentFrequency: String(prod.repaymentFrequency || p.repaymentFrequency),
    }));
    setPreview(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">My Loans & Credit</h2>
          <p className="text-muted-foreground text-sm">
            Simulate loan repayments, apply for credit, inspect schedules, and pay installments.
          </p>
        </div>
        <Button onClick={() => setOpenApply(true)}>Apply for Loan</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Loan History & Active Balances</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="py-6 text-center text-sm text-zinc-500">
              Loading loans...
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Total Payable</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loans.map((loan) => {
                  const status = String(loan.status);
                  const canRepay = [
                    'disbursed',
                    'partially_repaid',
                    'overdue',
                  ].includes(status);
                  return (
                    <TableRow key={String(loan.id)}>
                      <TableCell className="font-mono text-xs">
                        {String(loan.loanNumber || loan.id)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(String(loan.principalAmount || 0))}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(String(loan.totalAmount || 0))}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-blue-700 tabular-nums">
                        {formatCurrency(String(loan.outstandingBalance || 0))}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {status.replaceAll('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="space-x-2 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setScheduleLoanId(String(loan.id))}
                        >
                          Schedule
                        </Button>
                        {canRepay && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setRepayingLoan(loan);
                              setRepayAmount(
                                String(loan.installmentAmount || loan.outstandingBalance || ''),
                              );
                            }}
                          >
                            Repay
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {loans.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-8 text-center text-sm text-zinc-500"
                    >
                      No loan applications yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Apply for Loan + Preview Sheet */}
      <Sheet open={openApply} onOpenChange={setOpenApply}>
        <SheetContent className="overflow-y-auto p-6 sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Apply for a Loan</SheetTitle>
            <SheetDescription>
              Preview your installment breakdown before submitting your loan application.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Loan Product</Label>
                <Select
                  value={form.productId || 'custom'}
                  onValueChange={(v) =>
                    handleSelectProduct(v === 'custom' ? '' : v)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose product" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="custom">Standard Terms</SelectItem>
                    {products.map((prod) => (
                      <SelectItem key={String(prod.id)} value={String(prod.id)}>
                        {String(prod.name)} ({String(prod.interestRate)}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Source Fund</Label>
                <Select
                  value={form.fundId || funds[0]?.id || ''}
                  onValueChange={(v) => setForm((p) => ({ ...p, fundId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select fund" />
                  </SelectTrigger>
                  <SelectContent>
                    {funds.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Principal Amount (XAF)</Label>
                <Input
                  type="number"
                  min="1"
                  value={form.principalAmount}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, principalAmount: e.target.value }));
                    setPreview(null);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Installments</Label>
                <Input
                  type="number"
                  min="1"
                  value={form.numberOfInstallments}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, numberOfInstallments: e.target.value }));
                    setPreview(null);
                  }}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Purpose</Label>
              <Textarea
                rows={2}
                value={form.purpose}
                onChange={(e) =>
                  setForm((p) => ({ ...p, purpose: e.target.value }))
                }
                placeholder="State purpose of loan..."
              />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => previewMutation.mutate()}
              disabled={previewMutation.isPending}
            >
              {previewMutation.isPending ? 'Calculating...' : 'Preview Installments'}
            </Button>

            {preview && (
              <div className="grid grid-cols-3 gap-3 rounded-lg border bg-zinc-50 p-3 text-sm">
                <div>
                  <p className="text-xs text-zinc-500">Installment</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(String(preview.installmentAmount || 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total Interest</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(String(preview.totalInterest || 0))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total Payable</p>
                  <p className="font-semibold text-[#542177] tabular-nums">
                    {formatCurrency(String(preview.totalAmount || 0))}
                  </p>
                </div>
              </div>
            )}
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setOpenApply(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => applyMutation.mutate()}
              disabled={
                applyMutation.isPending ||
                !(form.fundId || funds[0]?.id) ||
                Number(form.principalAmount) <= 0
              }
            >
              {applyMutation.isPending ? 'Submitting...' : 'Submit Application'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Schedule Sheet */}
      <Sheet
        open={Boolean(scheduleLoanId)}
        onOpenChange={(open) => !open && setScheduleLoanId('')}
      >
        <SheetContent className="overflow-y-auto p-6 sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Repayment Schedule</SheetTitle>
            <SheetDescription>Upcoming and paid loan installments.</SheetDescription>
          </SheetHeader>
          <div className="py-4">
            {loadingSchedule ? (
              <p className="py-6 text-center text-sm text-zinc-500">Loading...</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedule.map((row) => (
                    <TableRow key={String(row.id)}>
                      <TableCell>{String(row.installmentNumber)}</TableCell>
                      <TableCell className="text-xs">
                        {row.dueDate
                          ? format(new Date(String(row.dueDate)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {formatCurrency(String(row.totalAmount || 0))}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(row.status)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Repay Loan Sheet */}
      <Sheet
        open={Boolean(repayingLoan)}
        onOpenChange={(open) => !open && setRepayingLoan(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Repay Loan</SheetTitle>
            <SheetDescription>
              Loan {String(repayingLoan?.loanNumber || '')} · Balance:{' '}
              {formatCurrency(String(repayingLoan?.outstandingBalance || 0))}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Payment Amount (XAF)</Label>
              <Input
                type="number"
                min="1"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
              />
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setRepayingLoan(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => repayMutation.mutate()}
              disabled={repayMutation.isPending || Number(repayAmount) <= 0}
            >
              {repayMutation.isPending ? 'Processing...' : 'Confirm Payment'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function MemberNotificationsTab() {
  const qc = useQueryClient();
  const { data: notifRes, isLoading } = useUserNotifications(1, 30);
  const items = notifRes?.data || [];

  const markReadMutation = useMutation({
    mutationFn: (id: number) => markMyNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['user', 'notifications'] });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Notifications</CardTitle>
        <CardDescription>
          Account alerts, contribution confirmations, and loan updates.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="py-6 text-center text-sm text-zinc-500">
            Loading notifications...
          </p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            You are all caught up — no notifications yet.
          </p>
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div
                key={n.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{n.title}</p>
                    {!n.isRead && <Badge variant="secondary">Unread</Badge>}
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {n.message}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {n.createdAt
                      ? format(new Date(n.createdAt), 'MMM d, yyyy p')
                      : ''}
                  </p>
                </div>
                {!n.isRead && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markReadMutation.mutate(Number(n.id))}
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MemberProfileTab() {
  const qc = useQueryClient();
  const { data: user } = useMe();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });

  const updateProfileMutation = useMutation({
    mutationFn: () =>
      updateMe({
        name: name || user?.name,
        phone: phone || user?.phone || undefined,
      }),
    onSuccess: () => {
      toast.success('Profile updated');
      qc.invalidateQueries({ queryKey: ['user', 'me'] });
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const changePasswordMutation = useMutation({
    mutationFn: () => changeMyPassword(passwords),
    onSuccess: () => {
      toast.success('Password updated');
      setPasswords({ currentPassword: '', newPassword: '' });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Unable to change password');
    },
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Personal Profile</CardTitle>
          <CardDescription>
            Email: <span className="font-mono">{user?.email || '—'}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input
              value={name || user?.name || ''}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Phone Number</Label>
            <Input
              value={phone || user?.phone || ''}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <Button
            onClick={() => updateProfileMutation.mutate()}
            disabled={updateProfileMutation.isPending}
          >
            {updateProfileMutation.isPending ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Security & Password</CardTitle>
          <CardDescription>
            Update your portal login passcode.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Current Password</Label>
            <Input
              type="password"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label>New Password</Label>
            <Input
              type="password"
              value={passwords.newPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, newPassword: e.target.value }))
              }
            />
          </div>
          <Button
            variant="outline"
            onClick={() => changePasswordMutation.mutate()}
            disabled={
              changePasswordMutation.isPending ||
              !passwords.currentPassword ||
              passwords.newPassword.length < 6
            }
          >
            {changePasswordMutation.isPending
              ? 'Updating...'
              : 'Change Password'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
