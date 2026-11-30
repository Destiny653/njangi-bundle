'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CreateFundSchema,
  CreateFundFormValues,
  Fund,
} from '@/lib/schemas/index.schema';
import { useFunds } from '@/hooks/use-funds';
import { useOrg } from '@/contexts/org-context';

interface CreateFundSheetProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Fund | null;
}

export function CreateFundSheet({
  isOpen,
  onClose,
  initialData,
}: CreateFundSheetProps) {
  const { organisation } = useOrg();
  const { useCreateFund, useUpdateFund } = useFunds();
  const createMutation = useCreateFund();
  const updateMutation = useUpdateFund();

  const isPending = createMutation.isPending || updateMutation.isPending;

  const form = useForm<CreateFundFormValues>({
    resolver: zodResolver(CreateFundSchema),
    defaultValues: {
      name: '',
      description: '',
      amount: '0',
      contributionPolicy: 'fixed',
      meetingDay: 'monday',
      meetingFrequency: 'weekly',
      meetingTime: '18:00',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        form.reset({
          name: initialData.name,
          description: initialData.description || '',
          amount: String(initialData.amount),
          contributionPolicy: initialData.contributionPolicy || 'fixed',
          meetingDay:
            (initialData.meetingDay as
              | 'monday'
              | 'tuesday'
              | 'wednesday'
              | 'thursday'
              | 'friday'
              | 'saturday'
              | 'sunday') || 'monday',
          meetingFrequency:
            (initialData.meetingFrequency as
              | 'daily'
              | 'weekly'
              | 'biweekly'
              | 'monthly'
              | 'quarterly'
              | 'annually') || 'weekly',
          meetingTime: initialData.meetingTime || '18:00',
        });
      } else {
        form.reset({
          name: '',
          description: '',
          amount: '0',
          contributionPolicy: 'fixed',
          meetingDay: 'monday',
          meetingFrequency: 'weekly',
          meetingTime: '18:00',
        });
      }
    }
  }, [isOpen, initialData, form]);

  const onSubmit = (values: CreateFundFormValues) => {
    if (organisation) {
      if (initialData) {
        updateMutation.mutate(
          { id: initialData.id, values },
          {
            onSuccess: () => {
              onClose();
              form.reset();
            },
          },
        );
      } else {
        createMutation.mutate(values, {
          onSuccess: () => {
            onClose();
            form.reset();
          },
        });
      }
    }
  };

  const days = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ];

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="overflow-y-auto p-6 sm:max-w-[500px]">
        <SheetHeader>
          <SheetTitle>
            {initialData ? 'Edit Fund' : 'Create New Fund'}
          </SheetTitle>
          <SheetDescription>
            {initialData
              ? 'Update the details of this fund.'
              : 'Add a new fund to your organization.'}
          </SheetDescription>
        </SheetHeader>
        <div className="py-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fund Name</FormLabel>
                    <FormControl>
                      <Input
                        className="shadow-none"
                        placeholder="e.g. Social Fund"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        className="shadow-none"
                        placeholder="Purpose of this fund..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contribution Amount (XAF)</FormLabel>
                    <FormControl>
                      <Input
                        className="shadow-none"
                        placeholder="0"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contributionPolicy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contribution Policy</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl className="shadow-none">
                        <SelectTrigger>
                          <SelectValue placeholder="Select policy" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="meetingFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl className="shadow-none">
                          <SelectTrigger>
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="daily">Daily</SelectItem>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Bi-Weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="annually">Annually</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="meetingDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Day</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl className="shadow-none">
                          <SelectTrigger>
                            <SelectValue placeholder="Select day" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {days.map((day) => (
                            <SelectItem
                              key={day}
                              value={day}
                              className="capitalize"
                            >
                              {day}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="meetingTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Time</FormLabel>
                      <FormControl className="shadow-none">
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-primary text-primary-foreground shadow-none"
                >
                  {isPending
                    ? initialData
                      ? 'Updating...'
                      : 'Creating...'
                    : initialData
                      ? 'Update Fund'
                      : 'Create Fund'}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
