'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { platformService, PlatformOrganisationItem } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function PlatformOrganizationsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrg, setSelectedOrg] = useState<PlatformOrganisationItem | null>(null);
  const [nextStatus, setNextStatus] = useState('active');
  const [reason, setReason] = useState('');
  const [planCode, setPlanCode] = useState('professional');

  const { data: orgsRes, isLoading } = useQuery({
    queryKey: ['platform-orgs', search, statusFilter],
    queryFn: () =>
      platformService.listOrganisations({
        search: search || undefined,
        accessStatus: statusFilter === 'all' ? undefined : statusFilter,
        limit: 50,
      }),
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['platform-plans'],
    queryFn: platformService.listPlans,
  });

  const accessMutation = useMutation({
    mutationFn: (vars: { id: string; accessStatus: string; reason?: string }) =>
      platformService.updateOrgAccess(vars.id, {
        accessStatus: vars.accessStatus,
        reason: vars.reason,
      }),
    onSuccess: () => {
      toast.success('Organization access status updated');
      qc.invalidateQueries({ queryKey: ['platform-orgs'] });
      qc.invalidateQueries({ queryKey: ['platform-overview'] });
      setSelectedOrg(null);
    },
    onError: () => toast.error('Failed to update organization access'),
  });

  const planMutation = useMutation({
    mutationFn: (vars: { orgId: string; planCode: string }) =>
      platformService.assignSubscription(vars.orgId, {
        planCode: vars.planCode,
        billingCycle: 'monthly',
        status: 'active',
      }),
    onSuccess: () => {
      toast.success('Subscription plan updated');
      qc.invalidateQueries({ queryKey: ['platform-subscriptions'] });
    },
    onError: () => toast.error('Failed to assign subscription plan'),
  });

  const organisations = orgsRes?.data || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizations"
        subtitle="Approve, monitor, restrict, suspend, or assign SaaS plans to tenant cooperatives."
      />

      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Search organization name or slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="restricted">Restricted</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Members</TableHead>
                <TableHead className="text-right">Loans</TableHead>
                <TableHead className="text-right">Txns</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Manage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-sm">
                    Loading organizations...
                  </TableCell>
                </TableRow>
              ) : organisations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-sm">
                    No matching organizations found.
                  </TableCell>
                </TableRow>
              ) : (
                organisations.map((org) => (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="font-medium">{org.name}</div>
                      <div className="text-muted-foreground font-mono text-xs">
                        {org.slug} · {org.currency}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-600">
                      {org.category}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {org.memberCount}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {org.loanCount}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {org.transactionCount}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`text-xs font-medium capitalize ${
                          org.accessStatus === 'active'
                            ? 'text-emerald-700'
                            : org.accessStatus === 'restricted'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {org.accessStatus}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs tabular-nums">
                      {format(new Date(org.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedOrg(org);
                          setNextStatus(org.accessStatus);
                          setReason(org.accessReason || '');
                        }}
                      >
                        Manage
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={Boolean(selectedOrg)} onOpenChange={(o) => !o && setSelectedOrg(null)}>
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{selectedOrg?.name}</SheetTitle>
            <SheetDescription>
              Slug: {selectedOrg?.slug} · Manage access status and subscription tier
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-3 border-b pb-4">
              <Label htmlFor="org-access-status">Access Status</Label>
              <Select value={nextStatus} onValueChange={setNextStatus}>
                <SelectTrigger id="org-access-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active (Full Access)</SelectItem>
                  <SelectItem value="restricted">Restricted (Read-Only)</SelectItem>
                  <SelectItem value="suspended">Suspended (Blocked)</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
              <Label htmlFor="org-access-reason">Reason / Audit Note</Label>
              <Textarea
                id="org-access-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for governance action..."
              />
              <Button
                className="w-full"
                disabled={accessMutation.isPending}
                onClick={() =>
                  selectedOrg &&
                  accessMutation.mutate({
                    id: selectedOrg.id,
                    accessStatus: nextStatus,
                    reason: reason || undefined,
                  })
                }
              >
                {accessMutation.isPending ? 'Updating...' : 'Update Access Status'}
              </Button>
            </div>

            <div className="space-y-3">
              <Label htmlFor="org-plan-code">Assign Subscription Plan</Label>
              <Select value={planCode} onValueChange={setPlanCode}>
                <SelectTrigger id="org-plan-code">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.name} ({p.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="w-full"
                disabled={planMutation.isPending}
                onClick={() =>
                  selectedOrg &&
                  planMutation.mutate({ orgId: selectedOrg.id, planCode })
                }
              >
                {planMutation.isPending ? 'Assigning...' : 'Assign Plan'}
              </Button>
            </div>
          </div>

          <SheetFooter>
            <Button variant="ghost" onClick={() => setSelectedOrg(null)}>
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
