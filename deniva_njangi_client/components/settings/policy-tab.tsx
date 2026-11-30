'use client';

import { useFormContext } from 'react-hook-form';
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { UpdateOrgFormValues } from '@/lib/schemas/index.schema';

export function PolicySettingsTab() {
  const form = useFormContext<UpdateOrgFormValues>();

  return (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="settings.currency"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Currency</FormLabel>
            <Select
              onValueChange={field.onChange}
              defaultValue={field.value}
              value={field.value}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="XAF">XAF (CFA Franc BEAC)</SelectItem>
                <SelectItem value="USD">USD (US Dollar)</SelectItem>
                <SelectItem value="EUR">EUR (Euro)</SelectItem>
                <SelectItem value="NGN">NGN (Nigerian Naira)</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <FormLabel className="text-base">Require Approval</FormLabel>
          <FormDescription>
            Require admin approval for new members.
          </FormDescription>
        </div>
        <FormControl>
          <FormField
            control={form.control}
            name="settings.requireApproval"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </FormControl>
      </div>

      <div className="flex flex-row items-center justify-between rounded-lg border p-4">
        <div className="space-y-0.5">
          <FormLabel className="text-base">Allow KYC</FormLabel>
          <FormDescription>
            Enable Know Your Customer verification for members.
          </FormDescription>
        </div>
        <FormControl>
          <FormField
            control={form.control}
            name="settings.allowKyc"
            render={({ field }) => (
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </FormControl>
      </div>
    </div>
  );
}
