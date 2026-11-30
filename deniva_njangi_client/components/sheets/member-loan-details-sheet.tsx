'use client';

import { format } from 'date-fns';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useLoansByMember, useRepayLoan } from '@/hooks/use-loans';
import { Member } from '@/lib/schemas/member.schema';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import * as React from 'react';
import {
  HandCoins,
  Timer,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Receipt,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MemberLoanDetailsSheetProps {
  member: Member | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MemberLoanDetailsSheet({
  member,
  open,
  onOpenChange,
}: MemberLoanDetailsSheetProps) {
  const {
    data: loans,
    isLoading,
    refetch,
  } = useLoansByMember(member?.id || '');
  const { mutate: repayLoan, isPending: isRepaying } = useRepayLoan();

  const [repayFormOpen, setRepayFormOpen] = React.useState<string | null>(null);
  const [repayAmount, setRepayAmount] = React.useState<number>(0);
  const [repayNotes, setRepayNotes] = React.useState('');

  const handleRepay = (loanId: string) => {
    if (repayAmount <= 0) return;
    repayLoan(
      {
        loanId,
        payload: {
          amount: repayAmount,
          notes: repayNotes || undefined,
        },
      },
      {
        onSuccess: () => {
          setRepayFormOpen(null);
          setRepayAmount(0);
          setRepayNotes('');
          refetch();
        },
      },
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'disbursed':
      case 'repaid':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'rejected':
      case 'overdue':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
      case 'disbursed':
      case 'repaid':
        return <CheckCircle2 className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      case 'overdue':
        return <AlertCircle className="h-4 w-4" />;
      case 'pending':
        return <Timer className="h-4 w-4" />;
      default:
        return <HandCoins className="h-4 w-4" />;
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="p-0 sm:max-w-xl">
        <div className="flex h-full flex-col">
          <SheetHeader className="border-b p-6">
            <SheetTitle className="flex items-center gap-2">
              <HandCoins className="text-primary h-5 w-5" />
              Loan History
            </SheetTitle>
            <SheetDescription>
              Loan applications and status for{' '}
              {member?.user?.name || member?.alias || 'this member'}.
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 p-6">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-muted h-32 w-full animate-pulse rounded-lg"
                  />
                ))}
              </div>
            ) : !loans || loans.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <HandCoins className="text-muted-foreground/20 mb-4 h-12 w-12" />
                <h3 className="text-lg font-medium">No Loans Found</h3>
                <p className="text-muted-foreground text-sm">
                  This member has not applied for any loans yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {loans.map((loan) => (
                  <Card
                    key={loan.id}
                    className="overflow-hidden border-gray-100 shadow-sm"
                  >
                    <CardContent className="p-0">
                      <div className="flex items-center justify-between border-b bg-gray-50/50 p-4">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground text-xs font-bold tracking-wider uppercase">
                            {loan.loanNumber || 'New Loan'}
                          </span>
                          <Badge
                            className={cn(
                              'h-5 text-[10px] transition-none',
                              getStatusColor(loan.status),
                            )}
                          >
                            <span className="flex items-center gap-1">
                              {getStatusIcon(loan.status)}
                              {loan.status.replace('_', ' ')}
                            </span>
                          </Badge>
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {format(new Date(loan.createdAt), 'MMM d, yyyy')}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4">
                        <div className="space-y-1">
                          <p className="text-muted-foreground text-[10px] leading-none font-bold uppercase">
                            Principal
                          </p>
                          <p className="text-base font-bold">
                            {new Intl.NumberFormat('en-US').format(
                              Number(loan.principalAmount),
                            )}
                          </p>
                        </div>
                        <div className="space-y-1 text-right">
                          <p className="text-muted-foreground text-[10px] leading-none font-bold tracking-tight uppercase">
                            Interest Rate
                          </p>
                          <p className="text-base font-bold text-blue-600">
                            {loan.interestRate}%
                          </p>
                        </div>

                        <div className="space-y-1">
                          <p className="text-muted-foreground text-[10px] leading-none font-bold uppercase">
                            Installment
                          </p>
                          <p className="text-sm font-semibold">
                            {new Intl.NumberFormat('en-US').format(
                              Number(loan.installmentAmount || 0),
                            )}
                          </p>
                        </div>

                        <div className="space-y-1 text-right">
                          <p className="text-muted-foreground text-[10px] leading-none font-bold uppercase">
                            Frequency
                          </p>
                          <p className="text-sm font-semibold capitalize">
                            {loan.repaymentFrequency}
                          </p>
                        </div>

                        <div className="text-muted-foreground col-span-2 mt-1 flex items-center justify-between border-t border-gray-50 pt-1 pt-2 text-[11px]">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Timer className="h-3.5 w-3.5" />
                            <span>
                              {loan.numberOfInstallments} Installments
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 font-medium">
                            <Receipt className="h-3.5 w-3.5" />
                            <span className="text-primary font-bold">
                              {new Intl.NumberFormat('en-US').format(
                                Number(loan.totalAmount || 0),
                              )}{' '}
                              Total
                            </span>
                          </div>
                        </div>
                      </div>

                      {loan.outstandingBalance &&
                        Number(loan.outstandingBalance) > 0 && (
                          <div className="px-4 pb-4">
                            <div className="rounded-lg border border-blue-100/50 bg-blue-50/30 p-3">
                              <div className="mb-1.5 flex items-center justify-between">
                                <span className="text-[10px] font-bold tracking-wider text-blue-700 uppercase">
                                  Outstanding Balance
                                </span>
                                <span className="font-mono text-sm font-black text-blue-900">
                                  {new Intl.NumberFormat('en-US').format(
                                    Number(loan.outstandingBalance),
                                  )}
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-blue-100 shadow-inner">
                                <div
                                  className="h-full rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.4)] transition-all duration-1000 ease-out"
                                  style={{
                                    width: `${Math.min(100, (Number(loan.amountRepaid || 0) / Number(loan.totalAmount || 1)) * 100)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                      <div className="space-y-2 px-4 pb-4">
                        {loan.purpose && (
                          <div className="text-muted-foreground flex gap-2 overflow-hidden text-[11px]">
                            <span className="font-bold whitespace-nowrap text-gray-700">
                              Purpose:
                            </span>
                            <span className="truncate">{loan.purpose}</span>
                          </div>
                        )}
                        {loan.collateral && (
                          <div className="text-muted-foreground flex gap-2 overflow-hidden text-[11px]">
                            <span className="font-bold whitespace-nowrap text-gray-700">
                              Collateral:
                            </span>
                            <span className="truncate">{loan.collateral}</span>
                          </div>
                        )}
                      </div>

                      {/* Action Area */}
                      {(loan.status === 'disbursed' ||
                        loan.status === 'partially_repaid') && (
                        <div className="px-4 pb-4">
                          {repayFormOpen === loan.id ? (
                            <div className="animate-in slide-in-from-top-2 space-y-4 rounded-lg border bg-gray-50 p-4 duration-200">
                              <div className="space-y-2">
                                <Label
                                  htmlFor={`amount-${loan.id}`}
                                  className="text-xs font-bold tracking-wider text-gray-500 uppercase"
                                >
                                  Repayment Amount
                                </Label>
                                <Input
                                  id={`amount-${loan.id}`}
                                  type="number"
                                  placeholder="0.00"
                                  value={repayAmount}
                                  onChange={(e) =>
                                    setRepayAmount(Number(e.target.value))
                                  }
                                  className="font-mono"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label
                                  htmlFor={`notes-${loan.id}`}
                                  className="text-xs font-bold tracking-wider text-gray-500 uppercase"
                                >
                                  Notes
                                </Label>
                                <Textarea
                                  id={`notes-${loan.id}`}
                                  placeholder="e.g. Payment via mobile money"
                                  value={repayNotes}
                                  onChange={(e) =>
                                    setRepayNotes(e.target.value)
                                  }
                                  className="min-h-[60px] text-xs"
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex-1 text-xs"
                                  onClick={() => setRepayFormOpen(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  className="flex-1 text-xs"
                                  onClick={() => handleRepay(loan.id)}
                                  disabled={isRepaying || repayAmount <= 0}
                                >
                                  {isRepaying ? 'Recording...' : 'Confirm'}
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              variant="outline"
                              className="w-full border-indigo-200 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-50 hover:text-indigo-800"
                              onClick={() => {
                                setRepayFormOpen(loan.id);
                                setRepayAmount(
                                  Number(loan.installmentAmount || 0),
                                );
                              }}
                            >
                              <Receipt className="mr-2 h-3.5 w-3.5" />
                              Record Repayment
                            </Button>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </SheetContent>
    </Sheet>
  );
}
