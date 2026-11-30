'use client';

import { useFormContext } from 'react-hook-form';
import {
  FormControl,
  FormDescription,
  FormField,
  FormLabel,
} from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { UpdateOrgFormValues } from '@/lib/schemas/index.schema';

export function NotificationsSettingsTab() {
  const form = useFormContext<UpdateOrgFormValues>();

  return (
    <div className="space-y-6">
      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <FormLabel className="text-base">Email Notifications</FormLabel>
          <FormDescription>
            Receive email updates about recent activity.
          </FormDescription>
        </div>
        <FormControl>
          <FormField
            control={form.control}
            name="settings.emailNotifications"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </FormControl>
      </div>

      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <FormLabel className="text-base">In-App Notifications</FormLabel>
          <FormDescription>
            Receive notifications within the dashboard.
          </FormDescription>
        </div>
        <FormControl>
          <FormField
            control={form.control}
            name="settings.inAppNotifications"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </FormControl>
      </div>

      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <FormLabel className="text-base">SMS Notifications</FormLabel>
          <FormDescription>
            Get critical alerts via SMS message.
          </FormDescription>
        </div>
        <FormControl>
          <FormField
            control={form.control}
            name="settings.smsNotifications"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </FormControl>
      </div>
    </div>
  );
}
