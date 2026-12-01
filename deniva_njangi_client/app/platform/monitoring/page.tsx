'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function PlatformMonitoringPage() {
  const { data: monitoring, isLoading } = useQuery({
    queryKey: ['platform-monitoring'],
    queryFn: platformService.getMonitoring,
  });

  const { data: activityData } = useQuery({
    queryKey: ['platform-activity-logs'],
    queryFn: () => platformService.listActivity(1, 20),
  });

  const jobRuns = (monitoring?.recentJobRuns as Record<string, unknown>[]) || [];
  const auditLogs = (activityData?.data as Record<string, unknown>[]) || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Monitoring"
        subtitle="Runtime health, scheduled automation runs, and platform audit logs."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Database Status</CardDescription>
            <CardTitle className="text-xl text-emerald-700">
              {String(monitoring?.databaseStatus || 'Healthy')}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Failed Automation Runs</CardDescription>
            <CardTitle className="font-mono text-xl tabular-nums">
              {Number(monitoring?.failedJobs || 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Demo Environment Flag</CardDescription>
            <CardTitle className="text-xl">
              {monitoring?.demoMode ? 'Enabled' : 'Disabled'}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Recent Background Automation Runs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job Key</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Processed</TableHead>
                <TableHead className="text-right">Started At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-sm">
                    Loading monitoring metrics...
                  </TableCell>
                </TableRow>
              ) : jobRuns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-sm">
                    No automation job runs recorded yet.
                  </TableCell>
                </TableRow>
              ) : (
                jobRuns.map((job) => (
                  <TableRow key={String(job.id)}>
                    <TableCell className="font-mono text-xs">
                      {String(job.jobKey)}
                    </TableCell>
                    <TableCell className="capitalize">
                      {String(job.status)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {Number(job.processedCount || 0)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                      {job.startedAt
                        ? format(new Date(String(job.startedAt)), 'MMM d, HH:mm')
                        : '—'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border shadow-none">
        <CardHeader>
          <CardTitle className="text-base">Platform Audit History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Action</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target</TableHead>
                <TableHead className="text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-sm">
                    No audit records found.
                  </TableCell>
                </TableRow>
              ) : (
                auditLogs.map((log) => (
                  <TableRow key={String(log.id)}>
                    <TableCell className="font-medium capitalize">
                      {String(log.action).replaceAll('.', ' ')}
                    </TableCell>
                    <TableCell>{String(log.actorName || 'System')}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {String(log.targetType)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right font-mono text-xs tabular-nums">
                      {log.createdAt
                        ? format(new Date(String(log.createdAt)), 'MMM d, HH:mm')
                        : '—'}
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
