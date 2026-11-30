import {
  ClipboardList,
  Landmark,
  Users,
  ChartNoAxesCombined,
} from 'lucide-react';

const stats = [
  {
    icon: Users,
    label: 'Members',
    description: 'Keep member details organized',
  },
  {
    icon: ClipboardList,
    label: 'Contributions',
    description: 'Track records and schedules',
  },
  {
    icon: Landmark,
    label: 'Funds',
    description: 'See activity across your funds',
  },
  {
    icon: ChartNoAxesCombined,
    label: 'Reports',
    description: 'Review clear financial summaries',
  },
];

export function LandingStats() {
  return (
    <section className="bg-white px-6 pb-14">
      <div className="container mx-auto max-w-7xl rounded-2xl bg-[#241333] px-6 py-9 text-white shadow-xl shadow-[#241333]/10 sm:px-10 sm:py-11">
        <div className="grid gap-7 md:grid-cols-[1.05fr_2fr] md:items-center">
          <div className="max-w-sm">
            <p className="mb-2 text-sm font-semibold text-violet-200">
              COMMUNITY FINANCE, MADE CLEAR
            </p>
            <h2 className="text-2xl leading-tight font-bold sm:text-3xl">
              The tools your group needs to stay in sync.
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, index) => (
              <div key={index} className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-violet-200">
                  <stat.icon className="size-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold">{stat.label}</div>
                  <div className="mt-1 text-xs leading-5 text-white/65">
                    {stat.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
