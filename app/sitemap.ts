import type { MetadataRoute } from 'next';
import { getAllPosts } from '@/lib/blog/posts';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';
const locales = ['en', 'th'] as const;
const staticPaths = ['', 'sign-in', 'sign-up', 'dashboard/upgrade', 'blog'] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  // Static pages
  const staticPages = locales.flatMap((locale) =>
    staticPaths.map((path) => {
      // Don't include /en prefix for default locale
      const localePrefix = locale === 'en' ? '' : `/${locale}`;
      const urlPath = path ? `${localePrefix}/${path}` : localePrefix || '/';
      return {
        url: `${siteUrl}${urlPath}`,
        lastModified,
        changeFrequency: path === 'blog' ? 'daily' : (path ? 'monthly' : 'weekly'),
        priority: path ? (path === 'blog' ? 0.8 : 0.6) : 1,
      } satisfies MetadataRoute.Sitemap[number];
    })
  );

  // Blog posts
  const blogPosts = getAllPosts();
  const blogPages = locales.flatMap((locale) =>
    blogPosts.map((post) => {
      // Don't include /en prefix for default locale
      const localePrefix = locale === 'en' ? '' : `/${locale}`;
      return {
        url: `${siteUrl}${localePrefix}/blog/${post.slug}`,
        lastModified: post.updatedAt ? new Date(post.updatedAt) : new Date(post.publishedAt),
        changeFrequency: 'weekly' as const,
        priority: post.featured ? 0.9 : 0.7,
      };
    })
  );

  return [...staticPages, ...blogPages];
}
