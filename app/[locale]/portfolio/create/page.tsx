'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePortfolio } from '@/contexts/portfolio-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Plus } from 'lucide-react';
import Link from 'next/link';

const accountTypes = [
  { value: 'FTMO', label: 'FTMO Challenge' },
  { value: 'FUNDED_ACCOUNT', label: 'Funded Account' },
  { value: 'PERSONAL', label: 'Personal Trading' },
  { value: 'PROP_FIRM', label: 'Prop Firm' },
  { value: 'DEMO', label: 'Demo Account' },
  { value: 'LIVE', label: 'Live Account' },
];

const currencies = [
  { value: 'USD', label: 'USD ($)' },
  { value: 'EUR', label: 'EUR (€)' },
  { value: 'GBP', label: 'GBP (£)' },
  { value: 'THB', label: 'THB (฿)' },
];

export default function CreatePortfolioPage() {
  const router = useRouter();
  const { createPortfolio } = usePortfolio();
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    accountType: '',
    balance: '',
    currency: 'USD',
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.accountType || !formData.balance) return;

    setIsSubmitting(true);
    
    try {
      createPortfolio({
        name: formData.name,
        description: formData.description,
        accountType: formData.accountType as 'FTMO' | 'FUNDED_ACCOUNT' | 'PERSONAL' | 'PROP_FIRM' | 'DEMO' | 'LIVE',
        balance: parseFloat(formData.balance),
        currency: formData.currency as 'USD' | 'EUR' | 'GBP' | 'THB',
        isActive: true,
      });
      
      router.push('/dashboard');
    } catch (error) {
      console.error('Error creating portfolio:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
              Create New Portfolio
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              Set up a new trading portfolio to track your performance
            </p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Portfolio Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Portfolio Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  Portfolio Name *
                </label>
                <Input
                  placeholder="e.g., FTMO Challenge, Personal Trading"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  Description
                </label>
                <Input
                  placeholder="Optional description for this portfolio"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              {/* Account Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  Account Type *
                </label>
                <Select 
                  value={formData.accountType} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, accountType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select account type" />
                  </SelectTrigger>
                  <SelectContent>
                    {accountTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Balance and Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-900 dark:text-white">
                    Starting Balance *
                  </label>
                  <Input
                    type="number"
                    placeholder="10000"
                    value={formData.balance}
                    onChange={(e) => setFormData(prev => ({ ...prev, balance: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-900 dark:text-white">
                    Currency *
                  </label>
                  <Select 
                    value={formData.currency} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((currency) => (
                        <SelectItem key={currency.value} value={currency.value}>
                          {currency.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center gap-3 pt-4">
                <Button 
                  type="submit" 
                  disabled={isSubmitting || !formData.name || !formData.accountType || !formData.balance}
                  className="flex-1"
                >
                  {isSubmitting ? 'Creating...' : 'Create Portfolio'}
                </Button>
                <Link href="/dashboard">
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}