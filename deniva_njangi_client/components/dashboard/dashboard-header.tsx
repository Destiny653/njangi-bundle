'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { NotificationsDropdown } from '@/components/dashboard/notifications-dropdown';
import { DemoModeBanner } from '@/components/shared/demo-mode-banner';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { enterpriseService } from '@/services/enterprise.service';
import React, { useState } from 'react';

export function DashboardHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const isOrgApp = pathname.startsWith('/app');
  const pathSegments = pathname.split('/').filter((segment) => segment !== '');

  const displaySegments =
    pathSegments[0] === 'app' || pathSegments[0] === 'portal'
      ? pathSegments.slice(1)
      : pathSegments;

  const { data: searchResults } = useQuery({
    queryKey: ['tenant-global-search', searchQuery],
    queryFn: () => enterpriseService.globalSearch(searchQuery.trim()),
    enabled: isOrgApp && searchQuery.trim().length >= 2,
    staleTime: 15_000,
  });

  const membersHits = (searchResults?.members as Record<string, unknown>[]) || [];
  const loanHits = (searchResults?.loans as Record<string, unknown>[]) || [];
  const txHits = (searchResults?.transactions as Record<string, unknown>[]) || [];
  const fundHits = (searchResults?.funds as Record<string, unknown>[]) || [];
  const hasHits =
    membersHits.length + loanHits.length + txHits.length + fundHits.length > 0;

  return (
    <div className="shrink-0">
      <DemoModeBanner />
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4 transition-[width,height] ease-linear group-has-[data-collapsible=icon]/sidebar-wrapper:h-12">
        <div className="flex items-center gap-2">
          <SidebarTrigger className="-ml-1 hidden md:inline-flex" />
          <Separator orientation="vertical" className="mr-2 hidden h-4 md:block" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink
                  href={pathSegments[0] === 'portal' ? '/portal' : '/app'}
                >
                  Dashboard
                </BreadcrumbLink>
              </BreadcrumbItem>
              {displaySegments.length > 0 && (
                <BreadcrumbSeparator className="hidden md:block" />
              )}
              {displaySegments.map((segment, index) => {
                const isLast = index === displaySegments.length - 1;
                const href = `/app/${displaySegments.slice(0, index + 1).join('/')}`;
                const title = segment.charAt(0).toUpperCase() + segment.slice(1);

                return (
                  <React.Fragment key={href}>
                    <BreadcrumbItem>
                      {isLast ? (
                        <BreadcrumbPage>{title}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink href={href}>{title}</BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                    {!isLast && (
                      <BreadcrumbSeparator className="hidden md:block" />
                    )}
                  </React.Fragment>
                );
              })}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        <div className="flex items-center gap-3">
          {isOrgApp && (
            <div className="relative hidden w-64 sm:block">
              <Search className="text-muted-foreground absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                placeholder="Search members, loans, txns..."
                aria-label="Global workspace search"
                className="h-8 pl-8 text-xs"
              />
              {searchOpen && searchQuery.trim().length >= 2 && (
                <div className="bg-popover text-popover-foreground absolute top-10 right-0 z-50 w-80 rounded-lg border p-2 shadow-lg">
                  {!hasHits ? (
                    <p className="text-muted-foreground px-2 py-3 text-center text-xs">
                      No matching records found.
                    </p>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                      {membersHits.slice(0, 3).map((m) => (
                        <button
                          key={String(m.id)}
                          type="button"
                          onMouseDown={() => router.push('/app/members')}
                          className="hover:bg-accent flex w-full items-center justify-between rounded px-2 py-1.5 text-left"
                        >
                          <span className="font-medium">
                            {String(m.name || m.alias || m.memberCode)}
                          </span>
                          <span className="text-muted-foreground">Member</span>
                        </button>
                      ))}
                      {loanHits.slice(0, 3).map((l) => (
                        <button
                          key={String(l.id)}
                          type="button"
                          onMouseDown={() => router.push('/app/loans')}
                          className="hover:bg-accent flex w-full items-center justify-between rounded px-2 py-1.5 text-left"
                        >
                          <span className="font-mono font-medium">
                            {String(l.loanNumber || l.id)}
                          </span>
                          <span className="text-muted-foreground">Loan</span>
                        </button>
                      ))}
                      {fundHits.slice(0, 2).map((f) => (
                        <button
                          key={String(f.id)}
                          type="button"
                          onMouseDown={() => router.push(`/app/funds/${f.id}`)}
                          className="hover:bg-accent flex w-full items-center justify-between rounded px-2 py-1.5 text-left"
                        >
                          <span className="font-medium">{String(f.name)}</span>
                          <span className="text-muted-foreground">Fund</span>
                        </button>
                      ))}
                      {txHits.slice(0, 3).map((t) => (
                        <button
                          key={String(t.id)}
                          type="button"
                          onMouseDown={() => router.push('/app/transactions')}
                          className="hover:bg-accent flex w-full items-center justify-between rounded px-2 py-1.5 text-left"
                        >
                          <span className="font-mono font-medium">
                            {String(t.reference || t.type)}
                          </span>
                          <span className="text-muted-foreground">
                            Transaction
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <NotificationsDropdown />
        </div>
      </header>
    </div>
  );
}
