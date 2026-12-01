import Link from 'next/link';
import Image from 'next/image';

export function LandingFooter() {
  return (
    <footer className="bg-[#1d1029] py-8 text-white">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center rounded-md bg-white px-2 py-1.5"
            >
              <Image
                src="/aflofi-logo.png"
                alt="AFLOFI Logo"
                width={1446}
                height={384}
                className="h-6 w-auto"
              />
            </Link>
            <nav className="hidden items-center gap-6 md:flex">
              <Link
                href="#features"
                className="text-sm text-white/65 transition-colors hover:text-white"
              >
                Features
              </Link>
              <Link
                href="#pricing"
                className="text-sm text-white/65 transition-colors hover:text-white"
              >
                Pricing
              </Link>
              <Link
                href="/login"
                className="text-sm text-white/65 transition-colors hover:text-white"
              >
                Member Portal
              </Link>
              <Link
                href="/org/login"
                className="text-sm text-white/65 transition-colors hover:text-white"
              >
                Org Admin
              </Link>
              <Link
                href="/platform/login"
                className="text-sm text-white/65 transition-colors hover:text-white"
              >
                Platform Admin
              </Link>
            </nav>
          </div>
          <div className="text-xs text-white/55">
            © {new Date().getFullYear()} AFLOFI. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
