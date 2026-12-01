'use client';

import * as React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { HandCoins, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shared/page-header';
import { DataTable } from '@/components/ui/data-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoanRepayment, Loan } from '@/lib/schemas/loan.schema';
import { cn, formatCurrency } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  MoreHorizontal,
  CheckCircle,
  XCircle,
  HandCoins as HandCoinsIcon,
  Receipt,
  CalendarDays,
  Settings2,
} from 'lucide-react';
import {
  useAllLoans,
  useApproveLoan,
  useRejectLoan,
  useDisburseLoan,
  useRepayLoan,
  useUpdateLoan,
  useRepaymentSchedule,
} from '@/hooks/use-loans';
import { useOrg } from '@/contexts/org-context';
import { useMembers, useMemberById } from '@/hooks/use-members';
import { useFunds } from '@/hooks/use-funds';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getOfficialMeta } from '@/services/auth';
import { enterpriseService } from '@/services/enterprise.service';
import {
  LoanMonitoringPanel,
  NewLoanProductSheet,
  NewLoanSheet,
} from '@/components/loans/loan-sheets';

function MemberName({
  memberId,
  fallback,
}: {
  memberId: string;
  fallback?: string;
}) {
  const { data: member, isLoading } = useMemberById(fallback ? '' : memberId);

  if (fallback) return <div className="font-medium">{fallback}</div>;
  if (isLoading)
    return <div className="bg-muted h-4 w-24 animate-pulse rounded" />;

  return (
    <div className="font-medium">
      {member?.user?.name || member?.alias || '—'}
    </div>
  );
}

export default function LoansPage() {
  const { organisation } = useOrg();
  const { useAllMembers } = useMembers();
  const { data: membersRes } = useAllMembers(1, 100);
  const members = membersRes?.data || [];
  const { useAllFunds } = useFunds();
  const { data: fundsData = [] } = useAllFunds(organisation?.id || '');
  const funds = Array.isArray(fundsData) ? fundsData : [];

  const {
    data: loansData,
    isLoading,
    refetch,
  } = useAllLoans({
    page: 1,
    limit: 50,
  });

  const { data: loanProducts = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['loan-products'],
    queryFn: () => enterpriseService.listLoanProducts(),
  });

  const { data: monitoring, isLoading: loadingMonitoring } = useQuery({
    queryKey: ['loan-monitoring'],
    queryFn: () => enterpriseService.getLoanMonitoring(),
  });

  const approveLoanMutation = useApproveLoan();
  const rejectLoanMutation = useRejectLoan();
  const disburseLoanMutation = useDisburseLoan();
  const repayLoanMutation = useRepayLoan();
  const updateLoanMutation = useUpdateLoan();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [selectedLoan, setSelectedLoan] = React.useState<Loan | any | null>(null);
  const [actionType, setActionType] = React.useState<
    'approve' | 'reject' | 'disburse' | 'repay' | 'schedule' | 'update' | null
  >(null);
  const [openNewLoan, setOpenNewLoan] = React.useState(false);
  const [openNewProduct, setOpenNewProduct] = React.useState(false);
  const [notes, setNotes] = React.useState('');
  const [rejectionReason, setRejectionReason] = React.useState('');
  const [repaymentAmount, setRepaymentAmount] = React.useState<number>(0);

  const { data: scheduleData, isLoading: isLoadingSchedule } =
    useRepaymentSchedule(
      actionType === 'schedule' ? (selectedLoan?.id ?? '') : '',
    );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns: ColumnDef<Loan | any>[] = [
    {
      accessorKey: 'loanNumber',
      header: 'Reference',
      cell: ({ row }) => (
        <div className="font-mono text-xs uppercase">
          {row.getValue('loanNumber') || '—'}
        </div>
      ),
    },
    {
      accessorKey: 'memberId',
      header: 'Member',
      cell: ({ row }) => (
        <MemberName
          memberId={row.original.memberId}
          fallback={row.original.memberName}
        />
      ),
    },
    {
      accessorKey: 'principalAmount',
      header: 'Principal',
      cell: ({ row }) => (
        <div className="font-mono tabular-nums">
          {new Intl.NumberFormat('en-US').format(
            Number(row.getValue('principalAmount')),
          )}
        </div>
      ),
    },
    {
      accessorKey: 'interestRate',
      header: 'Rate (%)',
      cell: ({ row }) => (
        <div className="tabular-nums">{row.getValue('interestRate')}%</div>
      ),
    },
    {
      accessorKey: 'totalAmount',
      header: 'Total Amount',
      cell: ({ row }) => (
        <div className="font-mono font-semibold tabular-nums">
          {new Intl.NumberFormat('en-US').format(
            Number(row.getValue('totalAmount')),
          )}
        </div>
      ),
    },
    {
      accessorKey: 'outstandingBalance',
      header: 'Balance',
      cell: ({ row }) => (
        <div className="font-mono text-blue-700 tabular-nums">
          {new Intl.NumberFormat('en-US').format(
            Number(row.getValue('outstandingBalance')),
          )}
        </div>
      ),
    },
    {
      accessorKey: 'repaymentFrequency',
      header: 'Frequency',
      cell: ({ row }) => (
        <div className="capitalize">{row.getValue('repaymentFrequency')}</div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.getValue('status') as string;
        let colorClass = 'bg-gray-100 text-gray-800';

        if (
          status === 'approved' ||
          status === 'disbursed' ||
          status === 'repaid'
        )
          colorClass = 'bg-green-100 text-green-800';
        if (status === 'rejected' || status === 'overdue')
          colorClass = 'bg-red-100 text-red-800';
        if (status === 'pending') colorClass = 'bg-yellow-100 text-yellow-800';

        return (
          <div
            className={cn(
              'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize',
              colorClass,
            )}
          >
            {status.replace('_', ' ')}
          </div>
        );
      },
    },
    {
      accessorKey: 'maturityDate',
      header: 'Maturity',
      cell: ({ row }) => {
        const dateVal = row.getValue('maturityDate');
        if (!dateVal)
          return <div className="text-muted-foreground text-xs">—</div>;
        return (
          <div className="text-muted-foreground text-xs">
            {format(new Date(dateVal as string), 'MMM d, yyyy')}
          </div>
        );
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const loan = row.original;
        const status = loan.status;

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

              {status === 'pending' && (
                <>
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedLoan(loan);
                      setActionType('approve');
                      setNotes('');
                    }}
                  >
                    <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                    Approve Loan
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setSelectedLoan(loan);
                      setActionType('reject');
                      setRejectionReason('');
                    }}
                  >
                    <XCircle className="mr-2 h-4 w-4 text-red-600" />
                    Reject Loan
                  </DropdownMenuItem>
                </>
              )}

              {status === 'approved' && (
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedLoan(loan);
                    setActionType('disburse');
                    setNotes('');
                  }}
                >
                  <HandCoinsIcon className="mr-2 h-4 w-4 text-blue-600" />
                  Disburse Loan
                </DropdownMenuItem>
              )}

              {(status === 'disbursed' ||
                status === 'partially_repaid' ||
                status === 'overdue') && (
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedLoan(loan);
                    setActionType('repay');
                    setRepaymentAmount(Number(loan.installmentAmount || 0));
                    setNotes('');
                  }}
                >
                  <Receipt className="mr-2 h-4 w-4 text-indigo-600" />
                  Record Repayment
                </DropdownMenuItem>
              )}

              <DropdownMenuItem
                onClick={() => {
                  setSelectedLoan(loan);
                  setActionType('schedule');
                }}
              >
                <CalendarDays className="mr-2 h-4 w-4" />
                View Schedule
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => {
                  setSelectedLoan(loan);
                  setActionType('update');
                  setNotes(loan.notes || '');
                }}
              >
                <Settings2 className="mr-2 h-4 w-4" />
                Update Loan
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const handleApprove = () => {
    if (!selectedLoan) {
      toast.error('No loan selected');
      return;
    }

    const official = getOfficialMeta();
    if (!official?.memberId) {
      toast.error(
        'Official information not available. Please try logging in again.',
      );
      return;
    }

    approveLoanMutation.mutate(
      {
        loanId: selectedLoan.id,
        payload: {
          approvedBy: official.memberId,
          notes: notes || undefined,
        },
      },
      {
        onSuccess: () => {
          setActionType(null);
          setSelectedLoan(null);
          setNotes('');
          refetch();
        },
      },
    );
  };

  const handleDisburse = () => {
    if (!selectedLoan) return;
    disburseLoanMutation.mutate(selectedLoan.id, {
      onSuccess: () => {
        setActionType(null);
        setSelectedLoan(null);
        refetch();
      },
    });
  };

  const handleReject = () => {
    if (!selectedLoan) {
      toast.error('No loan selected');
      return;
    }
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    rejectLoanMutation.mutate(
      {
        loanId: selectedLoan.id,
        payload: {
          rejectionReason: rejectionReason.trim(),
        },
      },
      {
        onSuccess: () => {
          setActionType(null);
          setSelectedLoan(null);
          setRejectionReason('');
          refetch();
        },
      },
    );
  };

  const handleRepay = () => {
    if (!selectedLoan) {
      toast.error('No loan selected');
      return;
    }
    if (repaymentAmount <= 0) {
      toast.error('Please enter a valid repayment amount');
      return;
    }
    repayLoanMutation.mutate(
      {
        loanId: selectedLoan.id,
        payload: {
          amount: repaymentAmount,
          notes: notes || undefined,
        },
      },
      {
        onSuccess: () => {
          setActionType(null);
          setSelectedLoan(null);
          setRepaymentAmount(0);
          setNotes('');
          refetch();
        },
      },
    );
  };

  const handleUpdate = () => {
    if (!selectedLoan) {
      toast.error('No loan selected');
      return;
    }
    updateLoanMutation.mutate(
      {
        loanId: selectedLoan.id,
        values: {
          notes: notes || undefined,
        },
      },
      {
        onSuccess: () => {
          setActionType(null);
          setSelectedLoan(null);
          setNotes('');
          refetch();
        },
      },
    );
  };

  return (
    <div className="space-y-6 py-4">
      <PageHeader
        title="Loans & Credit"
        subtitle="Manage loan applications, configurable loan products, schedules, and portfolio risk monitoring."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setOpenNewProduct(true)}>
              New Loan Product
            </Button>
            <Button onClick={() => setOpenNewLoan(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Loan Application
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="applications" className="space-y-4">
        <TabsList>
          <TabsTrigger value="applications">Loan Applications</TabsTrigger>
          <TabsTrigger value="products">Loan Products</TabsTrigger>
          <TabsTrigger value="monitoring">Portfolio & PAR Monitoring</TabsTrigger>
        </TabsList>

        <TabsContent value="applications" className="space-y-4">
          <Card className="rounded-sm border-none bg-gray-50/50 p-1 shadow-none">
            <DataTable
              columns={columns}
              data={loansData?.data || []}
              isLoading={isLoading}
              searchKey="loanNumber"
            />
          </Card>

          {(!loansData?.data || loansData.data.length === 0) && !isLoading && (
            <div className="flex h-[260px] flex-col items-center justify-center rounded-xl border border-dashed text-center">
              <div className="bg-primary/10 mb-4 rounded-full p-4">
                <HandCoins size={32} className="text-primary" />
              </div>
              <h3 className="text-lg font-semibold">No loan applications found</h3>
              <p className="text-muted-foreground mt-1 max-w-sm text-sm">
                Create a new loan application using the button above.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="products">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configured Loan Products</CardTitle>
              <CardDescription>
                Interest calculation rules, repayment frequency, and eligibility limits.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loadingProducts ? (
                <p className="py-6 text-center text-sm text-zinc-500">
                  Loading products...
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Interest Method</TableHead>
                      <TableHead>Rate</TableHead>
                      <TableHead>Frequency</TableHead>
                      <TableHead className="text-right">Limits</TableHead>
                      <TableHead className="text-right">Late Penalty</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loanProducts.map((p) => (
                      <TableRow key={String(p.id)}>
                        <TableCell className="font-medium">{String(p.name)}</TableCell>
                        <TableCell className="capitalize">
                          {String(p.interestMethod || '').replaceAll('_', ' ')}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {String(p.interestRate)}% ({String(p.ratePeriod)})
                        </TableCell>
                        <TableCell className="capitalize">
                          {String(p.repaymentFrequency || '')}
                        </TableCell>
                        <TableCell className="text-right text-xs tabular-nums">
                          {formatCurrency(String(p.minAmount || 0))} –{' '}
                          {formatCurrency(String(p.maxAmount || 0))}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {String(p.latePenaltyPercent || 0)}%
                        </TableCell>
                      </TableRow>
                    ))}
                    {loanProducts.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="py-8 text-center text-sm text-zinc-500"
                        >
                          No loan products configured yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring">
          <LoanMonitoringPanel
            monitoring={monitoring}
            isLoading={loadingMonitoring}
          />
        </TabsContent>
      </Tabs>

      <NewLoanSheet
        open={openNewLoan}
        onOpenChange={setOpenNewLoan}
        members={members}
        funds={funds}
        products={loanProducts}
      />

      <NewLoanProductSheet
        open={openNewProduct}
        onOpenChange={setOpenNewProduct}
        funds={funds}
      />

      {/* Approval Sheet */}
      <Sheet
        open={actionType === 'approve'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Approve Loan Application</SheetTitle>
            <SheetDescription>
              Approve loan {selectedLoan?.loanNumber} for{' '}
              {formatCurrency(selectedLoan?.principalAmount || 0)}.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="approve-notes">Notes (Optional)</Label>
              <Textarea
                id="approve-notes"
                placeholder="Add any approval notes here..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => setActionType(null)}
              disabled={approveLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleApprove}
              disabled={approveLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              {approveLoanMutation.isPending ? 'Approving...' : 'Confirm Approval'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Disburse Sheet */}
      <Sheet
        open={actionType === 'disburse'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Disburse Approved Loan</SheetTitle>
            <SheetDescription>
              Disbursement posts the principal to the member loan account and generates double-entry ledger lines.
            </SheetDescription>
          </SheetHeader>
          <div className="py-4 text-sm text-zinc-600">
            <p>
              Loan Reference:{' '}
              <strong className="font-mono text-zinc-900">
                {selectedLoan?.loanNumber}
              </strong>
            </p>
            <p className="mt-1">
              Principal Amount:{' '}
              <strong className="text-zinc-900 tabular-nums">
                {formatCurrency(selectedLoan?.principalAmount || 0)}
              </strong>
            </p>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setActionType(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleDisburse}
              disabled={disburseLoanMutation.isPending}
            >
              {disburseLoanMutation.isPending ? 'Disbursing...' : 'Confirm Disbursement'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Rejection Sheet */}
      <Sheet
        open={actionType === 'reject'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Reject Loan Application</SheetTitle>
            <SheetDescription>
              Please provide a reason for rejecting this loan request.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reject-reason">Rejection Reason</Label>
              <Textarea
                id="reject-reason"
                placeholder="Enter reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => setActionType(null)}
              disabled={rejectLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={rejectLoanMutation.isPending || !rejectionReason}
              className="w-full sm:w-auto"
            >
              {rejectLoanMutation.isPending ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Repayment Sheet */}
      <Sheet
        open={actionType === 'repay'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Record Loan Repayment</SheetTitle>
            <SheetDescription>
              Outstanding balance:{' '}
              {formatCurrency(selectedLoan?.outstandingBalance || 0)}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="repay-amount">Repayment Amount</Label>
              <Input
                id="repay-amount"
                type="number"
                placeholder="Enter amount..."
                value={repaymentAmount}
                onChange={(e) => setRepaymentAmount(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="repay-notes">Notes (Optional)</Label>
              <Textarea
                id="repay-notes"
                placeholder="Add any notes here..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => setActionType(null)}
              disabled={repayLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRepay}
              disabled={repayLoanMutation.isPending || repaymentAmount <= 0}
              className="w-full sm:w-auto"
            >
              {repayLoanMutation.isPending ? 'Recording...' : 'Record Repayment'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Repayment Schedule Sheet */}
      <Sheet
        open={actionType === 'schedule'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="overflow-y-auto p-6 sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Repayment Schedule</SheetTitle>
            <SheetDescription>
              Schedule of installments for loan {selectedLoan?.loanNumber}.
            </SheetDescription>
          </SheetHeader>
          <div className="py-4">
            {isLoadingSchedule ? (
              <div className="py-8 text-center">Loading schedule...</div>
            ) : !scheduleData || scheduleData.length === 0 ? (
              <div className="text-muted-foreground py-8 text-center">
                No schedule available.
              </div>
            ) : (
              <div className="overflow-hidden rounded-sm border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">#</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {scheduleData.map((item: LoanRepayment) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">
                          {item.installmentNumber}
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">
                          {format(new Date(item.dueDate), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {new Intl.NumberFormat('en-US').format(
                            Number(item.totalAmount),
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <div
                            className={cn(
                              'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                              item.status === 'paid'
                                ? 'bg-green-100 text-green-700'
                                : item.status === 'overdue'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-gray-100 text-gray-700',
                            )}
                          >
                            {item.status}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Update Loan Sheet */}
      <Sheet
        open={actionType === 'update'}
        onOpenChange={(open) => !open && setActionType(null)}
      >
        <SheetContent className="p-6 sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Update Loan Details</SheetTitle>
            <SheetDescription>
              Update administrative notes for this loan application.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="update-notes">Notes</Label>
              <Textarea
                id="update-notes"
                placeholder="Edit notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[150px]"
              />
            </div>
          </div>
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => setActionType(null)}
              disabled={updateLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpdate}
              disabled={updateLoanMutation.isPending}
              className="w-full sm:w-auto"
            >
              {updateLoanMutation.isPending ? 'Updating...' : 'Save Changes'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
