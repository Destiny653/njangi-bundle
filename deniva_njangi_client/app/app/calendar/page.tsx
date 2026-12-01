'use client';

import React, { useState } from 'react';
import { useSessions } from '@/hooks/use-sessions';
import { useFunds } from '@/hooks/use-funds';
import { CalendarView } from '@/components/dashboard/calendar-view';
import { SessionSheet } from '@/components/dashboard/session-sheet';
import { useOrg } from '@/contexts/org-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Fund } from '@/lib/schemas/index.schema';
import { RecordTransactionSheet } from '@/components/transactions/record-transaction-sheet';

export default function CalendarPage() {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [isRecordTransactionOpen, setIsRecordTransactionOpen] = useState(false);
  const [preselectedMemberId, setPreselectedMemberId] = useState<
    string | undefined
  >(undefined);

  const currentYear = new Date().getFullYear();
  const [filters, setFilters] = useState<{
    fundId: string | undefined;
    year: string;
  }>({
    fundId: undefined,
    year: currentYear.toString(),
  });

  const { organisation, isLoading: isLoadingOrg } = useOrg();
  const { useAllFunds } = useFunds();

  const { data: fundsData = [], isLoading: isLoadingFunds } = useAllFunds(
    organisation?.id || '',
  );

  const funds = React.useMemo(
    () =>
      Array.isArray(fundsData)
        ? fundsData
        : (fundsData as unknown as { data: Fund[] })?.data || [],
    [fundsData],
  );

  const effectiveFundId = filters.fundId || funds[0]?.id;

  const { useAllSessions } = useSessions();
  const { data: sessions = [] } = useAllSessions(
    1,
    100,
    filters.year,
    effectiveFundId,
  );

  if (isLoadingOrg || isLoadingFunds) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col gap-4 p-4 md:p-6">
        <Skeleton className="h-full w-full rounded-lg" />
      </div>
    );
  }

  if (!organisation) {
    return (
      <div className="flex h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 p-4 text-center">
        <h2 className="text-foreground text-2xl font-bold">No Organisation</h2>
        <p className="text-muted-foreground">
          Please log in to access your organisation dashboard.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full min-w-0 flex-col gap-2 overflow-x-hidden overflow-y-auto pt-4">
      <div className="flex items-center gap-2">
        <div className="bg-background flex items-center rounded-md border p-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                year: (parseInt(prev.year) - 1).toString(),
              }))
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-16 text-center font-mono text-sm font-semibold tabular-nums">
            {filters.year}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                year: (parseInt(prev.year) + 1).toString(),
              }))
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {funds.length > 0 && (
        <Tabs
          value={effectiveFundId}
          onValueChange={(fundId) =>
            setFilters((prev) => ({ ...prev, fundId }))
          }
          className="w-full"
        >
          <TabsList className="h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
            {funds.map((fund) => (
              <TabsTrigger
                key={fund.id}
                value={fund.id}
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground border px-4"
              >
                {fund.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      <CalendarView
        sessions={
          Array.isArray(sessions)
            ? sessions
            : (
                sessions as unknown as {
                  data: import('@/lib/schemas/index.schema').Session[];
                }
              )?.data || []
        }
        meetingFrequency="weekly"
        onSessionClick={(id) => setSelectedSessionId(id)}
        onRecordContribution={(memberId) => {
          setPreselectedMemberId(memberId);
          setIsRecordTransactionOpen(true);
        }}
      />

      <SessionSheet
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
      />
      <RecordTransactionSheet
        open={isRecordTransactionOpen}
        onOpenChange={(open) => {
          setIsRecordTransactionOpen(open);
          if (!open) setPreselectedMemberId(undefined);
        }}
        defaultMemberId={preselectedMemberId}
      />
    </div>
  );
}
