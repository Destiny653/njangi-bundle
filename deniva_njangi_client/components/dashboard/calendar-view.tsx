'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
  Loader2,
  FileText,
  Image as ImageIcon,
  AlertCircle,
  Phone,
  Plus,
  ChevronLeft,
  ChevronRight,
  Download,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Session } from '@/lib/schemas/index.schema';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
  Table,
} from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useSessions } from '@/hooks/use-sessions';
import { useMembers } from '@/hooks/use-members';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useSessionStore } from '@/stores/session-store';

interface CalendarViewProps {
  sessions: Session[];
  meetingFrequency?:
    | 'daily'
    | 'weekly'
    | 'biweekly'
    | 'monthly'
    | 'quarterly'
    | 'annually';
  onSessionClick?: (sessionId: string) => void;
  onRecordContribution?: (memberId: string) => void;
}

export function CalendarView({
  sessions,
  onSessionClick,
  onRecordContribution,
}: CalendarViewProps) {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [memberPage, setMemberPage] = useState(1);
  const MEM_LIMIT = 10;

  const { setActiveSession } = useSessionStore();

  // Custom hook to fetch session details
  const { useSessionById } = useSessions();
  const { useAllMembers } = useMembers();

  // Fetch details only when a session is selected
  const {
    data: sessionDetail,
    isLoading: isLoadingSession,
    isError: isSessionError,
    error: sessionError,
  } = useSessionById(selectedSessionId || '');

  // Update store when session detail changes
  useEffect(() => {
    if (sessionDetail) {
      setActiveSession(
        sessionDetail.id,
        sessionDetail.code,
        sessionDetail.date,
      );
    } else if (selectedSessionId) {
      // Fallback to update session ID even if details aren't loaded yet
      const s = sessions.find((s) => s.id === selectedSessionId);
      if (s) {
        setActiveSession(s.id, s.code, s.date);
      }
    }
  }, [sessionDetail, selectedSessionId, sessions, setActiveSession]);

  // Fetch all members
  const { data: allMembers, isLoading: isLoadingMembers } = useAllMembers(
    memberPage,
    MEM_LIMIT,
  );

  // Consolidated loading/error states
  const isLoading = isLoadingSession || isLoadingMembers;
  const isError = isSessionError;
  const error = sessionError;

  // Set initial selected session to the first one available if not set
  useEffect(() => {
    if (sessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(sessions[0].id);
    }
  }, [sessions, selectedSessionId]);

  if (sessions.length === 0) {
    return (
      <Card className="text-muted-foreground flex h-[200px] flex-col items-center justify-center border-dashed p-6 text-center">
        <div className="bg-muted mb-3 rounded-full p-3">
          <AlertCircle className="h-6 w-6" />
        </div>
        <p>No sessions found for this period.</p>
      </Card>
    );
  }

  const totalAmount =
    sessionDetail?.contributions?.reduce(
      (acc, curr) => acc + Number(curr.amount || 0),
      0,
    ) || 0;

  return (
    <div className="space-y-4">
      {/* Horizontal Scrollable Tabs */}
      <div className="bg-background/95 sticky top-0 z-10 max-w-full border-b pb-2">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex w-max space-x-4 p-4">
            {sessions.map((session) => {
              const isSelected = selectedSessionId === session.id;
              const dateObj = new Date(session.date);
              const hasBeneficiary = session.beneficiary?.name;

              return (
                <div
                  key={session.id}
                  onClick={() => setSelectedSessionId(session.id)}
                  className={cn(
                    'group hover:border-primary/50 hover:bg-accent/50 relative flex min-w-[200px] shrink-0 cursor-pointer justify-between rounded-md border p-3 transition-all',
                    isSelected && 'ring-primary border-primary ring-2',
                  )}
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex flex-col">
                      <span className="text-muted-foreground text-xs font-semibold uppercase">
                        {format(dateObj, 'MMM')}
                      </span>
                      <span className="font-mono text-xl leading-none font-bold tracking-tight">
                        {format(dateObj, 'dd')}
                      </span>
                    </div>
                    {/* Status Dot */}
                    <div
                      className={cn(
                        'ring-background h-2.5 w-2.5 rounded-full ring-2',
                        session.status === 'completed'
                          ? 'bg-green-500'
                          : session.status === 'ongoing'
                            ? 'bg-blue-500'
                            : session.status === 'cancelled'
                              ? 'bg-red-500'
                              : 'bg-yellow-500',
                      )}
                      title={session.status}
                    />
                  </div>

                  <div className="mt-auto">
                    {hasBeneficiary ? (
                      <div className="flex flex-col gap-1">
                        <span
                          className="truncate text-sm leading-none font-medium"
                          title={session.beneficiary.name || ''}
                        >
                          {session.beneficiary.name}
                        </span>
                        {session.beneficiary.phone && (
                          <span className="text-muted-foreground flex items-center gap-1.5 text-[10px]">
                            <Phone className="h-3 w-3 shrink-0" />
                            <span className="truncate">
                              {session.beneficiary.phone}
                            </span>
                          </span>
                        )}
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="hover:border-primary hover:text-primary h-8 w-full gap-1.5 border-dashed text-xs shadow-none"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSessionId(session.id);
                          if (onSessionClick) onSessionClick(session.id);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Select Beneficiary
                      </Button>
                    )}
                  </div>

                  {/* Active Indicator Strip */}
                  {isSelected && (
                    <div className="bg-primary absolute inset-x-0 bottom-0 h-1 rounded-b-[inherit]" />
                  )}
                </div>
              );
            })}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Content Area - Session Details Table */}
      <Card className="rounded-sm border-none shadow-none">
        <div className="flex items-center justify-between border-b px-6 py-2">
          <h3 className="text-lg font-semibold">Members</h3>

          <div className="flex items-center gap-4">
            <Button size="sm" variant="outline" className="h-8 gap-2">
              <Download className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Generate Report
              </span>
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs font-medium">
                Page {allMembers?.page || 1} of {allMembers?.totalPages || 1}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={memberPage === 1 || isLoadingMembers}
                  onClick={() => setMemberPage(memberPage - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={!allMembers?.hasNext || isLoadingMembers}
                  onClick={() => setMemberPage(memberPage + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-muted-foreground flex flex-col items-center justify-center py-16">
              <Loader2 className="text-primary mb-4 h-8 w-8 animate-spin" />
              <p>Loading details...</p>
            </div>
          ) : isError ? (
            <div className="text-destructive flex flex-col items-center justify-center py-16">
              <AlertCircle className="mb-2 h-8 w-8" />
              <p>Failed to load details.</p>
              <p className="mt-1 text-sm opacity-80">
                {error?.message || 'Unknown error occurred'}
              </p>
            </div>
          ) : !allMembers?.data || allMembers.data.length === 0 ? (
            <div className="text-muted-foreground flex flex-col items-center justify-center py-16">
              <div className="bg-muted mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                <FileText className="h-6 w-6 opacity-50" />
              </div>
              <p className="font-medium">No members found</p>
              <p className="text-sm opacity-70">
                Add members to your organization to start tracking
                contributions.
              </p>
            </div>
          ) : (
            <div className="relative w-full overflow-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-primary hover:bg-primary/90 text-primary-foreground h-9">
                    <TableHead className="text-primary-foreground w-[60px]">
                      #
                    </TableHead>
                    <TableHead className="text-primary-foreground">
                      Member
                    </TableHead>
                    <TableHead className="text-primary-foreground">
                      Type
                    </TableHead>
                    <TableHead className="text-primary-foreground hidden sm:table-cell">
                      Channel
                    </TableHead>
                    <TableHead className="text-primary-foreground hidden md:table-cell">
                      Date
                    </TableHead>
                    <TableHead className="text-primary-foreground">
                      Status
                    </TableHead>
                    <TableHead className="text-primary-foreground text-right">
                      Attachment
                    </TableHead>
                    <TableHead className="text-primary-foreground">
                      Amount
                    </TableHead>
                    <TableHead className="text-primary-foreground text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allMembers?.data && allMembers.data.length > 0 ? (
                    allMembers.data.map((member, index) => {
                      // Find if this member has a contribution in the current session
                      const contribution = sessionDetail?.contributions?.find(
                        (c) => c.member.id === member.id,
                      );

                      const memberName =
                        member.name || member.user?.name || 'Unknown Member';
                      const memberPhone = member.phone || member.user?.phone;

                      return (
                        <TableRow key={member.id} className="hover:bg-muted/30">
                          <TableCell className="text-muted-foreground font-medium">
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="hidden h-8 w-8 border sm:flex">
                                <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                                  {memberName.charAt(0) ||
                                    member.alias?.charAt(0) ||
                                    'M'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex flex-col">
                                <span className="text-sm font-medium">
                                  {memberName}
                                </span>
                                {memberPhone && (
                                  <span className="text-muted-foreground text-xs">
                                    {memberPhone}
                                  </span>
                                )}
                                {member.alias && (
                                  <span className="text-muted-foreground hidden text-xs sm:inline">
                                    <span className="opacity-70">Alias:</span>{' '}
                                    {member.alias}
                                  </span>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          {/* Contribution Data Fields - Conditional Rendering */}
                          <TableCell>
                            {contribution ? (
                              <Badge
                                variant="secondary"
                                className="bg-muted text-muted-foreground/80 hover:bg-muted border-transparent font-normal whitespace-nowrap"
                              >
                                {contribution.type}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground/30">
                                -
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="hidden sm:table-cell">
                            {contribution ? (
                              <span className="text-muted-foreground text-sm capitalize">
                                {contribution.channel?.replace('_', ' ') || '-'}
                              </span>
                            ) : (
                              <span className="text-muted-foreground/30">
                                -
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="hidden md:table-cell">
                            {contribution ? (
                              <div className="text-muted-foreground flex flex-col text-xs">
                                <span>
                                  {format(
                                    new Date(contribution.createdAt),
                                    'MMM d',
                                  )}
                                </span>
                                <span>
                                  {format(
                                    new Date(contribution.createdAt),
                                    'p',
                                  )}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground/30">
                                -
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            {contribution ? (
                              <Badge
                                variant="outline"
                                className={cn(
                                  'font-normal whitespace-nowrap capitalize',
                                  contribution.status === 'completed' &&
                                    'border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-900/20 dark:text-green-400',
                                  contribution.status === 'pending' &&
                                    'border-yellow-200 bg-yellow-50 text-yellow-700 dark:border-yellow-900 dark:bg-yellow-900/20 dark:text-yellow-400',
                                  contribution.status === 'failed' &&
                                    'border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-900/20 dark:text-red-400',
                                )}
                              >
                                {contribution.status}
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground/40 border-border/50 border-dashed font-normal"
                              >
                                Not Contributed
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            {contribution ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <ImageIcon className="text-muted-foreground h-4 w-4" />
                              </Button>
                            ) : (
                              <span className="text-muted-foreground/30 px-2">
                                -
                              </span>
                            )}
                          </TableCell>

                          <TableCell>
                            {contribution ? (
                              <span className="font-semibold">
                                {Number(contribution.amount).toLocaleString()}{' '}
                                FCFA
                              </span>
                            ) : (
                              <span className="text-muted-foreground/30 text-sm">
                                0 FCFA
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            {!contribution && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 text-xs font-bold"
                                onClick={() =>
                                  onRecordContribution?.(member.id)
                                }
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Record
                              </Button>
                            )}
                            {contribution &&
                              contribution.status !== 'completed' && (
                                <Badge
                                  variant="secondary"
                                  className="text-[10px] font-normal"
                                >
                                  Processing
                                </Badge>
                              )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="h-24 text-center">
                        No members found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell className="text-right font-bold">
                      Total
                    </TableCell>
                    <TableCell colSpan={6}></TableCell>
                    <TableCell className="font-bold">
                      {totalAmount.toLocaleString()} FCFA
                    </TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
