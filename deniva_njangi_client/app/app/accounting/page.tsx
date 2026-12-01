'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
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

export default function AccountingPage() {
  const qc = useQueryClient();
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [sheetMode, setSheetMode] = useState<'journal' | 'coa' | 'period' | null>(null);
  const [journalForm, setJournalForm] = useState({
    description: '',
    debitAccountId: '',
    creditAccountId: '',
    amount: '',
  });
  const [coaForm, setCoaForm] = useState({
    code: '',
    name: '',
    category: 'expense',
    subType: 'operating_expense',
  });
  const [periodForm, setPeriodForm] = useState({
    name: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
  });

  const { data: coa = [] } = useQuery({
    queryKey: ['accounting-coa'],
    queryFn: enterpriseService.getChartOfAccounts,
  });
  const { data: trialBalance } = useQuery({
    queryKey: ['accounting-tb'],
    queryFn: enterpriseService.getTrialBalance,
  });
  const { data: journalsRes } = useQuery({
    queryKey: ['accounting-journals'],
    queryFn: () => enterpriseService.listJournals(1, 50),
  });
  const { data: ledger = [] } = useQuery({
    queryKey: ['accounting-gl', selectedAccountId],
    queryFn: () =>
      enterpriseService.getGeneralLedger(
        selectedAccountId === 'all' ? undefined : selectedAccountId,
      ),
  });
  const { data: periods = [] } = useQuery({
    queryKey: ['accounting-periods'],
    queryFn: enterpriseService.listPeriods,
  });

  const postJournalMutation = useMutation({
    mutationFn: () =>
      enterpriseService.postManualJournal({
        description: journalForm.description,
        lines: [
          {
            accountId: journalForm.debitAccountId,
            debit: Number(journalForm.amount),
            credit: 0,
            description: journalForm.description,
          },
          {
            accountId: journalForm.creditAccountId,
            debit: 0,
            credit: Number(journalForm.amount),
            description: journalForm.description,
          },
        ],
      }),
    onSuccess: () => {
      toast.success('Balanced journal entry posted');
      qc.invalidateQueries({ queryKey: ['accounting-journals'] });
      qc.invalidateQueries({ queryKey: ['accounting-tb'] });
      qc.invalidateQueries({ queryKey: ['accounting-gl'] });
      setSheetMode(null);
    },
    onError: () => toast.error('Failed to post journal entry'),
  });

  const reverseMutation = useMutation({
    mutationFn: (id: string) =>
      enterpriseService.reverseJournal(id, 'Administrative reversal'),
    onSuccess: () => {
      toast.success('Reversal journal entry posted');
      qc.invalidateQueries({ queryKey: ['accounting-journals'] });
      qc.invalidateQueries({ queryKey: ['accounting-tb'] });
    },
    onError: () => toast.error('Failed to reverse journal'),
  });

  const createCoaMutation = useMutation({
    mutationFn: () => enterpriseService.createGlAccount(coaForm),
    onSuccess: () => {
      toast.success('GL Account created');
      qc.invalidateQueries({ queryKey: ['accounting-coa'] });
      setSheetMode(null);
    },
    onError: () => toast.error('Failed to create GL account'),
  });

  const createPeriodMutation = useMutation({
    mutationFn: () =>
      enterpriseService.createPeriod({ ...periodForm, periodType: 'monthly' }),
    onSuccess: () => {
      toast.success('Financial period opened');
      qc.invalidateQueries({ queryKey: ['accounting-periods'] });
      setSheetMode(null);
    },
    onError: () => toast.error('Failed to create period'),
  });

  const closePeriodMutation = useMutation({
    mutationFn: (id: string) => enterpriseService.closePeriod(id),
    onSuccess: () => {
      toast.success('Financial period closed');
      qc.invalidateQueries({ queryKey: ['accounting-periods'] });
    },
  });

  const reopenPeriodMutation = useMutation({
    mutationFn: (id: string) => enterpriseService.reopenPeriod(id),
    onSuccess: () => {
      toast.success('Financial period reopened');
      qc.invalidateQueries({ queryKey: ['accounting-periods'] });
    },
  });

  const tbAccounts = (trialBalance?.accounts as Record<string, unknown>[]) || [];
  const journals = (journalsRes?.data as Record<string, unknown>[]) || [];

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Double-Entry Accounting"
        subtitle="Chart of Accounts, posted journals, General Ledger, Trial Balance, and fiscal periods."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => setSheetMode('coa')}>
              Add GL Account
            </Button>
            <Button variant="outline" onClick={() => setSheetMode('period')}>
              Open Period
            </Button>
            <Button onClick={() => setSheetMode('journal')}>
              Post Manual Journal
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Total Debits</CardDescription>
            <CardTitle className="font-mono text-xl tabular-nums">
              {formatCurrency(Number(trialBalance?.totalDebits || 0))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Total Credits</CardDescription>
            <CardTitle className="font-mono text-xl tabular-nums">
              {formatCurrency(Number(trialBalance?.totalCredits || 0))}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Trial Balance Parity</CardDescription>
            <CardTitle
              className={`text-xl ${
                trialBalance?.isBalanced ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {trialBalance?.isBalanced ? 'Balanced (Debits = Credits)' : 'Out of Balance'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="trial-balance">
        <TabsList>
          <TabsTrigger value="trial-balance">Trial Balance</TabsTrigger>
          <TabsTrigger value="journals">Journal Entries</TabsTrigger>
          <TabsTrigger value="gl">General Ledger</TabsTrigger>
          <TabsTrigger value="coa">Chart of Accounts</TabsTrigger>
          <TabsTrigger value="periods">Financial Periods</TabsTrigger>
        </TabsList>

        <TabsContent value="trial-balance" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Net Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tbAccounts.map((a) => (
                    <TableRow key={String(a.accountId || a.code)}>
                      <TableCell className="font-mono text-xs">{String(a.code)}</TableCell>
                      <TableCell className="font-medium">{String(a.name)}</TableCell>
                      <TableCell className="capitalize">{String(a.category)}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(a.totalDebit || 0))}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(a.totalCredit || 0))}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold tabular-nums">
                        {formatCurrency(Number(a.netBalance || 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="journals" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Entry #</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {journals.map((j) => (
                    <TableRow key={String(j.id)}>
                      <TableCell className="font-mono text-xs">
                        {String(j.entryNumber)}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(j.sourceType || '').replaceAll('_', ' ')}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs">
                        {String(j.description)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {j.transactionDate
                          ? format(new Date(String(j.transactionDate)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                      <TableCell className="capitalize">{String(j.status)}</TableCell>
                      <TableCell className="text-right">
                        {j.status === 'posted' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={reverseMutation.isPending}
                            onClick={() => reverseMutation.mutate(String(j.id))}
                          >
                            Reverse
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gl" className="mt-4 space-y-4">
          <div className="flex items-center gap-3">
            <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder="Filter by GL account" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Accounts</SelectItem>
                {coa.map((acc) => (
                  <SelectItem key={String(acc.id)} value={String(acc.id)}>
                    {String(acc.code)} · {String(acc.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Entry #</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Debit</TableHead>
                    <TableHead className="text-right">Credit</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {ledger.map((row, idx) => (
                    <TableRow key={String(row.id || idx)}>
                      <TableCell className="font-mono text-xs">
                        {String(row.entryNumber || '—')}
                      </TableCell>
                      <TableCell className="font-medium">
                        {String(row.accountCode || '')} {String(row.accountName || '')}
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs">
                        {String(row.description || row.journalDescription || '—')}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(row.debit || 0))}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(row.credit || 0))}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums">
                        {row.transactionDate
                          ? format(new Date(String(row.transactionDate)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coa" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Sub-Type</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coa.map((acc) => (
                    <TableRow key={String(acc.id)}>
                      <TableCell className="font-mono text-xs">{String(acc.code)}</TableCell>
                      <TableCell className="font-medium">{String(acc.name)}</TableCell>
                      <TableCell className="capitalize">{String(acc.category)}</TableCell>
                      <TableCell className="capitalize">
                        {String(acc.subType || '').replaceAll('_', ' ')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="periods" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>Range</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {periods.map((p) => (
                    <TableRow key={String(p.id)}>
                      <TableCell className="font-medium">{String(p.name)}</TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {p.startDate ? format(new Date(String(p.startDate)), 'MMM d, yyyy') : ''} –{' '}
                        {p.endDate ? format(new Date(String(p.endDate)), 'MMM d, yyyy') : ''}
                      </TableCell>
                      <TableCell className="capitalize">{String(p.status)}</TableCell>
                      <TableCell className="text-right">
                        {p.status === 'open' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => closePeriodMutation.mutate(String(p.id))}
                          >
                            Close Period
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => reopenPeriodMutation.mutate(String(p.id))}
                          >
                            Reopen Period
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Sheet open={sheetMode !== null} onOpenChange={(o) => !o && setSheetMode(null)}>
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              {sheetMode === 'journal'
                ? 'Post Manual Balanced Journal'
                : sheetMode === 'coa'
                  ? 'Add GL Account'
                  : 'Open Financial Period'}
            </SheetTitle>
            <SheetDescription>
              Debits must equal credits for balanced double-entry accounting.
            </SheetDescription>
          </SheetHeader>

          {sheetMode === 'journal' ? (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Input
                  value={journalForm.description}
                  onChange={(e) =>
                    setJournalForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Adjustment or expense memo"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Debit Account</Label>
                <Select
                  value={journalForm.debitAccountId}
                  onValueChange={(v) =>
                    setJournalForm((p) => ({ ...p, debitAccountId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select debit account" />
                  </SelectTrigger>
                  <SelectContent>
                    {coa.map((a) => (
                      <SelectItem key={String(a.id)} value={String(a.id)}>
                        {String(a.code)} · {String(a.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Credit Account</Label>
                <Select
                  value={journalForm.creditAccountId}
                  onValueChange={(v) =>
                    setJournalForm((p) => ({ ...p, creditAccountId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select credit account" />
                  </SelectTrigger>
                  <SelectContent>
                    {coa.map((a) => (
                      <SelectItem key={String(a.id)} value={String(a.id)}>
                        {String(a.code)} · {String(a.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={journalForm.amount}
                  onChange={(e) =>
                    setJournalForm((p) => ({ ...p, amount: e.target.value }))
                  }
                />
              </div>
            </div>
          ) : sheetMode === 'coa' ? (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Account Code</Label>
                <Input
                  placeholder="5200"
                  value={coaForm.code}
                  onChange={(e) => setCoaForm((p) => ({ ...p, code: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Account Name</Label>
                <Input
                  placeholder="Administrative Expenses"
                  value={coaForm.name}
                  onChange={(e) => setCoaForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select
                  value={coaForm.category}
                  onValueChange={(v) => setCoaForm((p) => ({ ...p, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="asset">Asset</SelectItem>
                    <SelectItem value="liability">Liability</SelectItem>
                    <SelectItem value="equity">Equity</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label>Period Name</Label>
                <Input
                  placeholder="Q4 2026"
                  value={periodForm.name}
                  onChange={(e) => setPeriodForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={periodForm.startDate}
                    onChange={(e) =>
                      setPeriodForm((p) => ({ ...p, startDate: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={periodForm.endDate}
                    onChange={(e) =>
                      setPeriodForm((p) => ({ ...p, endDate: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>
          )}

          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetMode(null)}>
              Cancel
            </Button>
            {sheetMode === 'journal' ? (
              <Button
                disabled={
                  !journalForm.description ||
                  !journalForm.debitAccountId ||
                  !journalForm.creditAccountId ||
                  !journalForm.amount ||
                  postJournalMutation.isPending
                }
                onClick={() => postJournalMutation.mutate()}
              >
                Post Journal
              </Button>
            ) : sheetMode === 'coa' ? (
              <Button
                disabled={!coaForm.code || !coaForm.name || createCoaMutation.isPending}
                onClick={() => createCoaMutation.mutate()}
              >
                Save Account
              </Button>
            ) : (
              <Button
                disabled={!periodForm.name || createPeriodMutation.isPending}
                onClick={() => createPeriodMutation.mutate()}
              >
                Open Period
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
