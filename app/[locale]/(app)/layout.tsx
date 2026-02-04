'use client';

import { useAuth } from '@clerk/nextjs';
import { useRouter } from '@/i18n/navigation';
import { useEffect } from 'react';
import { Header } from '@/components/dashboard/header';
import { Sidebar } from '@/components/dashboard/sidebar';
import PortfolioGuard from '@/components/portfolio/portfolio-guard';

/**
 * Client-side layout that enforces authentication and provides the dashboard shell.
 *
 * When authentication state is loading, renders a full-screen loading indicator.
 * If authentication is loaded and the user is not signed in, initiates redirect to the sign-in page and renders nothing.
 * When the user is signed in, renders the dashboard layout (wrapped with PortfolioGuard) containing the header, sidebar, and main content.
 *
 * @param children - Content to render inside the main area of the dashboard layout
 * @returns The dashboard layout element with header, sidebar, and `children` when authenticated; a loading indicator while auth is loading; `null` when redirecting to sign-in
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/sign-in');
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-white dark:bg-neutral-950 flex items-center justify-center">
        <div className="text-neutral-600 dark:text-neutral-400">Loading...</div>
      </div>
    );
  }

  if (!isSignedIn) {
    return null;
  }

  return (
    <PortfolioGuard>
      <div className="h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col">
        <Header />
        <div className="flex flex-1 overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </PortfolioGuard>
  );
}