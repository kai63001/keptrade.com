import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';

/**
 * Provide robots.txt metadata that allows all user agents full access and exposes the site sitemap.
 *
 * @returns A MetadataRoute.Robots object with rules that allow every user agent to access all paths and a `sitemap` URL pointing to the site's `/sitemap.xml`.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}