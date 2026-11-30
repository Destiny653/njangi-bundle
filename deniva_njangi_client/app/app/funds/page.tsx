'use client';

import { useState } from 'react';
import { useOrg } from '@/contexts/org-context';
import { useFunds } from '@/hooks/use-funds';
import { DataTable } from '@/components/ui/data-table';
import { getColumns } from '@/components/funds/columns';
import { CreateFundSheet } from '@/components/funds/create-fund-sheet';
import { GenerateSessionSheet } from '@/components/funds/generate-session-sheet';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Fund } from '@/lib/schemas/index.schema';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function FundsPage() {
  const { organisation, isLoading: isOrgLoading } = useOrg();
  const { useAllFunds, useDeleteFund } = useFunds();
  const deleteMutation = useDeleteFund();

  // Dialog/Sheet states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedFund, setSelectedFund] = useState<Fund | null>(null);

  // Data fetching
  const { data: funds = [], isLoading: isFundsLoading } = useAllFunds(
    organisation?.id || '',
  );

  const handleGenerateSessions = (fund: Fund) => {
    setSelectedFund(fund);
    setIsGenerateOpen(true);
  };

  const handleEdit = (fund: Fund) => {
    setSelectedFund(fund);
    setIsCreateOpen(true);
  };

  const handleDelete = (fund: Fund) => {
    setSelectedFund(fund);
    setIsDeleteOpen(true);
  };

  const confirmDelete = () => {
    if (selectedFund) {
      deleteMutation.mutate(selectedFund.id, {
        onSuccess: () => {
          setIsDeleteOpen(false);
          setSelectedFund(null);
        },
      });
    }
  };

  const handleCloseGenerate = () => {
    setIsGenerateOpen(false);
    setSelectedFund(null);
  };

  const handleCloseCreate = () => {
    setIsCreateOpen(false);
    setSelectedFund(null);
  };

  const columns = getColumns({
    onGenerateSessions: handleGenerateSessions,
    onEdit: handleEdit,
    onDelete: handleDelete,
  });

  if (isOrgLoading) {
    return (
      <div className="flex flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  if (!organisation) {
    return (
      <div className="flex h-full items-center justify-center">
        <p>Please log in to view funds.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      <PageHeader
        title="Funds"
        subtitle="Manage your organization's funds and contributions."
        actions={
          <Button
            onClick={() => {
              setSelectedFund(null);
              setIsCreateOpen(true);
            }}
            className="h-10 gap-2 px-6 font-bold"
          >
            <Plus className="h-4 w-4" />
            Create Fund
          </Button>
        }
      />

      <Card className="rounded-sm border-none bg-gray-50/50 p-1 shadow-none">
        <DataTable
          columns={columns}
          data={
            Array.isArray(funds)
              ? funds
              : (funds as unknown as { data: Fund[] })?.data || []
          }
          isLoading={isFundsLoading}
          searchKey="name"
          showPagination={false}
        />
      </Card>

      <CreateFundSheet
        isOpen={isCreateOpen}
        onClose={handleCloseCreate}
        initialData={selectedFund}
      />

      <GenerateSessionSheet
        fund={selectedFund}
        isOpen={isGenerateOpen}
        onClose={handleCloseGenerate}
      />

      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              fund &quot;{selectedFund?.name}&quot; and remove your data from
              our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSelectedFund(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
