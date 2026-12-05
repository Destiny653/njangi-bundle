'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  OrgSettingsSchema,
  OrgSettingsFormValues,
  CreateOrgFormValues,
} from '@/lib/schemas/organisation.schema';
import { useCreateOrgStore } from '@/hooks/use-create-org-store';
import { useOrganisations } from '@/hooks/use-organisations';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useRouter } from 'next/navigation';
import { Lock, Users } from 'lucide-react';

export function OrgSettingsStep() {
  const { formData, setFormData, reset } = useCreateOrgStore();
  const router = useRouter();
  const { useCreateOrg } = useOrganisations();
  const createOrgMutation = useCreateOrg();

  const form = useForm<OrgSettingsFormValues>({
    resolver: zodResolver(OrgSettingsSchema),
    defaultValues: {
      allowKyc: formData.allowKyc ?? false,
      requireApproval: formData.requireApproval ?? true,
      maxMembers: formData.maxMembers ?? 10,
      passcode: formData.passcode || '',
    },
  });

  const onSubmit = (data: OrgSettingsFormValues) => {
    setFormData(data);
    const finalData: CreateOrgFormValues = {
      founderName: formData.founderName || '',
      founderPhone: formData.founderPhone || '',
      founderEmail: formData.founderEmail || '',
      name: formData.name || '',
      slug: formData.slug || '',
      description: formData.description,
      allowKyc: data.allowKyc,
      requireApproval: data.requireApproval,
      maxMembers: data.maxMembers,
      passcode: data.passcode,
    };

    createOrgMutation.mutate(finalData, {
      onSuccess: (response) => {
        const signupParams = new URLSearchParams({
          orgSlug: response.organisation.slug,
        });
        router.push(`/signup?${signupParams.toString()}`);
      },
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 gap-6">
          <FormField
            control={form.control}
            name="passcode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Organisation Passcode</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Lock className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      type="password"
                      placeholder="Enter a 4-digit passcode"
                      className="h-10 border-zinc-200 bg-zinc-50 pl-10 text-sm"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormDescription>
                  This passcode will be used by members to join your
                  organisation.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="maxMembers"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maximum Members</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Users className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                    <Input
                      type="number"
                      placeholder="e.g. 10"
                      className="h-10 border-zinc-200 bg-zinc-50 pl-10 text-sm"
                      {...field}
                      value={field.value ?? ''}
                      onChange={(e) =>
                        field.onChange(
                          e.target.value === ''
                            ? null
                            : parseInt(e.target.value),
                        )
                      }
                    />
                  </div>
                </FormControl>
                <FormDescription>
                  The maximum number of members allowed in this organisation.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4 border-t pt-4">
          <FormField
            control={form.control}
            name="allowKyc"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Allow KYC</FormLabel>
                  <FormDescription>
                    Enable identity verification for members.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="requireApproval"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Require Approval</FormLabel>
                  <FormDescription>
                    New members must be approved by an admin.
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 flex-1 font-bold"
            onClick={() => router.back()}
          >
            Back
          </Button>
          <Button
            type="submit"
            className="h-10 flex-1 font-bold"
            disabled={createOrgMutation.isPending}
          >
            {createOrgMutation.isPending ? 'Creating...' : 'Complete Setup'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
