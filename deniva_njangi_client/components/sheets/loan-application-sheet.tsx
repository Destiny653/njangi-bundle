'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateLoanSchema,
  CreateLoanFormValues,
} from '@/lib/schemas/loan.schema';
import { useCreateLoan } from '@/hooks/use-loans';
import { Member } from '@/lib/schemas/member.schema';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../ui/sheet';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import { PaginatedSearchableSelect } from '../shared/paginated-searchable-select';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Input } from '../ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import { CalendarIcon } from '@phosphor-icons/react';
import { Calendar } from '../ui/calendar';
import { Textarea } from '../ui/textarea';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useOrg } from '@/contexts/org-context';
import { Fund } from '@/lib/schemas/fund.schema';
import {
  differenceInDays,
  differenceInWeeks,
  differenceInMonths,
  differenceInYears,
} from 'date-fns';

interface LoanApplicationSheetProps {
  member: Member | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[] | { data: Member[] };
  funds: Fund[] | { data: Fund[] };
  loading?: boolean;
}

export function LoanApplicationSheet({
  member,
  open,
  onOpenChange,
  members,
  funds,
  loading,
}: LoanApplicationSheetProps) {
  const { organisation } = useOrg();
  const { mutate: createLoan, isPending } = useCreateLoan();

  // Reliable Org ID source
  const effectiveOrgId = organisation?.id || member?.organisationId || '';

  const membersList = Array.isArray(members)
    ? members
    : (members as { data: Member[] }).data || [];
  const mappedMembers = membersList.map((m: Member) => ({
    id: m.id,
    name: m.user?.name || m.alias || 'Unnamed Member',
  }));

  const fundsList = Array.isArray(funds)
    ? funds
    : (funds as { data: Fund[] }).data || [];
  const mappedFunds = fundsList.map((f: Fund) => ({
    id: f.id,
    name: f.name,
  }));

  const form = useForm<CreateLoanFormValues>({
    resolver: zodResolver(CreateLoanSchema),
    defaultValues: {
      organisationId: effectiveOrgId,
      memberId: member?.id || '',
      fundId: '',
      type: 'personal',
      principalAmount: 0,
      interestRate: 0,
      repaymentFrequency: 'monthly',
      numberOfInstallments: 1,
      purpose: '',
      collateral: '',
      guarantorIds: [],
      notes: '',
      firstRepaymentDate: new Date(),
      deadline: new Date(),
    },
  });

  // Update organisationId and memberId when meta or member changes
  React.useEffect(() => {
    if (member) {
      form.setValue('memberId', member.id);
      if (member.organisationId) {
        form.setValue('organisationId', member.organisationId);
      }
    }
    if (organisation?.id) {
      form.setValue('organisationId', organisation.id);
    }
  }, [member, organisation, form]);

  const watchFundId = form.watch('fundId');
  const watchFirstDate = form.watch('firstRepaymentDate');
  const watchDeadline = form.watch('deadline');

  // Auto-calculate installments and sync frequency
  React.useEffect(() => {
    if (watchFundId && watchFirstDate && watchDeadline) {
      const selectedFund = (
        Array.isArray(funds) ? funds : (funds as { data: Fund[] })?.data || []
      ).find((f: Fund) => f.id === watchFundId);
      if (selectedFund) {
        const frequency = selectedFund.meetingFrequency || 'monthly';
        form.setValue('repaymentFrequency', frequency);

        const start = new Date(watchFirstDate);
        const end = new Date(watchDeadline);

        if (end > start) {
          let installments = 0;
          switch (frequency) {
            case 'daily':
              installments = differenceInDays(end, start);
              break;
            case 'weekly':
              installments = differenceInWeeks(end, start);
              break;
            case 'biweekly':
            case 'bi-weekly':
              installments = Math.floor(differenceInWeeks(end, start) / 2);
              break;
            case 'monthly':
              installments = differenceInMonths(end, start);
              break;
            case 'quarterly':
              installments = differenceInMonths(end, start) / 3;
              break;
            case 'annually':
            case 'yearly':
              installments = differenceInYears(end, start);
              break;
            default:
              installments = 1;
          }
          form.setValue(
            'numberOfInstallments',
            Math.max(1, Math.floor(installments)),
          );
        }
      }
    }
  }, [watchFundId, watchFirstDate, watchDeadline, funds, form]);

  const onSubmit = (values: CreateLoanFormValues) => {
    // Ensure dates are valid and sent as ISO strings to avoid "toISOString is not a function" on backend
    const payload = {
      ...values,
      firstRepaymentDate: values.firstRepaymentDate
        ? new Date(values.firstRepaymentDate).toISOString()
        : values.firstRepaymentDate,
      deadline: values.deadline
        ? new Date(values.deadline).toISOString()
        : values.deadline,
      // Clean up optional fields to prevent confusion on backend
      collateral: values.collateral || undefined,
      notes: values.notes || undefined,
      purpose: values.purpose || '',
    };

    createLoan(payload as CreateLoanFormValues, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
      },
    });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto p-6 sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Apply for Loan</SheetTitle>
          <SheetDescription>
            Fill in the details below to apply for a loan for{' '}
            {member?.user?.name || member?.alias || 'this member'}.
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 py-4"
          >
            <div className="bg-muted/30 mb-4 rounded-lg p-3">
              <p className="text-muted-foreground mb-1 text-sm font-medium">
                Applying for
              </p>
              <p className="text-lg font-semibold">
                {member?.user?.name || member?.alias || 'Selected Member'}
              </p>
              <p className="text-muted-foreground text-xs">
                {member?.user?.code || member?.id}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Loan Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="personal">Personal</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                        <SelectItem value="emergency">Emergency</SelectItem>
                        <SelectItem value="education">Education</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="principalAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Principal Amount</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="100000"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="interestRate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Interest Rate (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="5.5"
                        {...field}
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="repaymentFrequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Repayment Frequency</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="numberOfInstallments"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Number of Installments</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="12"
                        {...field}
                        readOnly
                        className="bg-muted cursor-not-allowed"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="fundId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fund</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select fund" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mappedFunds.map((fund) => (
                          <SelectItem key={fund.id} value={fund.id}>
                            {fund.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="guarantorIds"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Guarantors</FormLabel>
                  <FormControl>
                    <PaginatedSearchableSelect
                      options={mappedMembers} // Temporarily removed filter to see if ANYTHING shows
                      value={field.value}
                      onValueChange={field.onChange}
                      labelKey="name"
                      valueKey="id"
                      placeholder="Select Guarantors"
                      multiSelect
                      loading={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="firstRepaymentDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>First Repayment Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground',
                          )}
                        >
                          {field.value ? (
                            format(new Date(field.value), 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          field.value ? new Date(field.value) : undefined
                        }
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="deadline"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Loan Deadline</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground',
                          )}
                        >
                          {field.value ? (
                            format(new Date(field.value), 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={
                          field.value ? new Date(field.value) : undefined
                        }
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(form.getValues('firstRepaymentDate'))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="purpose"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose</FormLabel>
                  <FormControl>
                    <Input placeholder="Business expansion" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="collateral"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Collateral (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Land title deed" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Additional notes" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Submitting...' : 'Apply for Loan'}
              </Button>
            </div>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
