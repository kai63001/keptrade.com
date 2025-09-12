'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@clerk/nextjs';
import { usePortfolioStore } from '@/store/portfolio-store';

interface PortfolioGuardProps {
  children: React.ReactNode;
}

export default function PortfolioGuard({ children }: PortfolioGuardProps) {
  const { isLoaded, user } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const [isReady, setIsReady] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  
  const fetchPortfolios = usePortfolioStore(state => state.fetchPortfolios);

  // Pages that should be accessible even without authentication
  const publicPages = ['/sign-in', '/sign-up'];
  const isPublicPage = publicPages.some(page => pathname.includes(page));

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
          console.log('📁 Portfolio automatically created for user');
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
  }, [isLoaded, user, isPublicPage]); // Removed dynamic dependencies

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

  // If user is ready or on public page, render children
  if (isReady) {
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