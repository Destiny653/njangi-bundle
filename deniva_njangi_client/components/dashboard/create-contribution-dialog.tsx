'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useMembers } from '@/hooks/use-members';
import { useTransactions } from '@/hooks/use-transactions';
import {
  CreateTransactionRequestValues,
  Member,
} from '@/lib/schemas/index.schema';

const contributionSchema = z.object({
  memberId: z.string().min(1, 'Member is required'),
  amount: z.string().min(1, 'Amount is required'),
  accountNumber: z.string().optional(),
  channel: z.enum([
    'physical_cash',
    'mobile_money',
    'bank_transfer',
    'card',
    'cheque',
    'online_payment',
    'crypto',
    'internal_transfer',
    'assets',
    'other',
  ]),
  description: z.string().optional(),
});

type ContributionFormValues = z.infer<typeof contributionSchema>;

interface CreateContributionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionCode: string;
  defaultAmount?: number;
}

export function CreateContributionDialog({
  open,
  onOpenChange,
  sessionCode,
  defaultAmount,
}: CreateContributionDialogProps) {
  const { useSearchMembers } = useMembers();

  const [openCombobox, setOpenCombobox] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { data: searchResults, isLoading: isSearchLoading } =
    useSearchMembers(searchQuery);

  const form = useForm<ContributionFormValues>({
    resolver: zodResolver(contributionSchema),
    defaultValues: {
      memberId: '',
      amount: defaultAmount ? defaultAmount.toString() : '',
      channel: 'physical_cash',
      description: '',
    },
  });

  const selectedMemberId = form.watch('memberId');

  const { useCreateContribution } = useTransactions();
  const mutation = useCreateContribution();

  function onSubmit(values: ContributionFormValues) {
    mutation.mutate(
      {
        ...values,
        amount: parseFloat(values.amount),
        sessionCode,
        type: 'contribution',
        attachments: [],
      } as CreateTransactionRequestValues,
      {
        onSuccess: () => {
          onOpenChange(false);
          form.reset();
        },
      },
    );
  }

  // Find selected member name for display
  const members = searchResults || [];
  const selectedMemberName =
    members.find((m: Member) => m.id === selectedMemberId)?.name ||
    members.find((m: Member) => m.id === selectedMemberId)?.user?.name ||
    members.find((m: Member) => m.id === selectedMemberId)?.alias;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-5 sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Record Contribution</DialogTitle>
          <DialogDescription>
            Add a contribution for this session.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="memberId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Member</FormLabel>
                  <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          className={cn(
                            'w-full justify-between',
                            !field.value && 'text-muted-foreground',
                          )}
                        >
                          {selectedMemberName ||
                            (field.value ? 'Member Selected' : 'Select member')}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Search member..."
                          value={searchQuery}
                          onValueChange={setSearchQuery}
                        />
                        <CommandList>
                          {isSearchLoading ? (
                            <div className="text-muted-foreground py-6 text-center text-sm">
                              Searching...
                            </div>
                          ) : searchResults && searchResults.length > 0 ? (
                            <CommandGroup>
                              {members.map((member: Member) => (
                                <CommandItem
                                  value={member.id} // This is the value used for selection
                                  key={member.id}
                                  onSelect={() => {
                                    form.setValue('memberId', member.id);
                                    setOpenCombobox(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      'mr-2 h-4 w-4',
                                      member.id === field.value
                                        ? 'opacity-100'
                                        : 'opacity-0',
                                    )}
                                  />
                                  {member.name ||
                                    member.user?.name ||
                                    member.alias}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          ) : (
                            <CommandEmpty>No member found.</CommandEmpty>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Amount */}
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (XAF)</FormLabel>
                  <FormControl>
                    <Input placeholder="5000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Channel */}
            <FormField
              control={form.control}
              name="channel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Channel</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select channel" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="physical_cash">
                        Physical Cash
                      </SelectItem>
                      <SelectItem value="mobile_money">Mobile Money</SelectItem>
                      <SelectItem value="bank_transfer">
                        Bank Transfer
                      </SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="online_payment">
                        Online Payment
                      </SelectItem>
                      <SelectItem value="crypto">Crypto</SelectItem>
                      <SelectItem value="internal_transfer">
                        Internal Transfer
                      </SelectItem>
                      <SelectItem value="assets">Assets</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Monthly contribution..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Record Contribution
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
