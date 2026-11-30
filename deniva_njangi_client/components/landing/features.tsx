import { Users, PieChart, LineChart, Wallet, Bell, Zap } from 'lucide-react';

const features = [
  {
    icon: Users,
    title: 'Member Management',
    description:
      'Manage cooperative members, roles, and bylaws. Track voting rights and participation across the entire organization.',
    color: 'bg-[#542177]',
  },
  {
    icon: Wallet,
    title: 'Organizational Treasury',
    description:
      'Centralized control of cooperative funds. Manage deposits, approve expenses, and oversee multiple accounts.',
    color: 'bg-[#542177]',
  },
  {
    icon: PieChart,
    title: 'Diverse Funds Management',
    description:
      'Create and manage multiple fund types - savings, projects, loans, and emergency funds - all under one organization.',
    color: 'bg-[#542177]',
  },
  {
    icon: LineChart,
    title: 'Financial Reporting',
    description:
      'Generate professional financial reports, balance sheets, and income statements for board meetings and audits.',
    color: 'bg-[#542177]',
  },
  {
    icon: Bell,
    title: 'Compliance & Notifications',
    description:
      'Automated reminders for dues, meeting alerts, and regulatory compliance checks to keep the organization in good standing.',
    color: 'bg-[#542177]',
  },
  {
    icon: Zap,
    title: 'Automated Distributions',
    description:
      'Execute dividends, loan disbursements, and member payouts instantly with multi-signature approval workflows.',
    color: 'bg-[#542177]',
  },
];

export function LandingFeatures() {
  return (
    <section id="features" className="bg-[#faf9fb] py-16 sm:py-20">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="mb-10 text-center">
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-[#542177] uppercase">
            Made for the way communities save
          </p>
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Your group&apos;s finances, in one place
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-zinc-600 sm:text-base">
            Practical tools to keep contributions, members, funds, and
            organization activity easier to follow.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group flex min-h-44 flex-col items-center rounded-xl border border-zinc-100 bg-white px-4 py-6 text-center shadow-[0_8px_24px_-22px_rgba(24,16,32,0.3)] transition-all hover:-translate-y-1 hover:border-[#542177]/20 hover:shadow-lg sm:px-5"
            >
              <div
                className={`mb-4 inline-flex size-11 items-center justify-center rounded-xl ${feature.color} shadow-sm transition-transform duration-300 group-hover:scale-105`}
              >
                <feature.icon className="size-5 text-white" />
              </div>
              <h3 className="mb-2 text-sm font-bold text-zinc-900">
                {feature.title}
              </h3>
              <p className="text-xs leading-5 text-zinc-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
