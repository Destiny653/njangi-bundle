'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformService } from '@/services/platform.service';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function PlatformSettingsPage() {
  const qc = useQueryClient();
  const [broadcast, setBroadcast] = useState({ title: '', message: '' });
  const [newKey, setNewKey] = useState('default_currency');
  const [newVal, setNewVal] = useState('{"currency": "XAF"}');

  const { data: settings = [] } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: platformService.getSettings,
  });

  const broadcastMutation = useMutation({
    mutationFn: () => platformService.broadcastNotification(broadcast),
    onSuccess: () => {
      toast.success('Platform announcement broadcast sent');
      setBroadcast({ title: '', message: '' });
    },
    onError: () => toast.error('Failed to broadcast notification'),
  });

  const saveSettingMutation = useMutation({
    mutationFn: () => {
      let parsed: Record<string, unknown> = { value: newVal };
      try {
        parsed = JSON.parse(newVal);
      } catch {
        parsed = { value: newVal };
      }
      return platformService.updateSetting({ key: newKey, value: parsed });
    },
    onSuccess: () => {
      toast.success('Platform setting saved');
      qc.invalidateQueries({ queryKey: ['platform-settings'] });
    },
    onError: () => toast.error('Failed to save platform setting'),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings & Announcements"
        subtitle="Configure global SaaS parameters and send platform-wide notifications."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="border shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Broadcast Announcement</CardTitle>
            <CardDescription>
              Notify all active organizations and administrators
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ann-title">Title</Label>
              <Input
                id="ann-title"
                placeholder="Scheduled Maintenance or Feature Notice"
                value={broadcast.title}
                onChange={(e) =>
                  setBroadcast((p) => ({ ...p, title: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ann-msg">Message</Label>
              <Textarea
                id="ann-msg"
                placeholder="Write announcement details..."
                value={broadcast.message}
                onChange={(e) =>
                  setBroadcast((p) => ({ ...p, message: e.target.value }))
                }
              />
            </div>
            <Button
              disabled={
                broadcastMutation.isPending ||
                !broadcast.title ||
                !broadcast.message
              }
              onClick={() => broadcastMutation.mutate()}
            >
              {broadcastMutation.isPending
                ? 'Sending...'
                : 'Broadcast Announcement'}
            </Button>
          </CardContent>
        </Card>

        <Card className="border shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Global Configuration</CardTitle>
            <CardDescription>
              Update key-value settings persisted in platform_settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="setting-key">Setting Key</Label>
              <Input
                id="setting-key"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="setting-val">JSON Value</Label>
              <Textarea
                id="setting-val"
                className="font-mono text-xs"
                value={newVal}
                onChange={(e) => setNewVal(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              disabled={saveSettingMutation.isPending || !newKey}
              onClick={() => saveSettingMutation.mutate()}
            >
              {saveSettingMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>

            {settings.length > 0 && (
              <div className="space-y-2 border-t pt-4">
                <p className="text-xs font-semibold text-zinc-600">
                  Active Keys
                </p>
                {settings.map((s) => (
                  <div
                    key={String(s.key)}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-mono font-medium">
                      {String(s.key)}
                    </span>
                    <span className="text-muted-foreground font-mono">
                      {JSON.stringify(s.value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
