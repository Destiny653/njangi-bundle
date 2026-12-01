'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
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

export default function PlatformSupportPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState('in_progress');
  const [notes, setNotes] = useState('');

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['platform-support'],
    queryFn: platformService.listSupportTickets,
  });

  const updateMutation = useMutation({
    mutationFn: (vars: { id: string; status: string; resolutionNotes?: string }) =>
      platformService.updateSupportTicket(vars.id, {
        status: vars.status,
        resolutionNotes: vars.resolutionNotes,
      }),
    onSuccess: () => {
      toast.success('Support ticket updated');
      qc.invalidateQueries({ queryKey: ['platform-support'] });
      setSelected(null);
    },
    onError: () => toast.error('Failed to update support ticket'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support & Dispute Center"
        subtitle="Review cooperative support requests, account disputes, and escalations."
      />

      <Card className="border shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    Loading support tickets...
                  </TableCell>
                </TableRow>
              ) : tickets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    No support tickets open.
                  </TableCell>
                </TableRow>
              ) : (
                tickets.map((t) => (
                  <TableRow key={String(t.id)}>
                    <TableCell>
                      <div className="font-medium">{String(t.subject)}</div>
                      <div className="text-muted-foreground line-clamp-1 text-xs">
                        {String(t.description)}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(t.category || 'general')}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(t.priority || 'normal')}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(t.status || 'open').replaceAll('_', ' ')}
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-xs tabular-nums">
                      {t.createdAt
                        ? format(new Date(String(t.createdAt)), 'MMM d, yyyy')
                        : '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelected(t);
                          setStatus(String(t.status || 'in_progress'));
                          setNotes(String(t.resolutionNotes || ''));
                        }}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{String(selected?.subject || 'Ticket')}</SheetTitle>
            <SheetDescription>{String(selected?.description || '')}</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor="ticket-status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="ticket-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ticket-notes">Resolution Notes</Label>
              <Textarea
                id="ticket-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[120px]"
              />
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button
              disabled={updateMutation.isPending}
              onClick={() =>
                selected &&
                updateMutation.mutate({
                  id: String(selected.id),
                  status,
                  resolutionNotes: notes || undefined,
                })
              }
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Update'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
