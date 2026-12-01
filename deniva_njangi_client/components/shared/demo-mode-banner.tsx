'use client';

import React, { useMemo } from 'react';
import { decodeTokenMeta } from '@/services/auth';

export function DemoModeBanner() {
  const isDemo = useMemo(() => {
    const meta = decodeTokenMeta();
    return Boolean(meta?.isDemo);
  }, []);

  if (!isDemo) return null;

  return (
    <div
      role="status"
      aria-label="Demo Mode Active"
      className="flex items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900"
    >
      <div className="flex items-center gap-2">
        <span className="font-semibold tracking-wide">DEMO MODE</span>
        <span aria-hidden="true">·</span>
        <span>
          Signed into an isolated AFLOFI demonstration environment backed by
          seeded cooperative records.
        </span>
      </div>
    </div>
  );
}
