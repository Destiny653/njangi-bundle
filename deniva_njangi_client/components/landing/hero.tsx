import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LandingHero() {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute -top-32 -right-36 size-[30rem] rounded-full bg-[#542177]/[0.06] blur-3xl" />

      <div className="relative container mx-auto grid max-w-7xl items-center gap-12 px-6 pt-28 pb-16 sm:pt-32 sm:pb-20 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:pb-24">
        <div className="relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#542177]/15 bg-[#542177]/5 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#542177]">
            <span className="size-2 rounded-full bg-[#542177]" />
            AFRICAN LOCAL FINANCE
          </div>

          <h1 className="max-w-2xl text-4xl leading-[1.08] font-bold tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.6rem]">
            Bring your savings group together.
            <span className="mt-1 block text-[#542177]">
              Make every record clear.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-7 text-zinc-600 sm:text-lg">
            A simple place to organize members, track contributions, manage
            funds, and keep your community informed.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="h-12 rounded-lg bg-[#542177] px-6 text-white hover:bg-[#542177]/90"
              asChild
            >
              <Link href="/org/create">
                Create your organization
                <ArrowRight className="ml-2 size-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 rounded-lg border-zinc-200 px-6 text-zinc-800 hover:border-[#542177]/30 hover:bg-[#542177]/5"
              asChild
            >
              <Link href="#how-it-works">See how it works</Link>
            </Button>
          </div>

          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-zinc-600">
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-[#542177]" />
              Clear contribution records
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-[#542177]" />
              Built for community finance
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl lg:mr-0">
          <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-[#542177]/10 via-transparent to-violet-100/80 blur-xl" />
          <div className="relative overflow-hidden rounded-[1.75rem] border border-white bg-zinc-100 p-2 shadow-[0_28px_80px_-35px_rgba(54,24,76,0.42)]">
            <Image
              src="/hero-image-new.png"
              alt="Members of a community savings group meeting together"
              width={1024}
              height={1024}
              priority
              sizes="(max-width: 1024px) 100vw, 52vw"
              className="aspect-[1.12/1] w-full rounded-[1.35rem] object-cover"
            />
            <div className="absolute right-5 bottom-5 left-5 flex items-center gap-3 rounded-xl border border-white/70 bg-white/95 p-4 shadow-lg backdrop-blur sm:right-7 sm:bottom-7 sm:left-auto sm:max-w-xs">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#542177]/10 text-[#542177]">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Your group, in sync
                </p>
                <p className="mt-0.5 text-xs leading-5 text-zinc-600">
                  Keep members and financial records in one organized place.
                </p>
              </div>
            </div>
          </div>
          <div className="absolute -top-4 -left-4 -z-10 size-20 rounded-2xl border border-[#542177]/10 bg-white sm:-top-6 sm:-left-6 sm:size-28" />
        </div>
      </div>
    </section>
  );
}
