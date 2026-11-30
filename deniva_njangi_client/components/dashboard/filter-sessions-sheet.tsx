'use client';

import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFunds } from '@/hooks/use-funds';
import { useOrg } from '@/contexts/org-context';
import { Fund } from '@/lib/schemas/index.schema';
import { Check, Search, Calendar as CalendarIcon, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

interface FilterSessionsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: { fundId: string | undefined; year: string }) => void;
  initialFilters?: { fundId: string | undefined; year: string };
}

interface PaginatedFunds {
  data: Fund[];
  meta?: {
    lastPage: number;
    total: number;
  };
}

export function FilterSessionsSheet({
  isOpen,
  onClose,
  onApply,
  initialFilters,
}: FilterSessionsSheetProps) {
  const { organisation } = useOrg();
  const { useAllFunds } = useFunds();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedFundId, setSelectedFundId] = useState<string | undefined>(
    initialFilters?.fundId,
  );
  const [year, setYear] = useState<string>(
    initialFilters?.year || new Date().getFullYear().toString(),
  );

  // Fetch funds with pagination
  const { data: fundsResponse, isLoading } = useAllFunds(
    organisation?.id || '',
  );

  // Handle data structure (array or paginated object)
  const funds: Fund[] = Array.isArray(fundsResponse)
    ? fundsResponse
    : (fundsResponse as unknown as PaginatedFunds)?.data || [];

  const totalPages =
    (fundsResponse as unknown as PaginatedFunds)?.meta?.lastPage ||
    (funds.length === 10 ? page + 1 : page);

  // Client-side search (since backend doesn't seem to support it yet in this context)
  const filteredFunds = funds.filter((fund) =>
    fund.name.toLowerCase().includes(search.toLowerCase()),
  );

  const handleApply = () => {
    onApply({
      fundId: selectedFundId,
      year: year,
    });
    onClose();
  };

  const handleClear = () => {
    setSelectedFundId(undefined);
    setYear(new Date().getFullYear().toString());
    onApply({
      fundId: undefined,
      year: new Date().getFullYear().toString(),
    });
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="flex w-full flex-col p-6 sm:max-w-[450px]">
        <SheetHeader>
          <SheetTitle>Filter Calendar</SheetTitle>
          <SheetDescription>Filter sessions by fund and year.</SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-6 py-6">
          {/* Year Filter */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Year</h3>
            <div className="relative">
              <CalendarIcon className="text-muted-foreground absolute top-2.5 left-3 h-4 w-4" />
              <Input
                type="number"
                placeholder="Year (e.g. 2024)"
                className="pl-9"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>

          {/* Funds List */}
          <div className="flex flex-1 flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Select Fund</h3>
              {selectedFundId && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => setSelectedFundId(undefined)}
                >
                  Clear Selection
                </Button>
              )}
            </div>

            <div className="relative mb-2">
              <Search className="text-muted-foreground absolute top-2.5 left-3 h-4 w-4" />
              <Input
                placeholder="Search funds..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex-1 overflow-y-auto rounded-md border p-2">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : filteredFunds.length > 0 ? (
                <div className="space-y-1">
                  {filteredFunds.map((fund) => (
                    <div
                      key={fund.id}
                      className={cn(
                        'flex cursor-pointer items-center justify-between rounded-md p-2 text-sm transition-colors',
                        selectedFundId === fund.id
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'hover:bg-muted',
                      )}
                      onClick={() => setSelectedFundId(fund.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-full',
                            selectedFundId === fund.id
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          <Wallet className="h-4 w-4" />
                        </div>
                        <div className="flex flex-col">
                          <span>{fund.name}</span>
                          <span className="text-muted-foreground text-xs">
                            {fund.meetingFrequency}
                          </span>
                        </div>
                      </div>
                      {selectedFundId === fund.id && (
                        <Check className="h-4 w-4" />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
                  No funds found.
                </div>
              )}
            </div>

            {/* Pagination Controls */}
            <div className="mt-2 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Prev
              </Button>
              <div className="text-muted-foreground text-sm">Page {page}</div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={funds.length < 10 && page >= totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={handleClear}>
            Reset
          </Button>
          <Button
            onClick={handleApply}
            className="bg-primary text-primary-foreground"
          >
            Apply Filters
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
