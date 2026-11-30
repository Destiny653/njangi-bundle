'use client';

import { format } from 'date-fns';

import * as React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { Plus, Users } from '@phosphor-icons/react';

import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Trash, Shield, RefreshCw } from 'lucide-react';
import {
  useMembers,
  useAllMembers as useAllMembersHook,
} from '@/hooks/use-members';
import { useAllFunds } from '@/hooks/use-funds';
import { useOrg } from '@/contexts/org-context';
import { Member } from '@/lib/schemas/member.schema';
import { AddMemberForm } from '@/components/forms/member-form/add-member-form';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { LoanApplicationSheet } from '@/components/sheets/loan-application-sheet';
import { MemberLoanDetailsSheet } from '@/components/sheets/member-loan-details-sheet';
import { HandCoins, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MembersPage() {
  const { organisation } = useOrg();
  const [isOpen, setIsOpen] = React.useState(false);
  const [loanSheetOpen, setLoanSheetOpen] = React.useState(false);
  const [detailsSheetOpen, setDetailsSheetOpen] = React.useState(false);
  const [selectedMember, setSelectedMember] = React.useState<Member | null>(
    null,
  );

  const { useAllMembers } = useMembers();
  const { data: members, isLoading } = useAllMembers();

  // Fetch all members for the guarantors list (non-paginated for the sheet)
  const { data: allMembersData, isLoading: loadingAllMembers } =
    useAllMembersHook(1, 1000, {
      enabled: loanSheetOpen,
    });

  const { data: fundsData, isLoading: loadingFunds } = useAllFunds(
    organisation?.id || selectedMember?.organisationId || '',
    {
      enabled: loanSheetOpen,
    },
  );

  const columns: ColumnDef<Member>[] = [
    {
      accessorKey: 'user.code',
      header: 'Code',
      cell: ({ row }) => (
        <span className="text-muted-foreground font-mono text-xs">
          {row.original.user?.code || '—'}
        </span>
      ),
    },
    {
      accessorKey: 'user.name',
      header: 'Name',
      cell: ({ row }) => (
        <div className="font-medium text-gray-900">
          {row.original.user?.name || '—'}
        </div>
      ),
    },
    {
      accessorKey: 'alias',
      header: 'Alias',
      cell: ({ row }) => <div>{row.getValue('alias') || '—'}</div>,
    },
    {
      accessorKey: 'user.email',
      header: 'Email / Phone',
      cell: ({ row }) => (
        <div className="flex flex-col text-sm">
          <span className="text-gray-900">{row.original.user?.email}</span>
          <span className="text-muted-foreground text-xs">
            {row.original.user?.phone}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => {
        const role = row.getValue('role') as string;
        let colorClass = 'bg-primary/10 text-primary';

        if (role === 'admin') colorClass = 'bg-purple-100 text-purple-700';
        if (role === 'moderator') colorClass = 'bg-blue-100 text-blue-700';

        return (
          <div
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
              colorClass,
            )}
          >
            {role}
          </div>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        let colorClass = 'bg-gray-100 text-gray-800';

        if (status === 'active') colorClass = 'bg-green-100 text-green-800';
        if (status === 'suspended') colorClass = 'bg-red-100 text-red-800';
        if (status === 'pending') colorClass = 'bg-yellow-100 text-yellow-800';

        return (
          <div
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${colorClass}`}
          >
            {status}
          </div>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Joined',
      cell: ({ row }) => {
        const dateValue = row.getValue('createdAt');
        const date = dateValue ? new Date(dateValue as string | Date) : null;
        return (
          <div className="text-muted-foreground text-xs">
            {date ? format(date, 'MMM d, yyyy') : '—'}
          </div>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const member = row.original;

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
              <DropdownMenuItem
                onClick={() => navigator.clipboard.writeText(member.id)}
              >
                Copy ID
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigator.clipboard.writeText(member.userId)}
              >
                Copy User ID
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer text-indigo-600 focus:text-indigo-600"
                onClick={() => {
                  setSelectedMember(member);
                  setDetailsSheetOpen(true);
                }}
              >
                <UserCircle className="mr-2 h-4 w-4" />
                View Member Details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer text-blue-600 focus:text-blue-600">
                <Shield className="mr-2 h-4 w-4" />
                Update Permissions
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer text-green-600 focus:text-green-600">
                <RefreshCw className="mr-2 h-4 w-4" />
                Update Status
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-primary focus:text-primary cursor-pointer"
                onClick={() => {
                  setSelectedMember(member);
                  setLoanSheetOpen(true);
                }}
              >
                <HandCoins className="mr-2 h-4 w-4" />
                Apply for Loan
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-600">
                <Trash className="mr-2 h-4 w-4" />
                Remove Member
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
        title="Members"
        subtitle="Manage your organization members, roles, and permissions."
        actions={
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button className="h-10 gap-2 px-6 font-bold">
                <Plus weight="bold" className="h-4 w-4" />
                Add Member
              </Button>
            </SheetTrigger>
            <SheetContent className="p-6 sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Add New Member</SheetTitle>
                <SheetDescription>
                  Invite a new member to join your Njangi organization.
                </SheetDescription>
              </SheetHeader>
              <AddMemberForm onSuccess={() => setIsOpen(false)} />
            </SheetContent>
          </Sheet>
        }
      />

      <Card className="rounded-sm border-none bg-gray-50/50 p-1 shadow-none">
        <DataTable
          columns={columns}
          data={members?.data || []}
          isLoading={isLoading}
          searchKey="alias"
        />
      </Card>

      <MemberLoanDetailsSheet
        member={selectedMember}
        open={detailsSheetOpen}
        onOpenChange={setDetailsSheetOpen}
      />

      <LoanApplicationSheet
        member={selectedMember}
        open={loanSheetOpen}
        onOpenChange={setLoanSheetOpen}
        members={allMembersData?.data || []}
        funds={fundsData || []}
        loading={loadingAllMembers || loadingFunds}
      />

      {(!members?.data || members.data.length === 0) && !isLoading && (
        <div className="flex h-[300px] flex-col items-center justify-center rounded-xl border border-dashed text-center">
          <div className="bg-primary/10 mb-4 rounded-full p-4">
            <Users size={32} className="text-primary" />
          </div>
          <h3 className="text-xl font-semibold">No members found</h3>
          <p className="text-muted-foreground mt-2 max-w-sm">
            You haven&apos;t added any members to your organization yet. Click
            the button above to get started.
          </p>
        </div>
      )}
    </div>
  );
}
