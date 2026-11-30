import { ArrowRight } from 'lucide-react';

const steps = [
  {
    number: '01',
    title: 'Create Your Organization',
    description:
      'Set up your Njangi group or cooperative in minutes. Define contribution amounts, payout schedules, and member roles with our intuitive setup wizard.',
  },
  {
    number: '02',
    title: 'Invite Your Members',
    description:
      'Add members via email or phone number. Each member gets secure access to track their contributions, view upcoming payouts, and participate in group decisions.',
  },
  {
    number: '03',
    title: 'Automate Contributions',
    description:
      'Set up automated reminders and accept digital payments. Track who has paid, send gentle reminders, and eliminate the hassle of cash collection.',
  },
  {
    number: '04',
    title: 'Distribute & Grow',
    description:
      'Execute payouts with transparency. Generate reports for accountability and scale your organization with powerful analytics and insights.',
  },
];

export function LandingHowItWorks() {
  return (
    <section id="how-it-works" className="bg-white py-16 sm:py-20">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="mb-10 text-center">
          <span className="mb-3 inline-block text-xs font-semibold tracking-[0.18em] text-[#542177] uppercase">
            A straightforward process
          </span>
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            From setup to clear records
          </h2>
          <p className="mx-auto max-w-2xl text-sm leading-6 text-zinc-600 sm:text-base">
            Set up your group once, then use AFLOFI to keep its everyday
            financial activity organized.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((step, index) => (
            <div
              key={index}
              className="group relative rounded-xl border border-zinc-100 bg-[#faf9fb] p-6 transition-colors hover:border-[#542177]/20"
            >
              {index < steps.length - 1 && (
                <div className="absolute top-9 -right-3 z-10 hidden text-[#542177]/40 xl:block">
                  <ArrowRight className="size-5" />
                </div>
              )}

              <div className="flex flex-col items-start">
                <div className="mb-5 flex size-12 items-center justify-center rounded-xl bg-[#542177]/10 text-lg font-bold text-[#542177] transition-colors group-hover:bg-[#542177] group-hover:text-white">
                  {step.number}
                </div>

                <h3 className="mb-2 text-base font-bold text-zinc-900">
                  {step.title}
                </h3>

                <p className="text-sm leading-6 text-zinc-600">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
