import { Smartphone, Clock, CreditCard, BarChart } from 'lucide-react';

const benefits = [
  {
    icon: Smartphone,
    title: 'Mobile First',
    description:
      'Access your organization from anywhere. Full functionality on any device.',
  },
  {
    icon: Clock,
    title: 'Real-Time Updates',
    description:
      'Instant notifications for contributions, payouts, and important events.',
  },
  {
    icon: CreditCard,
    title: 'Flexible Payments',
    description:
      'Accept mobile money, bank transfers, and cash with easy reconciliation.',
  },
  {
    icon: BarChart,
    title: 'Powerful Reports',
    description: 'Generate detailed financial reports for meetings and audits.',
  },
];

export function LandingBenefits() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          {/* Left content */}
          <div>
            <span className="mb-3 inline-block text-xs font-semibold tracking-[0.18em] text-[#542177] uppercase">
              Designed for real groups
            </span>
            <h2 className="mb-5 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
              Keep your community moving together
            </h2>
            <p className="mb-7 text-base leading-7 text-zinc-600">
              We understand the unique needs of African savings groups. From
              traditional Njangi and Tontine systems to modern investment clubs,
              AFLOFI adapts to how your community operates.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#542177]">
                  <svg
                    className="h-3 w-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <span className="text-sm leading-6 text-zinc-600">
                  Designed for rotating savings and credit associations (ROSCAs)
                </span>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#542177]">
                  <svg
                    className="h-3 w-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <span className="text-sm leading-6 text-zinc-600">
                  Supports both contribution-based and investment club models
                </span>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#542177]">
                  <svg
                    className="h-3 w-3 text-white"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <span className="text-sm leading-6 text-zinc-600">
                  Integrates with popular African payment systems
                </span>
              </li>
            </ul>
          </div>

          {/* Right grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="group rounded-xl border border-zinc-100 bg-[#faf9fb] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#542177]/20 hover:bg-white hover:shadow-lg sm:p-6"
              >
                <div className="mb-4 inline-flex size-11 items-center justify-center rounded-xl bg-[#542177]/10 transition-transform duration-300 group-hover:scale-105">
                  <benefit.icon className="size-5 text-[#542177]" />
                </div>
                <h3 className="mb-2 text-sm font-bold text-zinc-900">
                  {benefit.title}
                </h3>
                <p className="text-xs leading-5 text-zinc-600">
                  {benefit.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
