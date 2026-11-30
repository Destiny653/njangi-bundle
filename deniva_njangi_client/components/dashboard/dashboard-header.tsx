'use client';

import { usePathname } from 'next/navigation';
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
import React from 'react';

export function DashboardHeader() {
  const pathname = usePathname();
  const pathSegments = pathname.split('/').filter((segment) => segment !== '');

  // Filter out the first 'app' or 'portal' segment if it exists
  const displaySegments =
    pathSegments[0] === 'app' || pathSegments[0] === 'portal'
      ? pathSegments.slice(1)
      : pathSegments;

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
      <div className="flex items-center gap-2">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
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
      <div className="flex items-center gap-2">
        <NotificationsDropdown />
      </div>
    </header>
  );
}
