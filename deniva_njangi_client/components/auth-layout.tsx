import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-[#f0f1f8] p-0 text-zinc-900">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-svw overflow-hidden bg-white shadow-sm min-[900px]:grid-cols-[0.88fr_1.12fr]">
        <aside className="relative hidden min-h-[760px] flex-col overflow-hidden bg-[#542177] p-10 text-white min-[900px]:flex xl:p-14">
          <div className="pointer-events-none absolute -top-20 -right-36 size-96 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute top-12 -right-20 size-96 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-1/2 bg-gradient-to-t from-[#29103d]/65 to-transparent" />

          <div className="relative my-auto">
            <div className="relative mx-auto aspect-square w-full max-w-[460px] overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 shadow-2xl shadow-[#1c0b29]/25">
              <Image
                src="/hero-image-new.png"
                alt="Members of a community savings group meeting together"
                fill
                priority
                sizes="(max-width: 1280px) 40vw, 460px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#29103d]/75 via-transparent to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 rounded-2xl border border-white/50 bg-white/95 p-4 text-zinc-900 shadow-xl backdrop-blur sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-zinc-500">
                      COMMUNITY FINANCE
                    </p>
                    <p className="mt-1 text-sm font-bold">
                      Built around your group
                    </p>
                  </div>
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#542177]/10 text-[#542177]">
                    <ShieldCheck className="size-5" />
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['Members', 'Contributions', 'Funds'].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#542177]/5 px-2.5 py-1 text-[11px] font-medium text-[#542177]"
                    >
                      <Check className="size-3" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mx-auto mt-8 max-w-md text-center">
              <h2 className="text-3xl leading-tight font-bold xl:text-4xl">
                Community savings, made clearer.
              </h2>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-white/75">
                Keep your members connected and your group&apos;s financial
                records organized with AFLOFI.
              </p>
              <div className="mt-5 flex items-center justify-center gap-1.5">
                <span className="h-1.5 w-7 rounded-full bg-white" />
                <span className="size-1.5 rounded-full bg-white/40" />
                <span className="size-1.5 rounded-full bg-white/40" />
              </div>
            </div>
          </div>

          <p className="relative z-10 mt-8 text-xs text-white/55">
            © {new Date().getFullYear()} AFLOFI · African Local Finance
          </p>
        </aside>

        <section className="flex min-h-screen flex-col bg-white min-[900px]:min-h-0">
          <header className="flex items-center justify-between px-6 py-5 sm:px-10 lg:px-14">
            <Link
              href="/"
              className="inline-flex rounded-md bg-white px-2 py-1 min-[900px]:hidden"
            >
              <Image
                src="/aflofi-logo.png"
                alt="AFLOFI — African Local Finance"
                width={1446}
                height={384}
                className="h-8 w-auto"
              />
            </Link>
            <span className="hidden text-sm font-medium text-zinc-500 min-[900px]:block">
              AFLOFI · African Local Finance
            </span>
            <Link
              href="/"
              className="hidden rounded-md bg-white px-3 py-2 min-[900px]:inline-flex"
            >
              <Image
                src="/aflofi-logo.png"
                alt="AFLOFI — African Local Finance"
                width={1446}
                height={384}
                priority
                className="h-8 w-auto"
              />
            </Link>
          </header>

          <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10 lg:px-14">
            <div className="w-full max-w-[420px]">
              <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
                  {title}
                </h1>
                <p className="mt-2 text-sm leading-6 text-zinc-500">
                  {subtitle}
                </p>
              </div>
              {children}
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 text-xs text-zinc-400 sm:px-10 lg:px-14">
            <span>Secure access to your AFLOFI account</span>
            <span>© {new Date().getFullYear()} AFLOFI</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
