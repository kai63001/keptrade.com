'use client';

import { useUserSync } from '@/components/auth/user-provider';
import { useUser } from '@clerk/nextjs';
import { useEffect, useState } from 'react';
import { CheckCircle, TrendingUp, Shield, BarChart3 } from 'lucide-react';

export function NewUserWelcome() {
  const { isNewUser } = useUserSync();
  const { user } = useUser();
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    if (isNewUser) {
      // Show welcome message for new users
      setShowWelcome(true);
      
      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setShowWelcome(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [isNewUser]);

  if (!showWelcome || !isNewUser) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-md w-full p-6 animate-in zoom-in-95 duration-300">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">
            Welcome to Keptrade!
          </h2>
          <p className="text-neutral-600 dark:text-neutral-400">
            Hi {user?.firstName || 'there'}! Your trading journal is ready to go.
          </p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-neutral-900 dark:text-white">Demo Portfolio Created</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">$10,000 demo balance ready for testing</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <h3 className="font-medium text-neutral-900 dark:text-white">Free Plan Active</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">Start tracking your trades immediately</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center">
              <Shield className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="font-medium text-neutral-900 dark:text-white">Account Secured</h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">Your data is protected and private</p>
            </div>
          </div>
        </div>

        <button
          onClick={() => setShowWelcome(false)}
          className="w-full py-2 px-4 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 rounded-md font-medium hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors"
        >
          Get Started
        </button>
      </div>
    </div>
  );
}