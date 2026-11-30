'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CreateDisbursementRuleSchema,
  CreateDisbursementRuleValues,
  DisbursementRule,
} from '@/lib/schemas/disbursement.schema';
import { useDisbursements } from '@/hooks/use-disbursements';
import { useFunds } from '@/hooks/use-funds';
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
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

interface AddDisbursementRuleFormProps {
  organisationId: string;
  onSuccess?: () => void;
  initialData?: DisbursementRule;
}

export function AddDisbursementRuleForm({
  organisationId,
  onSuccess,
  initialData,
}: AddDisbursementRuleFormProps) {
  const { useCreateRule, useUpdateRule } = useDisbursements();
  const { mutate: createRule, isPending: isCreating } = useCreateRule();
  const { mutate: updateRule, isPending: isUpdating } = useUpdateRule();
  const isPending = isCreating || isUpdating;

  const { useAllFunds } = useFunds();
  const { data: funds = [] } = useAllFunds(organisationId);
  const fundsList = Array.isArray(funds) ? funds : funds || [];

  const form = useForm<CreateDisbursementRuleValues>({
    resolver: zodResolver(CreateDisbursementRuleSchema),
    defaultValues: {
      name: initialData?.name || '',
      expression: initialData?.expression || '',
      description: initialData?.description || '',
      percentage: initialData?.percentage || '100',
      organisationId: organisationId,
    },
  });

  const watchedExpression = form.watch('expression');

  const onSubmit = (values: CreateDisbursementRuleValues) => {
    if (initialData) {
      updateRule(
        { id: initialData.id, values: { ...values, organisationId } },
        {
          onSuccess: () => {
            onSuccess?.();
          },
        },
      );
    } else {
      createRule(
        { ...values, organisationId },
        {
          onSuccess: () => {
            form.reset();
            onSuccess?.();
          },
        },
      );
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Rule Name</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base shadow-none transition-all focus:ring-2"
                  placeholder="Total Savings Payout"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="expression"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expression</FormLabel>
              <FormControl>
                <div className="space-y-2">
                  <Input
                    className="focus:ring-primary/20 h-10 pr-4 pl-4 font-mono text-base shadow-none transition-all focus:ring-2"
                    placeholder="{fund_id_1} + {fund_id_2}"
                    {...field}
                  />
                  <div className="mb-2 flex flex-wrap gap-2">
                    {[
                      { label: '+', value: ' + ' },
                      { label: '-', value: ' - ' },
                      { label: '*', value: ' * ' },
                      { label: '/', value: ' / ' },
                      { label: '(', value: ' ( ' },
                      { label: ')', value: ' ) ' },
                    ].map((op) => (
                      <Button
                        key={op.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 min-w-[32px] px-2"
                        onClick={() => {
                          const current = form.getValues('expression') || '';
                          form.setValue('expression', current + op.value, {
                            shouldValidate: true,
                          });
                        }}
                      >
                        {op.label}
                      </Button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 rounded-md border border-dashed p-3">
                    <p className="text-muted-foreground w-full text-xs font-semibold">
                      Click to insert Fund ID (Funds cannot be selected twice):
                    </p>
                    {fundsList.map((fund) => {
                      const isSelected = (watchedExpression || '').includes(
                        `{${fund.id}}`,
                      );

                      return (
                        <Badge
                          key={fund.id}
                          variant={isSelected ? 'outline' : 'secondary'}
                          className={`cursor-pointer ${
                            isSelected
                              ? 'cursor-not-allowed opacity-50'
                              : 'hover:bg-primary/20'
                          }`}
                          onClick={() => {
                            if (isSelected) return;
                            const current = form.getValues('expression') || '';
                            const toInsert = `{${fund.id}}`;
                            const newValue =
                              current + (current ? ' ' : '') + toInsert;
                            form.setValue('expression', newValue, {
                              shouldValidate: true,
                            });
                          }}
                        >
                          {fund.name}
                        </Badge>
                      );
                    })}
                    {fundsList.length === 0 && (
                      <span className="text-muted-foreground text-xs">
                        No funds available.
                      </span>
                    )}
                  </div>
                </div>
              </FormControl>
              <FormDescription>
                Build a formula using Fund IDs and operators (+, -, *, /).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="percentage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Percentage (%)</FormLabel>
              <FormControl>
                <Input
                  className="focus:ring-primary/20 h-10 pr-4 pl-4 text-base shadow-none transition-all focus:ring-2"
                  placeholder="100"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Percentage of the result to disburse.
              </FormDescription>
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
                  className="focus:ring-primary/20 min-h-[80px] resize-none shadow-none focus:ring-2"
                  placeholder="Explain what this rule does..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end pt-4">
          <Button type="submit" disabled={isPending} className="h-10 w-full">
            {isPending
              ? 'Saving...'
              : initialData
                ? 'Update Rule'
                : 'Create Rule'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
