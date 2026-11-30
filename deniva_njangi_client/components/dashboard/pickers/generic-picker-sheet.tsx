import React, { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

interface GenericPickerSheetProps<T> {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  data: T[];
  isLoading: boolean;
  renderItem: (item: T) => React.ReactNode;
  onSearch?: (query: string) => void;
  // Pagination
  page?: number;
  onPageChange?: (page: number) => void;
  hasNextPage?: boolean; // Simple pagination control
}

export function GenericPickerSheet<T>({
  open,
  onClose,
  title,
  description,
  data,
  isLoading,
  renderItem,
  onSearch,
  page = 1,
  onPageChange,
  hasNextPage = false,
}: GenericPickerSheetProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');

  // Debounce search if needed, or just pass directly
  useEffect(() => {
    if (onSearch) {
      const timer = setTimeout(() => {
        onSearch(searchQuery);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [searchQuery, onSearch]);

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent
        side="right"
        className="flex h-full flex-col p-6 sm:max-w-md"
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="mt-4 flex flex-1 flex-col space-y-4 overflow-hidden">
          {/* Search Bar */}
          <div className="relative">
            <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
            <Input
              type="search"
              placeholder="Search..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* List Content */}
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : data.length === 0 ? (
              <div className="text-muted-foreground flex h-40 flex-col items-center justify-center">
                <p>No items found</p>
              </div>
            ) : (
              data.map((item, index) => (
                <div key={index}>{renderItem(item)}</div>
              ))
            )}
          </div>

          {/* Pagination Controls */}
          {onPageChange && (
            <div className="mt-auto flex items-center justify-between border-t pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(Math.max(1, page - 1))}
                disabled={page <= 1 || isLoading}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="text-muted-foreground text-sm font-medium">
                Page {page}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(page + 1)}
                disabled={!hasNextPage || isLoading}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
