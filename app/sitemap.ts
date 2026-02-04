import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';
const locales = ['en', 'th'] as const;
const staticPaths = ['', 'sign-in', 'sign-up', 'dashboard/upgrade'] as const;

/**
 * Generates sitemap entries for each configured locale and static path.
 *
 * @returns An array of sitemap entries where each entry contains `url`, `lastModified` (set to the call time), `changeFrequency` (`weekly` for the locale root, `monthly` for other paths), and `priority` (`1` for the locale root, `0.6` for other paths).
 */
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