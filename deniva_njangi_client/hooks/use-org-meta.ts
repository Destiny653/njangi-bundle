/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useState, useEffect } from 'react';
import { getOrgMeta, OrgMeta } from '@/services/auth';

export const useOrgMeta = () => {
  const [meta, setMeta] = useState<OrgMeta | null>(null);

  useEffect(() => {
    const storedMeta = getOrgMeta();
    setMeta(storedMeta);
  }, []);

  return {
    meta,
    isLoading: meta === null,
    isAuthenticated: !!meta?.id,
  };
};
