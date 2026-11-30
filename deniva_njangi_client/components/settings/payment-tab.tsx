'use client';

import React, { useState } from 'react';
import { useFormContext, Path } from 'react-hook-form';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { UpdateOrgFormValues } from '@/lib/schemas/index.schema';
import {
  Smartphone,
  ChevronRight,
  Settings2,
  Link as LinkIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const PAYMENT_PROVIDERS = [
  {
    id: 'mobile_money',
    name: 'Mobile Money',
    icon: Smartphone,
    description:
      'Accept payments via Mobile Money (MTN, Orange, etc.) payment links.',
    fields: [{ name: 'paymentLink', label: 'Payment Link', type: 'url' }],
  } as const,
];

export function PaymentSettingsTab() {
  const form = useFormContext<UpdateOrgFormValues>();
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">Payment Links</h3>
          <p className="text-muted-foreground text-sm">
            Enable and provide payment links for your organization&apos;s
            supported methods.
          </p>
        </div>
      </div>

      <div className="grid gap-4">
        {PAYMENT_PROVIDERS.map((provider) => {
          const isEnabled = form.watch(
            `settings.paymentMethods.${provider.id}.enabled` as Path<UpdateOrgFormValues>,
          );

          return (
            <div
              key={provider.id}
              className={cn(
                'group flex flex-col rounded-xl border p-4 transition-all duration-200',
                activeProvider === provider.id
                  ? 'border-primary bg-primary/5 ring-primary/20 ring-1'
                  : 'hover:border-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50',
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-xl transition-colors',
                      isEnabled
                        ? 'bg-primary/20 text-primary'
                        : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800',
                    )}
                  >
                    <provider.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-zinc-900 dark:text-white">
                      {provider.name}
                    </h4>
                    <p className="text-muted-foreground text-xs">
                      {provider.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <FormField
                    control={form.control}
                    name={
                      `settings.paymentMethods.${provider.id}.enabled` as Path<UpdateOrgFormValues>
                    }
                    render={({ field }) => (
                      <Switch
                        checked={!!field.value}
                        onCheckedChange={field.onChange}
                      />
                    )}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    onClick={() =>
                      setActiveProvider(
                        activeProvider === provider.id ? null : provider.id,
                      )
                    }
                    className={cn(
                      'rounded-full transition-transform',
                      activeProvider === provider.id &&
                        'bg-primary/10 text-primary rotate-90',
                    )}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Expanded Settings */}
              {activeProvider === provider.id && (
                <div className="mt-6 space-y-4 border-t pt-6">
                  <div className="mb-2 flex items-center gap-2">
                    <Settings2 className="text-primary h-4 w-4" />
                    <span className="text-sm font-semibold">
                      Payment Link Configuration
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {provider.fields.map((field) => (
                      <FormField
                        key={field.name}
                        control={form.control}
                        name={
                          `settings.paymentMethods.${provider.id}.${field.name}` as Path<UpdateOrgFormValues>
                        }
                        render={({ field: inputField }) => (
                          <FormItem>
                            <FormLabel className="text-xs tracking-wider text-zinc-500 uppercase">
                              {field.label}
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <LinkIcon className="absolute top-1/2 left-3 h-3 w-3 -translate-y-1/2 text-zinc-400" />
                                <Input
                                  {...inputField}
                                  type={field.type}
                                  placeholder={`https://...`}
                                  className="h-10 pl-8 text-sm"
                                  value={
                                    typeof inputField.value === 'string'
                                      ? inputField.value
                                      : ''
                                  }
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>

                  <div className="rounded-lg bg-zinc-100 p-3 dark:bg-zinc-800/50">
                    <p className="text-xs leading-relaxed text-zinc-500">
                      Important: Ensure your {provider.name} payment link is
                      active and points to your organization&apos;s verified
                      account.
                    </p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
