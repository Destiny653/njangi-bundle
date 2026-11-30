import { OrgInfoStep } from '@/components/forms/create-org/org-info-step';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Organization',
  description:
    'Onboard your organization to AFLOFI and start managing your savings groups.',
};

export default function OrgInfoPage() {
  return <OrgInfoStep />;
}
