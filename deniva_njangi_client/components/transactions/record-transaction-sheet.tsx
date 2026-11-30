'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from '@/components/ui/sheet';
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
import { Check, ChevronsUpDown, Loader2, CreditCard } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useMembers } from '@/hooks/use-members';
import { useFunds } from '@/hooks/use-funds';
import { useAccounts } from '@/hooks/use-accounts';
import { useOrg } from '@/contexts/org-context';
import { useTransactions } from '@/hooks/use-transactions';
import {
  Fund,
  Account,
  Member,
  CreateTransactionRequestValues,
} from '@/lib/schemas/index.schema';
import { useSessionStore } from '@/stores/session-store';
import { FilePreview } from '@/components/shared/file-preview';
import { FileUploader } from '@/components/shared/file-uploader';

// Schema for the transaction form
import { useRouter } from 'next/navigation';

const transactionSchema = z.object({
  memberId: z.string().min(1, 'Member is required'),
  fundId: z.string().min(1, 'Fund is required'),
  amount: z.string().min(1, 'Amount is required'),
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

type TransactionFormValues = z.infer<typeof transactionSchema>;

interface RecordTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultMemberId?: string;
}

export function RecordTransactionSheet({
  open,
  onOpenChange,
  defaultMemberId,
}: RecordTransactionSheetProps) {
  const router = useRouter();
  const { useSearchMembers } = useMembers();
  const { organisation } = useOrg();
  const { useAllFunds } = useFunds();
  const { useAccountsByMember } = useAccounts();
  const { activeSessionId, activeSessionCode } = useSessionStore();

  // Load Funds
  const { data: fundsData = [] } = useAllFunds(organisation?.id || '');
  const funds = React.useMemo(
    () =>
      Array.isArray(fundsData)
        ? fundsData
        : (fundsData as unknown as { data: Fund[] })?.data || [],
    [fundsData],
  );

  // Member Search State
  const [openCombobox, setOpenCombobox] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { data: searchResults, isLoading: isSearchLoading } =
    useSearchMembers(searchQuery);

  const [files, setFiles] = useState<File[]>([]);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      memberId: '',
      fundId: '',
      amount: '',
      channel: 'mobile_money', // Changed default from physical_cash
      description: '',
    },
  });

  const selectedMemberId = form.watch('memberId');
  const selectedFundId = form.watch('fundId');

  // Fetch Member Accounts
  const { data: memberAccountsResponse } =
    useAccountsByMember(selectedMemberId);
  const memberAccounts = React.useMemo(
    () => (memberAccountsResponse?.data || []) as Account[],
    [memberAccountsResponse],
  );

  // Find specific account for the selected fund
  const selectedAccount = React.useMemo(() => {
    return memberAccounts.find((acc) => acc.fundId === selectedFundId);
  }, [memberAccounts, selectedFundId]);

  // Effect for default member
  React.useEffect(() => {
    if (defaultMemberId && open) {
      form.setValue('memberId', defaultMemberId);
    }
  }, [defaultMemberId, open, form]);

  // Effect to populate amount based on fund policy
  React.useEffect(() => {
    if (selectedFundId) {
      const fund = funds.find((f) => f.id === selectedFundId);
      if (fund) {
        if (fund.contributionPolicy === 'fixed' && fund.amount) {
          form.setValue('amount', fund.amount.toString());
        }
      }
    }
  }, [selectedFundId, funds, form]);

  const { useCreateTransaction } = useTransactions();
  const mutation = useCreateTransaction();

  function onSubmit(values: TransactionFormValues) {
    const formData = new FormData();
    formData.append('memberId', values.memberId);

    if (selectedAccount?.accountNumber) {
      formData.append('accountNumber', selectedAccount.accountNumber);
    }

    if (activeSessionCode) {
      formData.append('sessionCode', activeSessionCode);
    }

    formData.append('amount', values.amount);

    if (values.channel) {
      formData.append('channel', values.channel);
    }

    formData.append('type', 'contribution');

    if (values.description) {
      formData.append('description', values.description);
    }

    if (files.length > 0) {
      files.forEach((file) => {
        formData.append('files', file);
      });
    }

    mutation.mutate(formData as unknown as CreateTransactionRequestValues, {
      onSuccess: () => {
        onOpenChange(false);
        form.reset();
        setFiles([]);
        router.refresh();
      },
    });
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files || [])]);
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Helper for UI
  const selectedFund = funds.find((f) => f.id === selectedFundId);
  const isFixedAmount = selectedFund?.contributionPolicy === 'fixed';

  // Find selected member name for display
  const members = searchResults || [];
  const selectedMemberName =
    members.find((m: Member) => m.id === selectedMemberId)?.name ||
    members.find((m: Member) => m.id === selectedMemberId)?.user?.name ||
    members.find((m: Member) => m.id === selectedMemberId)?.alias;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Record Transaction</SheetTitle>
          <SheetDescription>
            Record a new contribution for session{' '}
            <span className="text-foreground font-mono font-bold">
              {activeSessionCode || 'N/A'}
            </span>
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-4"
          >
            <FormField
              control={form.control}
              name="memberId"
              render={({ field }) => (
                <FormItem className="flex w-full flex-col">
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
                    <PopoverContent className="w-[300px] p-0" align="start">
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
                                  value={member.id}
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

            <FormField
              control={form.control}
              name="fundId"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel>Fund</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select fund" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {funds.map((fund) => (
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

            {selectedAccount && (
              <div className="bg-muted/20 flex items-center gap-3 rounded-md border p-3">
                <div className="bg-primary/10 rounded-full p-2">
                  <CreditCard className="text-primary h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Member Account</p>
                  <p className="text-muted-foreground text-xs">
                    {selectedAccount.accountNumber}
                  </p>
                </div>
              </div>
            )}

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem className="w-full">
                  <FormLabel>Amount (XAF)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="5000"
                      type="number"
                      {...field}
                      readOnly={isFixedAmount}
                      className={cn(
                        isFixedAmount && 'bg-muted text-muted-foreground',
                      )}
                    />
                  </FormControl>
                  {isFixedAmount && (
                    <p className="text-muted-foreground text-xs">
                      Fixed contribution amount for {selectedFund?.name}
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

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
                      <SelectItem value="mobile_money">Mobile Money</SelectItem>
                      <SelectItem value="bank_transfer">
                        Bank Transfer
                      </SelectItem>
                      <SelectItem value="physical_cash">
                        Physical Cash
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

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Notes about this transaction..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormItem>
              <FormLabel>Attachments</FormLabel>
              <div className="flex flex-col gap-4">
                <FileUploader onFileChange={handleFileChange} />
                {files.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {files.map((file, index) => (
                      <FilePreview
                        key={index}
                        file={file}
                        onRemove={() => removeFile(index)}
                      />
                    ))}
                  </div>
                )}
              </div>
              <p className="text-muted-foreground text-[0.8rem]">
                Upload receipts or proof of payment.
              </p>
            </FormItem>

            <SheetFooter>
              <Button
                type="submit"
                disabled={mutation.isPending || !activeSessionId}
                className="w-full"
              >
                {mutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Record Transaction
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
