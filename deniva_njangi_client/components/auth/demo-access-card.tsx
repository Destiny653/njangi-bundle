'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  KeyRound,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { DemoAccountInfo, getDemoConfig } from '@/services/auth';
import { Button } from '@/components/ui/button';

interface DemoAccessCardProps {
  currentContext?: 'platform' | 'org' | 'member';
  onFillCredentials?: (account: DemoAccountInfo) => void;
}

function CopyField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard copy unavailable');
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs">
      <div className="min-w-0 flex-1">
        <span className="text-zinc-500">{label}: </span>
        <span className="font-mono font-medium text-zinc-900 select-all">
          {value}
        </span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 text-zinc-500 hover:text-zinc-900"
        onClick={handleCopy}
        aria-label={`Copy ${label}`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </Button>
    </div>
  );
}

export function DemoAccessCard({
  currentContext,
  onFillCredentials,
}: DemoAccessCardProps) {
  const [expanded, setExpanded] = useState(false);

  const { data } = useQuery({
    queryKey: ['demo-config'],
    queryFn: getDemoConfig,
    staleTime: 10 * 60 * 1000,
    retry: false,
    enabled: process.env.NEXT_PUBLIC_DEMO_MODE !== 'false',
  });

  if (!data?.demoMode || !data.accounts?.length) {
    return null;
  }

  const copyAllForAccount = async (acc: DemoAccountInfo) => {
    const lines = [
      `Role: ${acc.role}`,
      `Login page: ${acc.loginPage}`,
      ...(acc.organization ? [`Organization: ${acc.organization}`] : []),
      ...(acc.slug ? [`Organization Slug: ${acc.slug}`] : []),
      `Email: ${acc.email}`,
      `Password: ${acc.password}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      toast.success(`Copied ${acc.role} login details`);
    } catch {
      toast.error('Clipboard copy unavailable');
    }
  };

  const canFillAccount = (acc: DemoAccountInfo) => {
    if (!onFillCredentials) return false;
    if (currentContext === 'platform' && acc.loginPage === '/platform/login')
      return true;
    if (currentContext === 'org' && acc.loginPage === '/org/login') return true;
    if (currentContext === 'member' && acc.loginPage === '/login') return true;
    return false;
  };

  return (
    <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50/80 text-zinc-900">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-100/70"
      >
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-4 w-4 shrink-0 text-[#542177]" />
          <div>
            <p className="text-sm font-semibold text-zinc-900">
              Demo Access — Explore AFLOFI
            </p>
            <p className="text-xs text-zinc-500">
              Sample login details for Platform Admin, Organization Admin, and
              Member Portal
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
        )}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-zinc-200 p-4">
          {data.accounts.map((acc) => {
            const fillable = canFillAccount(acc);
            return (
              <div
                key={acc.email}
                className="space-y-2 rounded-lg border border-zinc-200 bg-white/80 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">
                      {acc.role}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {acc.organization ? `${acc.organization} · ` : ''}
                      {acc.access}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {fillable ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
                        onClick={() => onFillCredentials?.(acc)}
                      >
                        Use Account
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 gap-1 px-2.5 text-xs font-medium whitespace-nowrap shrink-0"
                        asChild
                      >
                        <Link href={acc.loginPage}>
                          <span>Open {acc.loginPage}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs whitespace-nowrap shrink-0"
                      onClick={() => copyAllForAccount(acc)}
                    >
                      <Copy className="mr-1 h-3 w-3" />
                      Copy Login Details
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  <CopyField label="Login Page" value={acc.loginPage} />
                  {acc.slug && (
                    <CopyField label="Organization Slug" value={acc.slug} />
                  )}
                  <CopyField label="Email" value={acc.email} />
                  <CopyField label="Password" value={acc.password} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
