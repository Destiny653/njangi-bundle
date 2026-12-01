'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { useFunds } from '@/hooks/use-funds';
import { useOrg } from '@/contexts/org-context';
import { useMembers } from '@/hooks/use-members';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

export default function NjangiPage() {
  const qc = useQueryClient();
  const { organisation } = useOrg();
  const { useAllFunds } = useFunds();
  const { data: fundsData = [] } = useAllFunds(organisation?.id || '');
  const funds = Array.isArray(fundsData) ? fundsData : [];
  const { useAllMembers } = useMembers();
  const { data: membersRes } = useAllMembers(1, 100);
  const members = membersRes?.data || [];

  const [selectedCycleId, setSelectedCycleId] = useState<string>('');
  const [openCreate, setOpenCreate] = useState(false);
  const [cycleForm, setCycleForm] = useState({
    name: '',
    fundId: '',
    contributionAmount: '10000',
    frequency: 'weekly',
    startDate: new Date().toISOString().slice(0, 10),
  });
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);

  const { data: cycles = [], isLoading } = useQuery({
    queryKey: ['njangi-cycles'],
    queryFn: () => enterpriseService.listNjangiCycles(),
  });

  const activeCycleId = selectedCycleId || String(cycles[0]?.id || '');

  const { data: cycleDetail } = useQuery({
    queryKey: ['njangi-cycle-detail', activeCycleId],
    queryFn: () => enterpriseService.getNjangiCycleDetail(activeCycleId),
    enabled: Boolean(activeCycleId),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      enterpriseService.createNjangiCycle({
        name: cycleForm.name,
        fundId: cycleForm.fundId,
        contributionAmount: Number(cycleForm.contributionAmount),
        frequency: cycleForm.frequency,
        startDate: cycleForm.startDate,
        participantMemberIds: selectedParticipants,
      }),
    onSuccess: (created) => {
      toast.success('Njangi cycle created with rotating schedule');
      qc.invalidateQueries({ queryKey: ['njangi-cycles'] });
      if (created?.id) setSelectedCycleId(String(created.id));
      setOpenCreate(false);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Failed to create Njangi cycle');
    },
  });

  const payoutMutation = useMutation({
    mutationFn: (sessionId: string) =>
      enterpriseService.payoutNjangiSession(sessionId, { channel: 'physical_cash' }),
    onSuccess: () => {
      toast.success('Beneficiary payout recorded & posted to ledger');
      qc.invalidateQueries({ queryKey: ['njangi-cycle-detail', activeCycleId] });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Payout failed');
    },
  });

  const contributeMutation = useMutation({
    mutationFn: (vars: { sessionId: string; memberId: string; amount: number }) =>
      enterpriseService.contributeNjangiSession(vars.sessionId, {
        memberId: vars.memberId,
        amount: vars.amount,
        channel: 'physical_cash',
      }),
    onSuccess: () => {
      toast.success('Njangi contribution recorded');
      qc.invalidateQueries({ queryKey: ['njangi-cycle-detail', activeCycleId] });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Contribution failed');
    },
  });

  const sessions = (cycleDetail?.sessions as Record<string, unknown>[]) || [];
  const participants = (cycleDetail?.participants as Record<string, unknown>[]) || [];
  const obligations = (cycleDetail?.obligations as Record<string, unknown>[]) || [];

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Njangi / ROSCA Cycles"
        subtitle="Manage rotating contribution cycles, beneficiary rotation schedules, obligations, and pot payouts."
        actions={
          <Button
            onClick={() => {
              setSelectedParticipants(members.slice(0, 8).map((m) => m.id));
              setCycleForm((p) => ({
                ...p,
                fundId: p.fundId || funds[0]?.id || '',
              }));
              setOpenCreate(true);
            }}
          >
            New Njangi Cycle
          </Button>
        }
      />

      {cycles.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {cycles.map((c) => {
            const isSel = String(c.id) === activeCycleId;
            return (
              <Button
                key={String(c.id)}
                size="sm"
                variant={isSel ? 'default' : 'outline'}
                onClick={() => setSelectedCycleId(String(c.id))}
              >
                {String(c.name)}
              </Button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        <Card className="h-48 animate-pulse border shadow-none" />
      ) : cycles.length === 0 ? (
        <Card className="border p-8 text-center text-sm shadow-none">
          No Njangi cycles configured yet. Create your first rotating cycle.
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Card className="border shadow-none">
              <CardHeader className="pb-2">
                <CardDescription>Contribution / Slot</CardDescription>
                <CardTitle className="font-mono text-xl tabular-nums">
                  {formatCurrency(Number(cycleDetail?.contributionAmount || 0))}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="border shadow-none">
              <CardHeader className="pb-2">
                <CardDescription>Participants</CardDescription>
                <CardTitle className="font-mono text-xl tabular-nums">
                  {participants.length}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="border shadow-none">
              <CardHeader className="pb-2">
                <CardDescription>Expected Pot / Session</CardDescription>
                <CardTitle className="font-mono text-xl tabular-nums">
                  {formatCurrency(
                    Number(cycleDetail?.contributionAmount || 0) * participants.length,
                  )}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="border shadow-none">
              <CardHeader className="pb-2">
                <CardDescription>Cadence & Status</CardDescription>
                <CardTitle className="text-xl capitalize">
                  {String(cycleDetail?.frequency || 'weekly')} ·{' '}
                  {String(cycleDetail?.status || 'active')}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card className="border shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Rotation Sessions & Payouts</CardTitle>
              <CardDescription>
                Ordered sessions and beneficiary disbursement status
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Session</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Beneficiary</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((s) => (
                    <TableRow key={String(s.id)}>
                      <TableCell className="font-mono text-xs">
                        {String(s.code)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {s.date ? format(new Date(String(s.date)), 'MMM d, yyyy') : '—'}
                      </TableCell>
                      <TableCell className="font-medium">
                        {String(s.beneficiaryName || s.beneficiaryId || 'Unassigned')}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(s.status || 'scheduled')}
                      </TableCell>
                      <TableCell className="text-right">
                        {Boolean(s.status !== 'completed' && s.beneficiaryId) && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={payoutMutation.isPending}
                            onClick={() => payoutMutation.mutate(String(s.id))}
                          >
                            Confirm Payout
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="border shadow-none">
            <CardHeader>
              <CardTitle className="text-base">Member Contribution Obligations</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Session</TableHead>
                    <TableHead className="text-right">Expected</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {obligations.slice(0, 24).map((ob) => (
                    <TableRow key={String(ob.id)}>
                      <TableCell className="font-medium">
                        {String(ob.memberName || ob.memberId)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {String(ob.sessionCode || ob.sessionId)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(ob.expectedAmount || 0))}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {formatCurrency(Number(ob.paidAmount || 0))}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(ob.status || 'pending')}
                      </TableCell>
                      <TableCell className="text-right">
                        {ob.status !== 'paid' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={contributeMutation.isPending}
                            onClick={() =>
                              contributeMutation.mutate({
                                sessionId: String(ob.sessionId),
                                memberId: String(ob.memberId),
                                amount:
                                  Number(ob.expectedAmount || 0) -
                                  Number(ob.paidAmount || 0),
                              })
                            }
                          >
                            Record Full
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      <Sheet open={openCreate} onOpenChange={setOpenCreate}>
        <SheetContent className="overflow-y-auto p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Create Rotating Njangi Cycle</SheetTitle>
            <SheetDescription>
              Generates ordered sessions and contribution obligations automatically.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="nj-name">Cycle Name</Label>
              <Input
                id="nj-name"
                placeholder="Cycle 2026 — Weekly Njangi"
                value={cycleForm.name}
                onChange={(e) => setCycleForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Fund</Label>
              <Select
                value={cycleForm.fundId}
                onValueChange={(v) => setCycleForm((p) => ({ ...p, fundId: v }))}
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="nj-amt">Contribution / Slot</Label>
                <Input
                  id="nj-amt"
                  type="number"
                  value={cycleForm.contributionAmount}
                  onChange={(e) =>
                    setCycleForm((p) => ({ ...p, contributionAmount: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Frequency</Label>
                <Select
                  value={cycleForm.frequency}
                  onValueChange={(v) => setCycleForm((p) => ({ ...p, frequency: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Biweekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nj-start">Start Date</Label>
              <Input
                id="nj-start"
                type="date"
                value={cycleForm.startDate}
                onChange={(e) =>
                  setCycleForm((p) => ({ ...p, startDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Participants ({selectedParticipants.length} selected)</Label>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2 text-xs">
                {members.map((m) => {
                  const checked = selectedParticipants.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center gap-2 py-1"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedParticipants((prev) =>
                            checked
                              ? prev.filter((id) => id !== m.id)
                              : [...prev, m.id],
                          )
                        }
                      />
                      <span>{m.user?.name || m.alias || m.id}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setOpenCreate(false)}>
              Cancel
            </Button>
            <Button
              disabled={
                !cycleForm.name ||
                !cycleForm.fundId ||
                selectedParticipants.length < 2 ||
                createMutation.isPending
              }
              onClick={() => createMutation.mutate()}
            >
              Create Cycle
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
