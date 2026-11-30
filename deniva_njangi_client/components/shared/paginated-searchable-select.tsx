'use client';

import * as React from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';

interface PaginatedSearchableSelectProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  options: Record<string, any>[];
  value?: string | string[];
  onValueChange: (value: string | string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  loading?: boolean;
  onSearch?: (term: string) => void;
  totalPages?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  labelKey: string;
  valueKey: string;
  emptyMessage?: string;
  multiSelect?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function PaginatedSearchableSelect({
  options,
  value,
  onValueChange,
  placeholder = 'Select option...',
  searchPlaceholder = 'Search...',
  loading,
  onSearch,
  totalPages = 1,
  currentPage = 1,
  onPageChange,
  labelKey,
  valueKey,
  emptyMessage = 'No results found.',
  multiSelect = false,
  onOpenChange,
}: PaginatedSearchableSelectProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);

  const handleOpenChange = (open: boolean) => {
    setInternalOpen(open);
    onOpenChange?.(open);
  };

  const handleSelect = (selectedValue: string) => {
    if (multiSelect) {
      const currentValues = Array.isArray(value) ? value : [];
      const newValues = currentValues.includes(selectedValue)
        ? currentValues.filter((v) => v !== selectedValue)
        : [...currentValues, selectedValue];
      onValueChange(newValues);
    } else {
      onValueChange(selectedValue);
      handleOpenChange(false);
    }
  };

  const getLabel = () => {
    if (multiSelect) {
      if (!value || (Array.isArray(value) && value.length === 0))
        return placeholder;
      return `${(value as string[]).length} selected`;
    }
    const selected = options.find((opt) => opt[valueKey] === value);
    return selected ? String(selected[labelKey]) : placeholder;
  };

  return (
    <Popover open={internalOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={internalOpen}
          className="w-full justify-between"
        >
          {getLabel()}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={searchPlaceholder}
            onValueChange={onSearch}
          />
          <CommandList>
            {loading ? (
              <div className="py-6 text-center text-sm">Loading...</div>
            ) : (
              <>
                <CommandEmpty>{emptyMessage}</CommandEmpty>
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={String(option[valueKey])}
                      value={String(option[valueKey])}
                      onSelect={() => handleSelect(String(option[valueKey]))}
                    >
                      <Check
                        className={cn(
                          'mr-2 h-4 w-4',
                          (
                            multiSelect
                              ? Array.isArray(value) &&
                                value.includes(String(option[valueKey]))
                              : value === String(option[valueKey])
                          )
                            ? 'opacity-100'
                            : 'opacity-0',
                        )}
                      />
                      {String(option[labelKey])}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
          {totalPages > 1 && (
            <div className="border-t p-2">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentPage === 1}
                      onClick={() => onPageChange?.(currentPage - 1)}
                      className="px-2"
                    >
                      <PaginationPrevious className="h-4 w-4" />
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <span className="text-xs">
                      Page {currentPage} of {totalPages}
                    </span>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={currentPage === totalPages}
                      onClick={() => onPageChange?.(currentPage + 1)}
                      className="px-2"
                    >
                      <PaginationNext className="h-4 w-4" />
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
