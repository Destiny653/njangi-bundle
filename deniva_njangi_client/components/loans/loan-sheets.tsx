'use client';

import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

interface MemberOption {
  id: string;
  alias?: string | null;
  user?: { name?: string | null } | null;
}

interface FundOption {
  id: string;
  name: string;
}

interface LoanPreviewResult {
  principalAmount: string;
  totalInterest: string;
  totalFees: string;
  totalAmount: string;
  installmentAmount: string;
  schedule: Array<{
    installmentNumber: number;
    dueDate: string;
    principalAmount: string;
    interestAmount: string;
    feeAmount: string;
    totalAmount: string;
    closingPrincipal: string;
  }>;
}

export function NewLoanSheet({
  open,
  onOpenChange,
  members,
  funds,
  products,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: MemberOption[];
  funds: FundOption[];
  products: Record<string, unknown>[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    memberId: '',
    fundId: '',
    productId: '',
    principalAmount: '100000',
    interestMethod: 'flat_rate',
    interestRate: '5',
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    numberOfInstallments: '6',
    purpose: '',
  });
  const [preview, setPreview] = useState<LoanPreviewResult | null>(null);

  const previewMutation = useMutation({
    mutationFn: () =>
      enterpriseService.previewLoan({
        principalAmount: Number(form.principalAmount) || 0,
        interestMethod: form.interestMethod,
        interestRate: Number(form.interestRate) || 0,
        ratePeriod: form.ratePeriod,
        repaymentFrequency: form.repaymentFrequency,
        numberOfInstallments: Number(form.numberOfInstallments) || 1,
      }),
    onSuccess: (res) => {
      setPreview(res as unknown as LoanPreviewResult);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Unable to preview schedule');
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      enterpriseService.applyForLoan({
        memberId: form.memberId,
        fundId: form.fundId,
        productId: form.productId || undefined,
        principalAmount: Number(form.principalAmount),
        interestMethod: form.interestMethod,
        interestRate: Number(form.interestRate),
        ratePeriod: form.ratePeriod,
        repaymentFrequency: form.repaymentFrequency,
        numberOfInstallments: Number(form.numberOfInstallments),
        purpose: form.purpose || undefined,
      }),
    onSuccess: () => {
      toast.success('Loan application submitted');
      qc.invalidateQueries({ queryKey: ['loans'] });
      qc.invalidateQueries({ queryKey: ['loan-monitoring'] });
      setPreview(null);
      onOpenChange(false);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to submit loan application');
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
      fundId: prod.fundId ? String(prod.fundId) : p.fundId,
      interestMethod: String(prod.interestMethod || p.interestMethod),
      interestRate: String(prod.interestRate ?? p.interestRate),
      ratePeriod: String(prod.ratePeriod || p.ratePeriod),
      repaymentFrequency: String(prod.repaymentFrequency || p.repaymentFrequency),
    }));
    setPreview(null);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto p-6 sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>New Loan Application</SheetTitle>
          <SheetDescription>
            Configure loan terms, preview the exact repayment schedule, and submit for approval.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Member</Label>
              <Select
                value={form.memberId}
                onValueChange={(val) => setForm((p) => ({ ...p, memberId: val }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select member" />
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

            <div className="space-y-2">
              <Label>Loan Product (Optional)</Label>
              <Select
                value={form.productId || 'custom'}
                onValueChange={(val) =>
                  handleSelectProduct(val === 'custom' ? '' : val)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Custom terms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Terms</SelectItem>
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
                value={form.fundId}
                onValueChange={(val) => setForm((p) => ({ ...p, fundId: val }))}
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
              <Label>Interest Method</Label>
              <Select
                value={form.interestMethod}
                onValueChange={(val) => {
                  setForm((p) => ({ ...p, interestMethod: val }));
                  setPreview(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="flat_rate">Flat Rate</SelectItem>
                  <SelectItem value="reducing_balance">Reducing Balance</SelectItem>
                  <SelectItem value="declining_balance">Declining Balance</SelectItem>
                  <SelectItem value="simple">Simple Interest</SelectItem>
                  <SelectItem value="compound">Compound Interest</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Interest Rate (%)</Label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={form.interestRate}
                onChange={(e) => {
                  setForm((p) => ({ ...p, interestRate: e.target.value }));
                  setPreview(null);
                }}
              />
            </div>

            <div className="space-y-2">
              <Label>Rate Period</Label>
              <Select
                value={form.ratePeriod}
                onValueChange={(val) => {
                  setForm((p) => ({ ...p, ratePeriod: val }));
                  setPreview(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Per Month</SelectItem>
                  <SelectItem value="annual">Per Annum</SelectItem>
                  <SelectItem value="weekly">Per Week</SelectItem>
                  <SelectItem value="total">Flat Total</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Repayment Frequency</Label>
              <Select
                value={form.repaymentFrequency}
                onValueChange={(val) => {
                  setForm((p) => ({ ...p, repaymentFrequency: val }));
                  setPreview(null);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="bi_weekly">Bi-Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Installments</Label>
              <Input
                type="number"
                min="1"
                max="120"
                value={form.numberOfInstallments}
                onChange={(e) => {
                  setForm((p) => ({ ...p, numberOfInstallments: e.target.value }));
                  setPreview(null);
                }}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Purpose</Label>
              <Textarea
                rows={2}
                placeholder="Working capital, school fees, agriculture..."
                value={form.purpose}
                onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => previewMutation.mutate()}
              disabled={previewMutation.isPending || !form.principalAmount}
            >
              {previewMutation.isPending ? 'Calculating...' : 'Preview Schedule'}
            </Button>
          </div>

          {preview && (
            <div className="space-y-3 rounded-lg border bg-zinc-50 p-4">
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-xs text-zinc-500">Principal</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(preview.principalAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total Interest</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(preview.totalInterest)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Installment</p>
                  <p className="font-semibold tabular-nums">
                    {formatCurrency(preview.installmentAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Total Payable</p>
                  <p className="font-semibold text-[#542177] tabular-nums">
                    {formatCurrency(preview.totalAmount)}
                  </p>
                </div>
              </div>

              <div className="max-h-56 overflow-auto rounded border bg-white">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Principal</TableHead>
                      <TableHead className="text-right">Interest</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.schedule.map((row) => (
                      <TableRow key={row.installmentNumber}>
                        <TableCell>{row.installmentNumber}</TableCell>
                        <TableCell className="text-xs">
                          {format(new Date(row.dueDate), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatCurrency(row.principalAmount)}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatCurrency(row.interestAmount)}
                        </TableCell>
                        <TableCell className="text-right text-xs font-medium tabular-nums">
                          {formatCurrency(row.totalAmount)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={
              createMutation.isPending ||
              !form.memberId ||
              !form.fundId ||
              Number(form.principalAmount) <= 0
            }
          >
            {createMutation.isPending ? 'Submitting...' : 'Submit Loan Application'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function NewLoanProductSheet({
  open,
  onOpenChange,
  funds,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  funds: FundOption[];
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: '',
    category: 'personal',
    fundId: '',
    interestMethod: 'reducing_balance',
    interestRate: '4',
    ratePeriod: 'monthly',
    repaymentFrequency: 'monthly',
    minAmount: '10000',
    maxAmount: '2000000',
    maxDurationInstallments: '12',
    latePenaltyPercent: '2',
    requiredGuarantors: '1',
  });

  const mutation = useMutation({
    mutationFn: () =>
      enterpriseService.createLoanProduct({
        name: form.name,
        category: form.category,
        fundId: form.fundId || undefined,
        interestMethod: form.interestMethod,
        interestRate: Number(form.interestRate),
        ratePeriod: form.ratePeriod,
        repaymentFrequency: form.repaymentFrequency,
        minAmount: Number(form.minAmount),
        maxAmount: Number(form.maxAmount),
        maxDurationInstallments: Number(form.maxDurationInstallments),
        latePenaltyPercent: Number(form.latePenaltyPercent),
        requiredGuarantors: Number(form.requiredGuarantors),
      }),
    onSuccess: () => {
      toast.success('Loan product created');
      qc.invalidateQueries({ queryKey: ['loan-products'] });
      onOpenChange(false);
      setForm((p) => ({ ...p, name: '' }));
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to create loan product');
    },
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto p-6 sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Create Loan Product</SheetTitle>
          <SheetDescription>
            Define reusable interest rules, limits, and guarantor requirements.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Product Name</Label>
            <Input
              placeholder="e.g., Short-Term Business Loan"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Interest Method</Label>
              <Select
                value={form.interestMethod}
                onValueChange={(v) => setForm((p) => ({ ...p, interestMethod: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="flat_rate">Flat Rate</SelectItem>
                  <SelectItem value="reducing_balance">Reducing Balance</SelectItem>
                  <SelectItem value="declining_balance">Declining Balance</SelectItem>
                  <SelectItem value="simple">Simple Interest</SelectItem>
                  <SelectItem value="compound">Compound Interest</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Rate (%)</Label>
              <Input
                type="number"
                step="0.1"
                value={form.interestRate}
                onChange={(e) => setForm((p) => ({ ...p, interestRate: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Rate Period</Label>
              <Select
                value={form.ratePeriod}
                onValueChange={(v) => setForm((p) => ({ ...p, ratePeriod: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="annual">Annual</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="total">Total</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select
                value={form.repaymentFrequency}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, repaymentFrequency: v }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="bi_weekly">Bi-Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Min Amount</Label>
              <Input
                type="number"
                value={form.minAmount}
                onChange={(e) => setForm((p) => ({ ...p, minAmount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Amount</Label>
              <Input
                type="number"
                value={form.maxAmount}
                onChange={(e) => setForm((p) => ({ ...p, maxAmount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Installments</Label>
              <Input
                type="number"
                value={form.maxDurationInstallments}
                onChange={(e) =>
                  setForm((p) => ({ ...p, maxDurationInstallments: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Late Penalty (%)</Label>
              <Input
                type="number"
                step="0.1"
                value={form.latePenaltyPercent}
                onChange={(e) =>
                  setForm((p) => ({ ...p, latePenaltyPercent: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Default Fund (Optional)</Label>
            <Select
              value={form.fundId || 'none'}
              onValueChange={(v) =>
                setForm((p) => ({ ...p, fundId: v === 'none' ? '' : v }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Any fund" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Any fund</SelectItem>
                {funds.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending || !form.name.trim()}
          >
            {mutation.isPending ? 'Creating...' : 'Create Product'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function LoanMonitoringPanel({
  monitoring,
  isLoading,
}: {
  monitoring?: Record<string, unknown>;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-zinc-500">
          Loading portfolio monitoring metrics...
        </CardContent>
      </Card>
    );
  }

  const buckets = (monitoring?.agingBuckets as Record<string, string>) || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Disbursed</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(String(monitoring?.totalDisbursed || 0))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Outstanding</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(String(monitoring?.totalOutstanding || 0))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Recovery Rate</CardDescription>
            <CardTitle className="text-2xl text-emerald-700 tabular-nums">
              {String(monitoring?.recoveryRatePercent ?? 100)}%
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>PAR &gt; 30 Days</CardDescription>
            <CardTitle className="text-2xl text-amber-700 tabular-nums">
              {String(monitoring?.par30Percent ?? 0)}%
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Overdue Aging Buckets</CardTitle>
          <CardDescription>
            Active Loans: {String(monitoring?.activeLoans ?? 0)} · Overdue Loans:{' '}
            {String(monitoring?.overdueLoans ?? 0)} · Repaid:{' '}
            {String(monitoring?.repaidLoans ?? 0)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bucket</TableHead>
                <TableHead className="text-right">Outstanding Exposure</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ['1 - 7 Days Past Due', buckets.days1to7 || '0'],
                ['8 - 30 Days Past Due', buckets.days8to30 || '0'],
                ['31 - 60 Days Past Due (PAR 30+)', buckets.days31to60 || '0'],
                ['61 - 90 Days Past Due', buckets.days61to90 || '0'],
                ['90+ Days Past Due', buckets.days90Plus || '0'],
              ].map(([label, val]) => (
                <TableRow key={label}>
                  <TableCell className="font-medium">{label}</TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatCurrency(val)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
