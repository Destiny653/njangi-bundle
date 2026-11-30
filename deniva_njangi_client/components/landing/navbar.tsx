import Link from 'next/link';
import Image from 'next/image';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const navigationLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
];

export function LandingNavbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-100 bg-white/95 backdrop-blur-md">
      <div className="container mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center">
          <Image
            src="/aflofi-logo.png"
            alt="AFLOFI — African Local Finance"
            width={1446}
            height={384}
            className="h-8 w-auto"
          />
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {navigationLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-zinc-600 transition-colors hover:text-[#542177]"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Button variant="ghost" className="text-zinc-700" asChild>
            <Link href="/login">Load Account</Link>
          </Button>
          <Button
            className="h-9 rounded-lg bg-[#542177] px-5 text-sm text-white hover:bg-[#542177]/90"
            asChild
          >
            <Link href="/org/create">Try It Out</Link>
          </Button>
        </div>

        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
              >
                <Menu className="size-6 text-zinc-900" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="bg-white p-0">
              <div className="flex h-full flex-col">
                <div className="border-b px-6 py-5">
                  <Link href="/" className="flex items-center">
                    <Image
                      src="/aflofi-logo.png"
                      alt="AFLOFI — African Local Finance"
                      width={1446}
                      height={384}
                      className="h-8 w-auto"
                    />
                  </Link>
                </div>
                <div className="flex-1 px-6 py-8">
                  <div className="flex flex-col gap-7">
                    {navigationLinks.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="text-xl font-semibold text-zinc-900 transition-colors hover:text-[#542177]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
                <div className="mt-auto border-t bg-zinc-50 p-6">
                  <div className="flex flex-col gap-3">
                    <Button variant="outline" className="w-full" asChild>
                      <Link href="/login">Load Account</Link>
                    </Button>
                    <Button
                      className="w-full rounded-lg bg-[#542177] py-6 text-white hover:bg-[#542177]/90"
                      asChild
                    >
                      <Link href="/org/create">Try It Out</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
