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
import { Loader2, CreditCard } from 'lucide-react';

import { cn } from '@/lib/utils';
import { useFunds } from '@/hooks/use-funds';
import { useAccounts } from '@/hooks/use-accounts';
import { useTransactions } from '@/hooks/use-transactions';
import {
  Fund,
  Account,
  CreateTransactionRequestValues,
} from '@/lib/schemas/index.schema';
import { FilePreview } from '@/components/shared/file-preview';
import { FileUploader } from '@/components/shared/file-uploader';
import { useRouter } from 'next/navigation';

const transactionSchema = z.object({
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

interface MemberRecordTransactionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: string;
  organisationId: string;
}

export function MemberRecordTransactionSheet({
  open,
  onOpenChange,
  memberId,
  organisationId,
}: MemberRecordTransactionSheetProps) {
  const router = useRouter();
  const { useAllFunds } = useFunds();
  const { useAccountsByMember } = useAccounts();

  // Load Funds
  const { data: fundsData = [] } = useAllFunds(organisationId);
  const funds = React.useMemo(
    () =>
      Array.isArray(fundsData)
        ? fundsData
        : (fundsData as unknown as { data: Fund[] })?.data || [],
    [fundsData],
  );

  const [files, setFiles] = useState<File[]>([]);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      fundId: '',
      amount: '',
      channel: 'mobile_money',
      description: '',
    },
  });

  const selectedFundId = form.watch('fundId');

  // Fetch Member Accounts
  const { data: memberAccountsResponse } = useAccountsByMember(memberId);
  const memberAccounts = React.useMemo(
    () => (memberAccountsResponse?.data || []) as Account[],
    [memberAccountsResponse],
  );

  // Find specific account for the selected fund
  const selectedAccount = React.useMemo(() => {
    return memberAccounts.find((acc) => acc.fundId === selectedFundId);
  }, [memberAccounts, selectedFundId]);

  // Effect to populate amount based on fund policy
  React.useEffect(() => {
    if (selectedFundId) {
      const fund = funds.find((f) => f.id === selectedFundId);
      if (fund) {
        if (fund.contributionPolicy === 'fixed' && fund.amount) {
          form.setValue('amount', fund.amount.toString());
        } else {
          form.setValue('amount', '');
        }
      }
    }
  }, [selectedFundId, funds, form]);

  const { useCreateTransaction } = useTransactions();
  const mutation = useCreateTransaction();

  function onSubmit(values: TransactionFormValues) {
    const formData = new FormData();
    formData.append('memberId', memberId);

    if (selectedAccount?.accountNumber) {
      formData.append('accountNumber', selectedAccount.accountNumber);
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

  const selectedFund = funds.find((f) => f.id === selectedFundId);
  const isFixedAmount = selectedFund?.contributionPolicy === 'fixed';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Record Transaction</SheetTitle>
          <SheetDescription>
            Record a new contribution or payment to a fund.
          </SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 py-4"
          >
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
                  <p className="text-sm font-medium">Your Account</p>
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
                disabled={mutation.isPending}
                className="w-full"
              >
                {mutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Submit Transaction
              </Button>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  );
}
