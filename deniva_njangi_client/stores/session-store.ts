import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SessionState {
  activeSessionId: string | null;
  activeSessionCode: string | null;
  activeSessionDate: string | null;
  setActiveSession: (
    id: string | null,
    code: string | null,
    date: string | Date | null,
  ) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      activeSessionId: null,
      activeSessionCode: null,
      activeSessionDate: null,
      setActiveSession: (id, code, date) =>
        set({
          activeSessionId: id,
          activeSessionCode: code,
          activeSessionDate:
            date instanceof Date
              ? date.toISOString()
              : typeof date === 'string'
                ? date
                : null,
        }),
    }),
    {
      name: 'session-storage',
    },
  ),
);
