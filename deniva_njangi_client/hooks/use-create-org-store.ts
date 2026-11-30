import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CreateOrgFormValues } from '@/lib/schemas/organisation.schema';

interface CreateOrgStore {
  formData: Partial<CreateOrgFormValues>;
  step: number;
  setFormData: (data: Partial<CreateOrgFormValues>) => void;
  nextStep: () => void;
  prevStep: () => void;
  setStep: (step: number) => void;
  reset: () => void;
}

export const useCreateOrgStore = create<CreateOrgStore>()(
  persist(
    (set) => ({
      formData: {},
      step: 1,
      setFormData: (data) =>
        set((state) => ({
          formData: { ...state.formData, ...data },
        })),
      nextStep: () => set((state) => ({ step: state.step + 1 })),
      prevStep: () => set((state) => ({ step: Math.max(1, state.step - 1) })),
      setStep: (step) => set({ step }),
      reset: () => set({ formData: {}, step: 1 }),
    }),
    {
      name: 'create-org-storage',
    },
  ),
);
