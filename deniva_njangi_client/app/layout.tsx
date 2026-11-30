import type { Metadata } from 'next';
import { Outfit } from 'next/font/google';
import './globals.css';
import Providers from '@/components/providers/tanstack.ts';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
});

const siteConfig = {
  name: 'AFLOFI',
  description:
    'Manage your community savings groups with transparency, automation, and security.',
};
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const logoUrl = siteUrl
  ? new URL('/aflofi-logo.png', siteUrl).toString()
  : undefined;

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    'Njangi',
    'Community Savings',
    'Tontine',
    'African Fintech',
    'Automated Savings',
    'Financial Inclusion',
  ],
  authors: [
    {
      name: 'AFLOFI (African Local Finance)',
    },
  ],
  creator: 'AFLOFI',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    ...(siteUrl && logoUrl
      ? {
          url: siteUrl,
          images: [
            {
              url: logoUrl,
              alt: siteConfig.name,
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: logoUrl ? 'summary_large_image' : 'summary',
    title: siteConfig.name,
    description: siteConfig.description,
    ...(logoUrl ? { images: [logoUrl] } : {}),
  },
  icons: {
    icon: '/aflofi-logo.png',
    shortcut: '/aflofi-logo.png',
    apple: '/aflofi-logo.png',
  },
  ...(siteUrl
    ? {
        manifest: new URL('/site.webmanifest', siteUrl),
        alternates: { canonical: '/' },
      }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${outfit.className} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
