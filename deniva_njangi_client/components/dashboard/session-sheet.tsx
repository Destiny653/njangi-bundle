import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { useSessions } from '@/hooks/use-sessions';
import { useMembers } from '@/hooks/use-members';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  DollarSign,
  StickyNote,
  Check,
  ChevronsUpDown,
} from 'lucide-react';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { CreateContributionDialog } from './create-contribution-dialog';
import { Member } from '@/lib/schemas/index.schema';

interface SessionSheetProps {
  sessionId: string | null;
  onClose: () => void;
}

export function SessionSheet({ sessionId, onClose }: SessionSheetProps) {
  const { useSessionById, useAssignBeneficiary } = useSessions();
  const { useSearchMembers } = useMembers();

  const [openCombobox, setOpenCombobox] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isContributionOpen, setIsContributionOpen] = useState(false);

  const { data: session, isLoading, isError } = useSessionById(sessionId || '');

  const { data: searchResults, isLoading: isSearchLoading } =
    useSearchMembers(searchQuery);

  const assignBeneficiaryMutation = useAssignBeneficiary();

  const isOpen = !!sessionId;

  const contributions = session?.contributions || [];
  const totalCollected = contributions.reduce(
    (sum, c) => sum + Number(c.amount),
    0,
  );

  const handleAssignBeneficiary = (memberId: string) => {
    assignBeneficiaryMutation.mutate(
      {
        id: sessionId!,
        values: { memberId },
      },
      {
        onSuccess: () => {
          setOpenCombobox(false);
        },
      },
    );
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="overflow-y-auto p-6 sm:max-w-md">
          <SheetHeader className="mb-6">
            <SheetTitle className="flex items-center gap-2 text-xl">
              <CalendarIcon className="text-primary h-5 w-5" />
              Session Details
            </SheetTitle>
            <SheetDescription>
              View details for the selected Njangi session.
            </SheetDescription>
          </SheetHeader>

          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : isError || !session ? (
            <div className="flex h-40 flex-col items-center justify-center text-center">
              <p className="text-muted-foreground">
                Failed to load session details.
              </p>
              <Button variant="link" onClick={onClose}>
                Close
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header / Status */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold">
                    {session.title || 'Untitled Session'}
                  </h3>
                  <div className="text-muted-foreground flex items-center gap-1 text-sm">
                    <Clock className="h-3 w-3" />
                    {session.date
                      ? format(new Date(session.date), 'PPP p')
                      : 'No date'}
                  </div>
                </div>
                <Badge
                  variant={
                    session.status === 'completed'
                      ? 'default'
                      : session.status === 'ongoing'
                        ? 'secondary'
                        : 'outline'
                  }
                  className="capitalize"
                >
                  {session.status}
                </Badge>
              </div>

              {/* Financial Info */}
              <div className="bg-muted/30 grid grid-cols-2 gap-4 rounded-lg border p-4">
                <div className="space-y-1">
                  <span className="text-muted-foreground text-xs font-medium uppercase">
                    Total Collected
                  </span>
                  <div className="flex items-center gap-1 text-lg font-bold">
                    <DollarSign className="text-primary h-4 w-4" />
                    {totalCollected.toLocaleString()} XAF
                  </div>
                </div>
                <div className="col-span-2 space-y-1">
                  <span className="text-muted-foreground text-xs font-medium uppercase">
                    Beneficiary
                  </span>

                  <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openCombobox}
                        className="h-9 w-full justify-between"
                        disabled={assignBeneficiaryMutation.isPending}
                      >
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 shrink-0" />
                          <span>
                            {session.beneficiary?.name ||
                              'Select beneficiary...'}
                          </span>
                        </div>
                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[350px] p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Search for a member..."
                          value={searchQuery}
                          onValueChange={setSearchQuery}
                        />
                        <CommandList>
                          {isSearchLoading ? (
                            <div className="text-muted-foreground py-6 text-center text-sm">
                              Searching members...
                            </div>
                          ) : (
                            <>
                              <CommandEmpty>No member found.</CommandEmpty>
                              <CommandGroup>
                                {(searchResults || []).map((member: Member) => (
                                  <CommandItem
                                    key={member.id}
                                    value={member.id}
                                    onSelect={() =>
                                      handleAssignBeneficiary(member.id)
                                    }
                                  >
                                    <Check
                                      className={cn(
                                        'mr-2 h-4 w-4',
                                        session.beneficiary?.id === member.id
                                          ? 'opacity-100'
                                          : 'opacity-0',
                                      )}
                                    />
                                    {member.name ||
                                      member.user?.name ||
                                      member.alias ||
                                      'Unknown'}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {/* Notes */}
              {session.notes && (
                <div className="space-y-2">
                  <h4 className="flex items-center gap-2 text-sm font-semibold">
                    <StickyNote className="h-4 w-4" />
                    Notes
                  </h4>
                  <div className="bg-muted/30 rounded-lg border p-3 text-sm">
                    {session.notes}
                  </div>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {session && (
        <CreateContributionDialog
          open={isContributionOpen}
          onOpenChange={setIsContributionOpen}
          sessionCode={session.code || ''}
        />
      )}
    </>
  );
}
