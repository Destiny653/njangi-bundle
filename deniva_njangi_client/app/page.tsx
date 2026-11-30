import { LandingNavbar } from '@/components/landing/navbar';
import { LandingHero } from '@/components/landing/hero';
import { LandingStats } from '@/components/landing/stats';
import { LandingHowItWorks } from '@/components/landing/how-it-works';
import { LandingFeatures } from '@/components/landing/features';
import { LandingBenefits } from '@/components/landing/benefits';
import { LandingPricing } from '@/components/landing/pricing';
import { LandingFAQ } from '@/components/landing/faq';
import { LandingCTA } from '@/components/landing/cta';
import { LandingFooter } from '@/components/landing/footer';

export default function Home() {
  return (
    <div className="selection:bg-primary/20 selection:text-primary flex min-h-screen flex-col bg-white font-sans dark:bg-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: 'AFLOFI (African Local Finance)',
            description:
              'The complete digital platform for Njangi groups, cooperatives, and investment clubs.',
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'All',
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'XAF',
            },
            featureList: [
              'Automated contributions',
              'Member tracking',
              'Transparent reporting',
              'Secure fund management',
            ],
          }),
        }}
      />
      <LandingNavbar />
      <main className="flex-grow">
        <LandingHero />
        <LandingFeatures />
        <LandingStats />
        <LandingBenefits />
        <LandingHowItWorks />
        <LandingPricing />
        <LandingFAQ />
        <LandingCTA />
      </main>
      <LandingFooter />
    </div>
  );
}
