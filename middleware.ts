import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import createIntlMiddleware from 'next-intl/middleware';

const intlMiddleware = createIntlMiddleware({
  locales: ['en', 'th'],
  defaultLocale: 'en',
  localePrefix: 'as-needed' // Only show /th, not /en
});

const isPublicRoute = createRouteMatcher([
  '/',
  '/en',
  '/th',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/en/sign-in(.*)',
  '/th/sign-in(.*)',
  '/en/sign-up(.*)',
  '/th/sign-up(.*)',
  '/blog(.*)',
  '/en/blog(.*)',
  '/th/blog(.*)',
  '/api/user/sync(.*)'
]);

export default clerkMiddleware(async (auth, req) => {
  // Skip i18n middleware for API routes
  if (req.nextUrl.pathname.startsWith('/api/')) {
    if (!isPublicRoute(req)) {
      await auth.protect();
    }
    return;
  }

  if (!isPublicRoute(req)) {
    await auth.protect();
  }
  
  return intlMiddleware(req);
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};