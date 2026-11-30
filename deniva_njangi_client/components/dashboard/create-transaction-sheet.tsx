'use client';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';

interface CreateTransactionSheetProps {
  open: boolean;
  onClose: () => void;
}

export function CreateTransactionSheet({
  open,
  onClose,
}: CreateTransactionSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Create Transaction</SheetTitle>
          <SheetDescription>
            This feature is currently under maintenance. Please try again later.
          </SheetDescription>
        </SheetHeader>
        <div className="text-muted-foreground flex h-40 items-center justify-center">
          Transaction creation is temporarily disabled.
        </div>
      </SheetContent>
    </Sheet>
  );
}
