import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const plans = [
  {
    name: 'Starter',
    price: '0',
    description: 'For small clubs and groups just starting out.',
    features: [
      'Up to 10 members',
      'Basic contribution tracking',
      'Mobile app access',
      'Email support',
    ],
    cta: 'Get Started',
    popular: false,
  },
  {
    name: 'Pro',
    price: '15,000',
    description: 'For growing cooperatives and investment clubs.',
    features: [
      'Up to 10 members',
      'Advanced analytics',
      'Automated payouts',
      'Priority support',
      'Custom rules',
    ],
    cta: 'Get Started',
    popular: true,
  },
  {
    name: 'Enterprise',
    price: '50,000',
    description: 'For large financial organizations and unions.',
    features: [
      'Up to 10 members',
      'Dedicated account manager',
      'API access',
      'SLA agreement',
      'Custom integrations',
    ],
    cta: 'Contact Sales',
    popular: false,
  },
];

export function LandingPricing() {
  return (
    <section id="pricing" className="bg-[#faf9fb] py-16 sm:py-20">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="mb-10 text-center">
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-[#542177] uppercase">
            Straightforward plans
          </p>
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Pricing that grows with your group
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-zinc-600 sm:text-base">
            Choose the plan that fits your organization.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`relative flex flex-col rounded-3xl border p-8 ${
                plan.popular
                  ? 'border-[#542177] bg-[#542177] text-white shadow-xl shadow-[#542177]/15'
                  : 'border-zinc-200 bg-white'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#542177] shadow-sm">
                  Most Popular
                </div>
              )}

              <div className="mb-8">
                <h3
                  className={`text-sm font-bold ${plan.popular ? 'text-white/75' : 'text-zinc-600'}`}
                >
                  {plan.name}
                </h3>
                <div className="mt-4 flex items-baseline">
                  <span
                    className={`text-4xl font-bold tracking-tight ${plan.popular ? 'text-white' : 'text-zinc-950'}`}
                  >
                    {plan.price}
                  </span>
                  <span
                    className={`ml-1 text-xl font-semibold ${plan.popular ? 'text-white' : 'text-zinc-950'}`}
                  >
                    XAF
                  </span>
                  <span
                    className={`ml-2 text-sm ${plan.popular ? 'text-white/60' : 'text-zinc-500'}`}
                  >
                    /month
                  </span>
                </div>
                <p
                  className={`mt-4 text-sm leading-6 ${plan.popular ? 'text-white/75' : 'text-zinc-600'}`}
                >
                  {plan.description}
                </p>
              </div>

              <ul className="mb-8 flex-1 space-y-4">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-center gap-3">
                    <div
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full ${plan.popular ? 'bg-white/15' : 'bg-[#542177]/10'}`}
                    >
                      <Check
                        className={`size-4 ${plan.popular ? 'text-white' : 'text-[#542177]'}`}
                      />
                    </div>
                    <span
                      className={`text-sm ${plan.popular ? 'text-white/85' : 'text-zinc-600'}`}
                    >
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full rounded-lg ${
                  plan.popular
                    ? 'bg-white text-[#542177] hover:bg-white/90'
                    : 'bg-[#542177] text-white hover:bg-[#542177]/90'
                }`}
                asChild
              >
                <Link href="/org/create">{plan.cta}</Link>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
