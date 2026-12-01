'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { enterpriseService } from '@/services/enterprise.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function ActivityPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: activityRes, isLoading } = useQuery({
    queryKey: ['org-activity', search],
    queryFn: () =>
      enterpriseService.listActivity({ search: search || undefined, limit: 50 }),
  });

  const { data: docs = [] } = useQuery({
    queryKey: ['org-documents'],
    queryFn: () => enterpriseService.listDocuments(),
  });

  const { data: runs = [] } = useQuery({
    queryKey: ['org-automation-runs'],
    queryFn: enterpriseService.listAutomationRuns,
  });

  const runAutomationMutation = useMutation({
    mutationFn: enterpriseService.runAutomationNow,
    onSuccess: () => {
      toast.success('Overdue checks & reminders executed');
      qc.invalidateQueries({ queryKey: ['org-automation-runs'] });
    },
  });

  const logs = (activityRes?.data as Record<string, unknown>[]) || [];

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Activity, Receipts & Automation"
        subtitle="Filterable cooperative audit timeline, cryptographic receipts, and automated check runs."
        actions={
          <Button
            variant="outline"
            disabled={runAutomationMutation.isPending}
            onClick={() => runAutomationMutation.mutate()}
          >
            {runAutomationMutation.isPending ? 'Running Checks...' : 'Run Due Checks'}
          </Button>
        }
      />

      <Tabs defaultValue="activity">
        <TabsList>
          <TabsTrigger value="activity">Audit Activity</TabsTrigger>
          <TabsTrigger value="documents">Issued Receipts & Documents</TabsTrigger>
          <TabsTrigger value="automation">Automation Runs</TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-4 space-y-4">
          <Input
            placeholder="Filter activity logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead>Entity</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center text-sm">
                        Loading activity...
                      </TableCell>
                    </TableRow>
                  ) : logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center text-sm">
                        No activity logs found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => (
                      <TableRow key={String(log.id)}>
                        <TableCell className="font-medium capitalize">
                          {String(log.eventType || '').replaceAll('_', ' ')}
                        </TableCell>
                        <TableCell className="capitalize">
                          {String(log.entityType || '—')}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-600">
                          {String(log.description)}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                          {log.createdAt
                            ? format(new Date(String(log.createdAt)), 'MMM d, yyyy HH:mm')
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document #</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Verification Hash</TableHead>
                    <TableHead className="text-right">Issued</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {docs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-sm">
                        No documents issued yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    docs.map((doc) => (
                      <TableRow key={String(doc.id)}>
                        <TableCell className="font-mono text-xs">
                          {String(doc.documentNumber)}
                        </TableCell>
                        <TableCell className="font-medium">{String(doc.title)}</TableCell>
                        <TableCell className="capitalize">
                          {String(doc.documentType || '').replaceAll('_', ' ')}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {String(doc.verificationHash || '').slice(0, 16)}...
                        </TableCell>
                        <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                          {doc.createdAt
                            ? format(new Date(String(doc.createdAt)), 'MMM d, yyyy')
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="automation" className="mt-4">
          <Card className="border shadow-none">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job Key</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Processed</TableHead>
                    <TableHead className="text-right">Started</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {runs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-24 text-center text-sm">
                        No automation runs logged yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    runs.map((r) => (
                      <TableRow key={String(r.id)}>
                        <TableCell className="font-mono text-xs">
                          {String(r.jobKey)}
                        </TableCell>
                        <TableCell className="capitalize">{String(r.status)}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {Number(r.processedCount || 0)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {r.startedAt
                            ? format(new Date(String(r.startedAt)), 'MMM d, yyyy HH:mm')
                            : '—'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
