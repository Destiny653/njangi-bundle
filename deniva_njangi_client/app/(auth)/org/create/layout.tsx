'use client';

import { usePathname } from 'next/navigation';
import { AuthLayout } from '@/components/auth-layout';

import { cn } from '@/lib/utils';

const steps = [
  { id: 'admin', title: 'Admin Info', path: '/org/create/admin' },
  {
    id: 'organization',
    title: 'Organization',
    path: '/org/create',
  },
  { id: 'settings', title: 'Settings', path: '/org/create/settings' },
];

export default function CreateOrgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const currentStepIndex = pathname.endsWith('/admin')
    ? 0
    : pathname.endsWith('/settings')
      ? 2
      : 1;

  const stepTitles = [
    'Create your profile',
    'About the organization',
    'Finalize settings',
  ];
  const stepSubtitles = [
    "Let's start with your basic information as the founder.",
    'Tell us about the organization you want to create.',
    'Configure the defaults and security for your organization.',
  ];

  return (
    <AuthLayout
      title={stepTitles[currentStepIndex] ?? 'Create your organization'}
      subtitle={stepSubtitles[currentStepIndex] ?? ''}
    >
      <div className="w-full space-y-8">
        <div className="flex w-full gap-2">
          {steps.map((step, index) => (
            <div
              key={step.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors',
                index <= currentStepIndex ? 'bg-primary' : 'bg-zinc-200',
              )}
            />
          ))}
        </div>

        {children}
      </div>
    </AuthLayout>
  );
}
