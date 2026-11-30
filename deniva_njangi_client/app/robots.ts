import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/app/', '/portal/', '/api/'],
    },
    ...(siteUrl
      ? { sitemap: new URL('/sitemap.xml', siteUrl).toString() }
      : {}),
  };
}
