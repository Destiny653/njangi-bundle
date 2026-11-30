'use client';

import { format } from 'date-fns';

import * as React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Plus, PencilSimple, Trash } from '@phosphor-icons/react';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useDisbursements } from '@/hooks/use-disbursements';
import { DisbursementRule } from '@/lib/schemas/disbursement.schema';
import { AddDisbursementRuleForm } from '@/components/forms/disbursement-form/add-disbursement-rule-form';
import { useOrgMeta } from '@/hooks/use-org-meta';
import { MoreHorizontal } from 'lucide-react';

import { useFunds } from '@/hooks/use-funds';
import { PageHeader } from '@/components/shared/page-header';

export default function DisbursementsPage() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [editingRule, setEditingRule] = React.useState<
    DisbursementRule | undefined
  >(undefined);

  const { meta } = useOrgMeta();

  const activeOrgId = meta?.id || '';

  const { useAllRules, useDeleteRule } = useDisbursements();
  const { data: rules, isLoading } = useAllRules(activeOrgId);
  const { mutate: deleteRule } = useDeleteRule();

  const { useAllFunds } = useFunds();
  const { data: fundsResponse } = useAllFunds(activeOrgId);
  const funds = fundsResponse || [];

  const handleEdit = (rule: DisbursementRule) => {
    setEditingRule(rule);
    setIsOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this rule?')) {
      deleteRule(id);
    }
  };

  const columns: ColumnDef<DisbursementRule>[] = [
    {
      accessorKey: 'name',
      header: 'Rule Name',
      cell: ({ row }) => (
        <div className="font-semibold text-gray-900">
          {row.getValue('name')}
        </div>
      ),
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => (
        <div
          className="text-muted-foreground max-w-[200px] truncate"
          title={row.getValue('description')}
        >
          {row.getValue('description') || '-'}
        </div>
      ),
    },
    {
      accessorKey: 'expression',
      header: 'Expression',
      cell: ({ row }) => {
        const expression = row.getValue('expression') as string;
        const maskedExpression = expression.replace(
          /\{?([0-9a-fA-F-]{36})\}?/g,
          (match, id) => {
            const fund = funds.find((f) => f.id === id);
            return fund ? `{${fund.name}}` : match;
          },
        );

        return (
          <code className="rounded bg-gray-100 px-2 py-1 font-mono text-sm">
            {maskedExpression}
          </code>
        );
      },
    },
    {
      accessorKey: 'percentage',
      header: 'Payout %',
      cell: ({ row }) => (
        <div className="font-medium">{row.getValue('percentage')}%</div>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Created At',
      cell: ({ row }) => {
        const date = new Date(row.getValue('createdAt'));
        return <div>{format(date, 'MMM d, yyyy')}</div>;
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => handleEdit(row.original)}>
                <PencilSimple className="mr-2 h-4 w-4" />
                Edit Rule
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-red-600"
                onClick={() => handleDelete(row.original.id)}
              >
                <Trash className="mr-2 h-4 w-4" />
                Delete Rule
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-6 py-6">
      <PageHeader
        title="Payout Rules"
        subtitle="Define automated payout formulas for your organization."
        actions={
          <Sheet
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open);
              if (!open) setEditingRule(undefined);
            }}
          >
            <SheetTrigger asChild>
              <Button
                className="bg-primary text-primary-foreground hover:bg-primary/90 h-10 gap-2 px-6 font-bold"
                disabled={!activeOrgId}
              >
                <Plus weight="bold" className="h-4 w-4" />
                New Rule
              </Button>
            </SheetTrigger>
            <SheetContent className="p-6 sm:max-w-md">
              <SheetHeader className="pb-4">
                <SheetTitle>
                  {editingRule ? 'Edit Payout Rule' : 'Create Payout Rule'}
                </SheetTitle>
                <SheetDescription>
                  Add a mathematical expression to calculate disbursements.
                </SheetDescription>
              </SheetHeader>
              {activeOrgId ? (
                <AddDisbursementRuleForm
                  organisationId={activeOrgId}
                  initialData={editingRule}
                  onSuccess={() => setIsOpen(false)}
                />
              ) : (
                <div className="text-muted-foreground p-4 text-center">
                  Please select an organization first.
                </div>
              )}
            </SheetContent>
          </Sheet>
        }
      />

      <DataTable
        showSearch={false}
        columns={columns}
        data={rules || []}
        isLoading={isLoading}
        showPagination={false}
      />
    </div>
  );
}
