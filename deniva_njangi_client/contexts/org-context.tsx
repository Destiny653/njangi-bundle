'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Organisation } from '@/lib/schemas/index.schema';
import { getCurrentOrg } from '@/services/organisation.service';
import { getAuthToken } from '@/services/auth';

interface OrgContextType {
  organisation: Organisation | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

const OrgContext = createContext<OrgContextType | undefined>(undefined);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const [organisation, setOrganisation] = useState<Organisation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchOrg = async () => {
    const token = getAuthToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const org = await getCurrentOrg();
      setOrganisation(org);
    } catch (err) {
      setError(err as Error);
      setOrganisation(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrg();
  }, []);

  const refetch = async () => {
    await fetchOrg();
  };

  return (
    <OrgContext.Provider value={{ organisation, isLoading, error, refetch }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const context = useContext(OrgContext);
  if (context === undefined) {
    throw new Error('useOrg must be used within an OrgProvider');
  }
  return context;
}
