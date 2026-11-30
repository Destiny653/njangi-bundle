import React, { useState, useMemo } from 'react';
import { GenericPickerSheet } from './generic-picker-sheet';
import { useMembers } from '@/hooks/use-members';
import { useSessions } from '@/hooks/use-sessions';
import { useAccounts } from '@/hooks/use-accounts';
import { Account, Member, Session } from '@/lib/schemas/index.schema';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Wallet } from 'lucide-react';
import { format } from 'date-fns';

type PickerType = 'member' | 'session' | 'account';

interface UnifiedPickerSheetProps {
  open: boolean;
  onClose: () => void;
  type: PickerType;
  onSelect: (item: Member | Session | Account) => void;
  contextId?: string | null; // e.g., memberId for account picker
}

export function UnifiedPickerSheet(props: UnifiedPickerSheetProps) {
  const { open, type } = props;

  // Conditionally render the correct adapter based on type.
  // This ensures hooks are called consistently within each component.
  if (!open) return null; // Optimization: don't mount contents if closed

  if (type === 'member') {
    return <MemberPickerAdapter {...props} />;
  }
  if (type === 'session') {
    return <SessionPickerAdapter {...props} />;
  }
  if (type === 'account') {
    return <AccountPickerAdapter {...props} />;
  }
  return null;
}

// --- Adapters ---

function MemberPickerAdapter({
  open,
  onClose,
  onSelect,
}: UnifiedPickerSheetProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 20;

  const { useAllMembers, useSearchMembers } = useMembers();

  // Default fetch
  const { data: membersResponse, isLoading: isAllLoading } = useAllMembers(
    1,
    100,
  );
  const members = membersResponse?.data || [];

  // Search fetch
  const { data: searchResultsResponse, isLoading: isSearchLoading } =
    useSearchMembers(search);
  const searchResults = searchResultsResponse || [];

  const dataToShow = (search ? searchResults : members) as Member[];
  const isLoading = search ? isSearchLoading : isAllLoading;

  // Client-side pagination logic
  const paginatedData = useMemo(() => {
    if (!Array.isArray(dataToShow)) return [];
    const start = (page - 1) * limit;
    return dataToShow.slice(start, start + limit);
  }, [dataToShow, page]);

  const hasNextPage = page * limit < (dataToShow?.length || 0);

  return (
    <GenericPickerSheet<Member>
      open={open}
      onClose={onClose}
      title="Select Member"
      description="Choose a member for this transaction."
      data={paginatedData}
      isLoading={isLoading}
      onSearch={setSearch}
      page={page}
      onPageChange={setPage}
      hasNextPage={hasNextPage}
      renderItem={(member) => (
        <Button
          key={member.id}
          variant="outline"
          className="mb-2 h-auto w-full justify-start gap-3 py-3"
          onClick={() => {
            onSelect(member);
            onClose();
          }}
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback>
              {member.user?.name?.charAt(0) || member.alias?.charAt(0) || 'M'}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col items-start truncate">
            <span className="w-full truncate text-left text-sm font-semibold">
              {member.user?.name || member.alias || 'Unknown'}
            </span>
            <span className="text-muted-foreground w-full truncate text-left text-xs">
              {member.user?.email || member.role}
            </span>
          </div>
        </Button>
      )}
    />
  );
}

function SessionPickerAdapter({
  open,
  onClose,
  onSelect,
}: UnifiedPickerSheetProps) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 20;
  const { useAllSessions } = useSessions();
  // Fetch a larger set for client-side search within reasonable bounds
  const { data: sessionData, isLoading } = useAllSessions(
    1,
    100,
    undefined,
    undefined,
  );

  const sessions = useMemo(() => {
    if (!sessionData) return [];
    return sessionData.data || [];
  }, [sessionData]);

  const filteredData = useMemo(() => {
    let data = sessions;
    if (search) {
      const lower = search.toLowerCase();
      data = data.filter(
        (s) =>
          s.code?.toLowerCase().includes(lower) ||
          s.beneficiary?.name?.toLowerCase().includes(lower) ||
          s.status?.toLowerCase().includes(lower),
      );
    }
    return data;
  }, [sessions, search]);

  const paginatedData = useMemo(() => {
    const start = (page - 1) * limit;
    return filteredData.slice(start, start + limit);
  }, [filteredData, page]);

  const hasNextPage = page * limit < filteredData.length;

  return (
    <GenericPickerSheet<Session>
      open={open}
      onClose={onClose}
      title="Select Session"
      description="Choose a session to link."
      data={paginatedData}
      isLoading={isLoading}
      onSearch={setSearch}
      page={page}
      onPageChange={setPage}
      hasNextPage={hasNextPage}
      renderItem={(session) => (
        <Button
          key={session.id}
          variant="outline"
          className="mb-2 h-auto w-full flex-col items-start justify-start gap-1 py-3"
          onClick={() => {
            onSelect(session);
            onClose();
          }}
        >
          <div className="flex w-full items-center justify-between">
            <span className="font-semibold">
              {format(new Date(session.date), 'MMM d, yyyy')}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs capitalize ${
                session.status === 'completed'
                  ? 'bg-green-100 text-green-700'
                  : session.status === 'ongoing'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
              }`}
            >
              {session.status}
            </span>
          </div>
          <span className="text-muted-foreground w-full truncate text-left text-xs">
            Code: {session.code} |{' '}
            {session.beneficiary?.name
              ? `Beneficiary: ${session.beneficiary.name}`
              : 'No Beneficiary'}
          </span>
        </Button>
      )}
    />
  );
}

function AccountPickerAdapter({
  open,
  onClose,
  onSelect,
  contextId: memberId,
}: UnifiedPickerSheetProps) {
  const [search, setSearch] = useState('');

  const { useAccountsByMember } = useAccounts();
  const { data: accountsResponse, isLoading } = useAccountsByMember(
    memberId || '',
  );
  const accounts = useMemo(
    () => accountsResponse?.data || [],
    [accountsResponse],
  );

  const filteredData = useMemo(() => {
    let data = accounts as Account[];
    if (search) {
      const lower = search.toLowerCase();
      data = data.filter((a) => a.id.toLowerCase().includes(lower));
    }
    return data;
  }, [accounts, search]);

  return (
    <GenericPickerSheet<Account>
      open={open}
      onClose={onClose}
      title="Select Account"
      description={memberId ? 'Choose an account.' : 'Select a member first.'}
      data={filteredData} // Accounts are usually few, no need for complex pagination
      isLoading={isLoading && !!memberId}
      onSearch={setSearch}
      renderItem={(account) => (
        <Button
          key={account.id}
          variant="outline"
          className="mb-2 h-auto w-full justify-start gap-3 py-3"
          onClick={() => {
            onSelect(account);
            onClose();
          }}
        >
          <div className="bg-primary/10 rounded-full p-2">
            <Wallet className="text-primary h-4 w-4" />
          </div>
          <div className="flex flex-col items-start">
            <span className="text-sm font-semibold">
              Account ID: ...{account.id.slice(-8)}
            </span>
            <span className="text-muted-foreground text-xs">
              Balance: {Number(account.balance).toLocaleString()} XAF
            </span>
          </div>
        </Button>
      )}
    />
  );
}
