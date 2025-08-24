"use client";

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { type Portfolio } from '@/libs/db/schema';

export function usePortfolioCheck() {
  const { user } = useUser();
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const checkPortfolios = async () => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      // Use secure endpoint that gets user ID from server-side auth
      const response = await fetch('/api/portfolios/my');
      const data = await response.json();
      
      if (!response.ok) {
        if (response.status === 401) {
          console.log('User not authenticated');
          setIsLoading(false);
          return;
        }
        throw new Error(data.error || 'Failed to fetch portfolios');
      }
      
      setPortfolios(data.portfolios);
      
      // If no portfolios found, show create modal
      if (data.portfolios.length === 0) {
        console.log(`🎯 No portfolios found for user - showing create modal`);
        setShowCreateModal(true);
      }
    } catch (error) {
      console.error('Error checking portfolios:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshPortfolios = async () => {
    await checkPortfolios();
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
  };

  useEffect(() => {
    if (user?.id) {
      checkPortfolios();
    }
  }, [user?.id]);

  return {
    portfolios,
    isLoading,
    showCreateModal,
    closeCreateModal,
    refreshPortfolios,
  };
}