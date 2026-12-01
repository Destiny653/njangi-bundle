'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformService, SubscriptionPlan } from '@/services/platform.service';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

export default function PlatformSubscriptionsPage() {
  const qc = useQueryClient();
  const [openPlanSheet, setOpenPlanSheet] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    monthlyPrice: '25000',
    annualPrice: '250000',
    maxMembers: '200',
    maxFunds: '10',
  });

  const { data: plans = [], isLoading: loadingPlans } = useQuery({
    queryKey: ['platform-plans'],
    queryFn: platformService.listPlans,
  });

  const { data: subscriptions = [], isLoading: loadingSubs } = useQuery({
    queryKey: ['platform-subscriptions'],
    queryFn: platformService.listSubscriptions,
  });

  const upsertMutation = useMutation({
    mutationFn: () =>
      platformService.upsertPlan({
        code: form.code.trim().toLowerCase(),
        name: form.name.trim(),
        description: form.description.trim(),
        monthlyPrice: form.monthlyPrice,
        annualPrice: form.annualPrice,
        maxMembers: Number(form.maxMembers) || 100,
        maxFunds: Number(form.maxFunds) || 5,
        isActive: true,
      }),
    onSuccess: () => {
      toast.success('Subscription plan saved');
      qc.invalidateQueries({ queryKey: ['platform-plans'] });
      setOpenPlanSheet(false);
    },
    onError: () => toast.error('Failed to save plan'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscriptions & Plans"
        subtitle="Configure SaaS pricing tiers and monitor cooperative subscriptions."
        actions={
          <Button onClick={() => setOpenPlanSheet(true)}>
            Create / Update Plan
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loadingPlans
          ? [1, 2, 3, 4].map((i) => (
              <Card key={i} className="h-44 animate-pulse border shadow-none" />
            ))
          : plans.map((plan: SubscriptionPlan) => (
              <Card key={plan.id} className="border shadow-none">
                <CardHeader className="pb-2">
                  <CardDescription className="font-mono text-xs uppercase">
                    {plan.code}
                  </CardDescription>
                  <CardTitle className="text-lg">{plan.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p className="font-mono text-xl font-bold tabular-nums">
                    {formatCurrency(plan.monthlyPrice)}
                    <span className="text-muted-foreground text-xs font-normal">
                      {' '}
                      / mo
                    </span>
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Up to {plan.maxMembers} members · {plan.maxFunds} funds
                  </p>
                  <p className="text-xs text-zinc-600">{plan.description}</p>
                </CardContent>
              </Card>
            ))}
      </div>

      <Card className="border shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Organization Subscriptions</CardTitle>
          <CardDescription>
            Active and trialing tenant plan assignments
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Billing Cycle</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Monthly Fee</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingSubs ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-sm">
                    Loading subscriptions...
                  </TableCell>
                </TableRow>
              ) : subscriptions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-sm">
                    No subscriptions assigned yet.
                  </TableCell>
                </TableRow>
              ) : (
                subscriptions.map((sub) => (
                  <TableRow key={String(sub.id)}>
                    <TableCell>
                      <div className="font-medium">
                        {String(sub.organisationName || sub.organisationId)}
                      </div>
                      <div className="text-muted-foreground font-mono text-xs">
                        {String(sub.organisationSlug || '')}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {String(sub.planName || sub.planCode)}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(sub.billingCycle || 'monthly')}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(sub.status || 'active')}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatCurrency(Number(sub.monthlyPrice || 0))}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={openPlanSheet} onOpenChange={setOpenPlanSheet}>
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Create or Update Plan</SheetTitle>
            <SheetDescription>
              Plans apply immediately across organization subscription assignments.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="plan-code">Plan Code</Label>
              <Input
                id="plan-code"
                placeholder="professional"
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-name">Plan Name</Label>
              <Input
                id="plan-name"
                placeholder="Professional Cooperative"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="plan-monthly">Monthly Price (XAF)</Label>
                <Input
                  id="plan-monthly"
                  type="number"
                  value={form.monthlyPrice}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, monthlyPrice: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-annual">Annual Price (XAF)</Label>
                <Input
                  id="plan-annual"
                  type="number"
                  value={form.annualPrice}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, annualPrice: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="plan-members">Max Members</Label>
                <Input
                  id="plan-members"
                  type="number"
                  value={form.maxMembers}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxMembers: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="plan-funds">Max Funds</Label>
                <Input
                  id="plan-funds"
                  type="number"
                  value={form.maxFunds}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxFunds: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="plan-desc">Description</Label>
              <Input
                id="plan-desc"
                value={form.description}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
              />
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setOpenPlanSheet(false)}>
              Cancel
            </Button>
            <Button
              disabled={upsertMutation.isPending || !form.code || !form.name}
              onClick={() => upsertMutation.mutate()}
            >
              {upsertMutation.isPending ? 'Saving...' : 'Save Plan'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
