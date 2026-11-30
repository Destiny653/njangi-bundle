import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LandingCTA() {
  return (
    <section className="bg-white px-6 pb-16 sm:pb-20">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-2xl bg-[#241333] px-6 py-12 text-center text-white sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-[#9c5cc2]/20 blur-3xl" />
        <div className="relative">
          <h2 className="mx-auto mb-4 max-w-2xl text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
            Make your group&apos;s next chapter easier to manage.
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
            Bring member records, contributions, funds, and reports together
            with AFLOFI.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button
              size="lg"
              className="h-12 rounded-lg bg-white px-6 text-sm font-semibold text-[#542177] hover:bg-white/90"
              asChild
            >
              <Link href="/org/create">
                Start Your Organization
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
