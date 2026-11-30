'use client';

import React, { createContext, useContext, useState } from 'react';
import { RecordTransactionSheet } from '@/components/transactions/record-transaction-sheet';

interface TransactionSheetContextType {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const TransactionSheetContext = createContext<
  TransactionSheetContextType | undefined
>(undefined);

export function TransactionSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  return (
    <TransactionSheetContext.Provider value={{ open, close, isOpen }}>
      {children}
      <RecordTransactionSheet open={isOpen} onOpenChange={setIsOpen} />
    </TransactionSheetContext.Provider>
  );
}

export function useTransactionSheet() {
  const context = useContext(TransactionSheetContext);
  if (context === undefined) {
    throw new Error(
      'useTransactionSheet must be used within a TransactionSheetProvider',
    );
  }
  return context;
}
