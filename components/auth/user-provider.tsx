'use client';

import { useUser } from '@clerk/nextjs';
import { useEffect, useState, createContext, useContext, useCallback } from 'react';

interface UserProviderProps {
  children: React.ReactNode;
}

interface UserSyncContextType {
  isUserSynced: boolean;
  isNewUser: boolean;
  syncError: string | null;
  retrySync: () => void;
}

const UserSyncContext = createContext<UserSyncContextType | null>(null);

export function useUserSync() {
  const context = useContext(UserSyncContext);
  if (!context) {
    throw new Error('useUserSync must be used within UserProvider');
  }
  return context;
}

export function UserProvider({ children }: UserProviderProps) {
  const { user, isLoaded } = useUser();
  const [isUserSynced, setIsUserSynced] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const syncUser = useCallback(async () => {
    if (!isLoaded || !user) return;

    try {
      setSyncError(null);
      setIsRetrying(true);

      const response = await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await response.json();

      if (data.success) {
        setIsUserSynced(true);
        setIsNewUser(data.isNew);
        
        if (data.isNew) {
          console.log('Welcome! Your account has been set up automatically.');
        }
      } else {
        throw new Error(data.error || 'Failed to sync user');
      }
    } catch (error) {
      console.error('Error syncing user:', error);
      setSyncError(error instanceof Error ? error.message : 'Failed to sync user');
    } finally {
      setIsRetrying(false);
    }
  }, [isLoaded, user]);

  const retrySync = () => {
    setIsUserSynced(false);
    syncUser();
  };

  useEffect(() => {
    if (!isLoaded || !user || isUserSynced) return;
    
    // Small delay to prevent multiple rapid calls
    const timer = setTimeout(syncUser, 100);
    return () => clearTimeout(timer);
  }, [user, isLoaded, isUserSynced, syncUser]);

  // Show error state with retry option
  if (syncError && !isRetrying) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
          </div>
          <h2 className="text-lg font-semibold text-neutral-900 mb-2">Account Setup Error</h2>
          <p className="text-sm text-neutral-600 mb-4">
            We couldn&apos;t set up your account automatically. Please try again.
          </p>
          <button
            onClick={retrySync}
            className="px-4 py-2 bg-neutral-900 text-white rounded-md text-sm hover:bg-neutral-800 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Show loading state while user is being synced
  if (isLoaded && user && (!isUserSynced || isRetrying)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900 mx-auto"></div>
          <p className="mt-2 text-sm text-neutral-600">
            {isRetrying ? 'Retrying...' : 'Setting up your account...'}
          </p>
        </div>
      </div>
    );
  }

  // Only render children if user is properly synced or not authenticated
  const contextValue: UserSyncContextType = {
    isUserSynced,
    isNewUser,
    syncError,
    retrySync,
  };

  return (
    <UserSyncContext.Provider value={contextValue}>
      {children}
    </UserSyncContext.Provider>
  );
}