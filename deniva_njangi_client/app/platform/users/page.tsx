'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function PlatformUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['platform-users', search],
    queryFn: () => platformService.listUsers(search || undefined),
  });

  const updateUserMutation = useMutation({
    mutationFn: (vars: { id: string; status?: string; platformRole?: string }) =>
      platformService.updateUser(vars.id, {
        status: vars.status,
        platformRole: vars.platformRole,
      }),
    onSuccess: () => {
      toast.success('User account updated');
      qc.invalidateQueries({ queryKey: ['platform-users'] });
    },
    onError: () => toast.error('Failed to update user'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Users"
        subtitle="Manage registered user identities, platform roles, and account status."
      />

      <div className="flex items-center gap-3">
        <Input
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>

      <Card className="border shadow-none">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Platform Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-sm">
                    No users found.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                  const isSuspended = u.status === 'suspended';
                  return (
                    <TableRow key={String(u.id)}>
                      <TableCell className="font-medium">
                        {String(u.name)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {String(u.email || '—')}
                      </TableCell>
                      <TableCell className="capitalize">
                        {String(u.platformRole || 'user')}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`text-xs font-medium capitalize ${
                            isSuspended ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {String(u.status || 'active')}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground font-mono text-xs tabular-nums">
                        {u.createdAt
                          ? format(new Date(String(u.createdAt)), 'MMM d, yyyy')
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updateUserMutation.isPending}
                          onClick={() =>
                            updateUserMutation.mutate({
                              id: String(u.id),
                              status: isSuspended ? 'active' : 'suspended',
                            })
                          }
                        >
                          {isSuspended ? 'Activate' : 'Suspend'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
