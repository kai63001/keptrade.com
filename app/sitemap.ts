import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';
const locales = ['en', 'th'] as const;
const staticPaths = ['', 'sign-in', 'sign-up', 'dashboard/upgrade'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return locales.flatMap((locale) =>
    staticPaths.map((path) => {
      const urlPath = path ? `/${locale}/${path}` : `/${locale}`;
      return {
        url: `${siteUrl}${urlPath}`,
        lastModified,
        changeFrequency: path ? 'monthly' : 'weekly',
        priority: path ? 0.6 : 1,
      } satisfies MetadataRoute.Sitemap[number];
    })
  );
}
