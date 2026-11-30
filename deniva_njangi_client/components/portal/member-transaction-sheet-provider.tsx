'use client';

import React, { createContext, useContext, useState } from 'react';
import { MemberRecordTransactionSheet } from '@/components/portal/member-record-transaction-sheet';
import { useParams } from 'next/navigation';
import { useUserAccounts } from '@/hooks/use-user-dashboard';

interface MemberTransactionSheetContextType {
  open: () => void;
  close: () => void;
  isOpen: boolean;
}

const MemberTransactionSheetContext = createContext<
  MemberTransactionSheetContextType | undefined
>(undefined);

export function MemberTransactionSheetProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const { orgId } = useParams();

  // We need the memberId. We can get it from the user's accounts for this org.
  const { data: accounts = [] } = useUserAccounts({
    organisationId: orgId as string,
  });

  const memberId = accounts.length > 0 ? accounts[0].memberId : '';

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);

  return (
    <MemberTransactionSheetContext.Provider value={{ open, close, isOpen }}>
      {children}
      {memberId && (
        <MemberRecordTransactionSheet
          open={isOpen}
          onOpenChange={setIsOpen}
          memberId={memberId}
          organisationId={orgId as string}
        />
      )}
    </MemberTransactionSheetContext.Provider>
  );
}

export function useMemberTransactionSheet() {
  const context = useContext(MemberTransactionSheetContext);
  if (context === undefined) {
    throw new Error(
      'useMemberTransactionSheet must be used within a MemberTransactionSheetProvider',
    );
  }
  return context;
}
