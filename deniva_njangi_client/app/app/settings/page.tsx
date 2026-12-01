'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import {
  UpdateOrgSchema,
  UpdateOrgFormValues,
} from '@/lib/schemas/index.schema';
import { useOrg } from '@/contexts/org-context';
import { useOrganisations } from '@/hooks/use-organisations';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { PaymentSettingsTab } from '@/components/settings/payment-tab';
import { GeneralSettingsTab } from '@/components/settings/general-tab';
import { PolicySettingsTab } from '@/components/settings/policy-tab';
import { NotificationsSettingsTab } from '@/components/settings/notifications-tab';
import { PageHeader } from '@/components/shared/page-header';

export default function SettingsPage() {
  const { organisation } = useOrg();

  const form = useForm<UpdateOrgFormValues>({
    resolver: zodResolver(UpdateOrgSchema),
    defaultValues: {
      name: '',
      description: '',
      logoUrl: '',
      settings: {
        currency: 'XAF',
        allowKyc: false,
        requireApproval: true,
        makerChecker: true,
        latePenaltyPercent: 2,
        gracePeriodDays: 3,
        maxMembers: null,
        emailNotifications: true,
        smsNotifications: false,
        inAppNotifications: true,
        paymentMethods: {
          mobile_money: { enabled: false, paymentLink: '' },
        },
      },
    } as UpdateOrgFormValues,
  });

  useEffect(() => {
    if (organisation) {
      form.reset({
        name: organisation.name,
        description: organisation.description || '',
        logoUrl: organisation.logoUrl || '',
        settings: {
          currency: organisation.settings?.currency || 'XAF',
          allowKyc: organisation.settings?.allowKyc || false,
          requireApproval: organisation.settings?.requireApproval ?? true,
          makerChecker: organisation.settings?.makerChecker ?? true,
          latePenaltyPercent: organisation.settings?.latePenaltyPercent ?? 2,
          gracePeriodDays: organisation.settings?.gracePeriodDays ?? 3,
          maxMembers: organisation.settings?.maxMembers || null,
          emailNotifications: organisation.settings?.emailNotifications ?? true,
          smsNotifications: organisation.settings?.smsNotifications ?? false,
          inAppNotifications: organisation.settings?.inAppNotifications ?? true,
          paymentMethods: {
            mobile_money: organisation.settings?.paymentMethods
              ?.mobile_money || {
              enabled: false,
              paymentLink: '',
            },
          },
        },
      });
    }
  }, [organisation, form]);

  const { useUpdateOrg } = useOrganisations();
  const mutation = useUpdateOrg();

  const onSubmit = (values: UpdateOrgFormValues) => {
    if (!organisation) return;
    mutation.mutate(values);
  };

  if (!organisation) {
    return <div className="p-6">Loading organization details...</div>;
  }

  return (
    <div className="space-y-6 p-6 pb-16">
      <PageHeader
        title="Settings"
        subtitle="Manage your organization settings and preferences."
      />

      <div className="max-w-6xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Tabs
              defaultValue="general"
              orientation="vertical"
              className="flex flex-col gap-8 md:flex-row"
            >
              <aside className="w-full md:w-64">
                <TabsList className="flex h-auto w-full flex-col items-stretch justify-start gap-1 bg-transparent p-0">
                  <TabsTrigger
                    value="general"
                    className="hover:bg-muted/50 data-[state=active]:bg-primary/10 data-[state=active]:text-primary mb-1 inline-flex h-10 items-center justify-start rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:shadow-none"
                  >
                    General
                  </TabsTrigger>
                  <TabsTrigger
                    value="policy"
                    className="hover:bg-muted/50 data-[state=active]:bg-primary/10 data-[state=active]:text-primary mb-1 inline-flex h-10 items-center justify-start rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:shadow-none"
                  >
                    Policy
                  </TabsTrigger>
                  <TabsTrigger
                    value="payments"
                    className="hover:bg-muted/50 data-[state=active]:bg-primary/10 data-[state=active]:text-primary mb-1 inline-flex h-10 items-center justify-start rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:shadow-none"
                  >
                    Payments
                  </TabsTrigger>
                  <TabsTrigger
                    value="notifications"
                    className="hover:bg-muted/50 data-[state=active]:bg-primary/10 data-[state=active]:text-primary mb-1 inline-flex h-10 items-center justify-start rounded-lg px-4 py-2 text-sm font-medium transition-all data-[state=active]:shadow-none"
                  >
                    Notifications
                  </TabsTrigger>
                </TabsList>
              </aside>

              {/* Content Area with Shadow */}
              <main className="flex-1">
                <TabsContent
                  value="general"
                  className="mt-0 focus-visible:outline-none"
                >
                  <Card className="border-zinc-200/50 shadow-2xl shadow-zinc-200/60 dark:border-zinc-800/50 dark:shadow-none">
                    <CardContent className="pt-6">
                      <GeneralSettingsTab />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent
                  value="policy"
                  className="mt-0 focus-visible:outline-none"
                >
                  <Card className="border-zinc-200/50 shadow-2xl shadow-zinc-200/60 dark:border-zinc-800/50 dark:shadow-none">
                    <CardContent className="pt-6">
                      <PolicySettingsTab />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent
                  value="payments"
                  className="mt-0 focus-visible:outline-none"
                >
                  <Card className="border-zinc-200/50 shadow-2xl shadow-zinc-200/60 dark:border-zinc-800/50 dark:shadow-none">
                    <CardContent className="pt-6">
                      <PaymentSettingsTab />
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent
                  value="notifications"
                  className="mt-0 focus-visible:outline-none"
                >
                  <Card className="border-zinc-200/50 shadow-2xl shadow-zinc-200/60 dark:border-zinc-800/50 dark:shadow-none">
                    <CardContent className="pt-6">
                      <NotificationsSettingsTab />
                    </CardContent>
                  </Card>
                </TabsContent>

                <div className="mt-8 flex justify-end">
                  <Button type="submit" size="lg" disabled={mutation.isPending}>
                    {mutation.isPending ? 'Saving...' : 'Save Settings'}
                  </Button>
                </div>
              </main>
            </Tabs>
          </form>
        </Form>
      </div>
    </div>
  );
}
