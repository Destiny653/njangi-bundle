'use client';

import { Folder, Trash, Share, DotsThree, Wallet } from '@phosphor-icons/react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  useSidebar,
} from '@/components/ui/sidebar';
import { useOrg } from '@/contexts/org-context';
import { useFunds } from '@/hooks/use-funds';
import Link from 'next/link';
import { Fund } from '@/lib/schemas/index.schema';
import { PaginatedData } from '@/types/api';

export function NavFunds() {
  const { isMobile } = useSidebar();
  const { organisation } = useOrg();
  const { useAllFunds } = useFunds();
  const { data: fundsResponse, isLoading } = useAllFunds(
    organisation?.id || '',
  );
  const fundsList = Array.isArray(fundsResponse) ? fundsResponse : [];

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Funds & Sessions</SidebarGroupLabel>
      <SidebarMenu>
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <SidebarMenuItem key={i}>
              <SidebarMenuSkeleton showIcon />
            </SidebarMenuItem>
          ))
        ) : (
          <>
            {fundsList.map((fund: Fund) => (
              <SidebarMenuItem key={fund.id}>
                <SidebarMenuButton asChild>
                  <Link href={`/app/funds/${fund.id}`}>
                    <Wallet />
                    <span>{fund.name}</span>
                  </Link>
                </SidebarMenuButton>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuAction showOnHover>
                      <DotsThree />
                      <span className="sr-only">More</span>
                    </SidebarMenuAction>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-48"
                    side={isMobile ? 'bottom' : 'right'}
                    align={isMobile ? 'end' : 'start'}
                  >
                    <DropdownMenuItem>
                      <Folder className="text-muted-foreground" />
                      <span>View Details</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Share className="text-muted-foreground" />
                      <span>Share Fund</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem>
                      <Trash className="text-muted-foreground" />
                      <span>Delete</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            ))}
            {fundsList.length === 0 && (
              <div className="text-muted-foreground px-4 py-2 text-xs">
                No funds available
              </div>
            )}
          </>
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}
