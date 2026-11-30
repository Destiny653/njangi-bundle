'use client';

import React from 'react';

interface PageHeaderProps {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
      <div>
        {title && (
          <h1 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
            {title}
          </h1>
        )}
        {subtitle && (
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
