'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useUser } from '@clerk/nextjs';
import { usePortfolioStore } from '@/store/portfolio-store';

interface PortfolioGuardProps {
  children: React.ReactNode;
}

/**
 * Guards protected routes by ensuring the user is authenticated and has at least one portfolio before rendering `children`.
 *
 * Continuously checks authentication and synchronizes user data, shows loading UI while setup runs, redirects authenticated users without portfolios to the portfolio creation page, and renders `children` once checks complete.
 *
 * @param children - The content to render when the guard allows access
 * @returns The `children` when user and portfolio checks pass; otherwise a loading or redirecting UI while checks are in progress
 */
export default function PortfolioGuard({ children }: PortfolioGuardProps) {
  const { isLoaded, user } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  
  const { fetchPortfolios, portfolios } = usePortfolioStore();

  // Pages that should be accessible even without authentication or portfolios
  const publicPages = ['/sign-in', '/sign-up'];
  const portfolioCreatePage = '/dashboard/portfolio/create';
  const isPublicPage = publicPages.some(page => pathname.includes(page));
  const isPortfolioCreatePage = pathname.includes(portfolioCreatePage);

  useEffect(() => {
    let isMounted = true;

    async function setupUser() {
      if (!isLoaded || !isMounted) {
        return;
      }

      // If user is not authenticated and not on a public page, let Clerk redirect
      if (!user && !isPublicPage) {
        if (isMounted) {
          setIsChecking(false);
        }
        return;
      }

      // If on public page or user not authenticated, allow access
      if (isPublicPage || !user) {
        if (isMounted) {
          setIsReady(true);
          setIsChecking(false);
        }
        return;
      }

      try {
        // Sync user and auto-create portfolio if needed
        const syncResponse = await fetch('/api/user/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (!syncResponse.ok) {
          throw new Error('Failed to sync user');
        }

        const syncData = await syncResponse.json();
        
        if (syncData.portfolioCreated) {
        }

        // Load portfolios into Zustand store
        if (isMounted) {
          await fetchPortfolios();
          setIsReady(true);
        }
      } catch (error) {
        console.error('❌ Error setting up user:', error);
        // Even on error, allow access - the app can handle missing data
        if (isMounted) {
          setIsReady(true);
        }
      } finally {
        if (isMounted) {
          setIsChecking(false);
        }
      }
    }

    setupUser();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, user, isPublicPage, fetchPortfolios]); // Added new dependencies

  // Show loading while checking authentication and setting up user
  if (!isLoaded || isChecking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <div className="text-muted-foreground">
            Setting up your account...
          </div>
        </div>
      </div>
    );
  }

  // If user is ready, check portfolio requirements
  if (isReady) {
    // If user is authenticated and not on public page, check portfolio requirements
    if (user && !isPublicPage) {
      // If user has no portfolios and not on create page, redirect
       if (portfolios.length === 0 && !isPortfolioCreatePage) {
         router.push(portfolioCreatePage);
         return (
           <div className="flex items-center justify-center min-h-screen">
             <div className="flex flex-col items-center gap-4">
               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
               <div className="text-muted-foreground">
                 Redirecting to portfolio setup...
               </div>
             </div>
           </div>
         );
       }
    }
    
    return <>{children}</>;
  }

  // Fallback loading state
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="animate-pulse text-muted-foreground">
        Loading...
      </div>
    </div>
  );
}