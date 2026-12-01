'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function ApprovalsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'pending' | 'all'>('pending');

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['approvals', statusFilter],
    queryFn: () =>
      enterpriseService.listApprovals(
        statusFilter === 'pending' ? 'pending' : undefined,
      ),
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: { id: string; decision: 'approved' | 'rejected' }) =>
      enterpriseService.reviewApproval(vars.id, {
        decision: vars.decision,
        notes: vars.decision === 'approved' ? 'Approved via queue' : 'Declined via queue',
      }),
    onSuccess: (_, vars) => {
      toast.success(`Request ${vars.decision}`);
      qc.invalidateQueries({ queryKey: ['approvals'] });
      qc.invalidateQueries({ queryKey: ['report-dashboard'] });
    },
    onError: (e: unknown) => {
      const err = e as { response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || 'Approval review failed');
    },
  });

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Maker-Checker Approvals"
        subtitle="Review sensitive withdrawals, disbursements, and operational requests requiring second-person sign-off."
      />

      <Tabs
        value={statusFilter}
        onValueChange={(v) => setStatusFilter(v as 'pending' | 'all')}
      >
        <TabsList>
          <TabsTrigger value="pending">Pending Queue</TabsTrigger>
          <TabsTrigger value="all">All Requests</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="border shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action Type</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    Loading approval queue...
                  </TableCell>
                </TableRow>
              ) : approvals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    No approval requests in this view.
                  </TableCell>
                </TableRow>
              ) : (
                approvals.map((req) => (
                  <TableRow key={String(req.id)}>
                    <TableCell className="font-medium capitalize">
                      {String(req.actionType || '').replaceAll('_', ' ')}
                    </TableCell>
                    <TableCell>{String(req.requestedByName || req.requestedBy)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {req.amount ? formatCurrency(Number(req.amount)) : '—'}
                    </TableCell>
                    <TableCell className="capitalize">{String(req.status)}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs tabular-nums">
                      {req.createdAt
                        ? format(new Date(String(req.createdAt)), 'MMM d, yyyy HH:mm')
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      {req.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: String(req.id),
                                decision: 'rejected',
                              })
                            }
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                id: String(req.id),
                                decision: 'approved',
                              })
                            }
                          >
                            Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs capitalize">
                          {String(req.status)}
                        </span>
                      )}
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
