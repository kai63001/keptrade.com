'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePortfolio } from '@/contexts/portfolio-context';
import { useTranslations } from 'next-intl';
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
  'FUNDED_ACCOUNT', 
  'PERSONAL',
  'DEMO',
  'LIVE',
];

const currencies = [
  'USD',
  'EUR', 
  'GBP',
  'THB',
];

export default function CreatePortfolioPage() {
  const router = useRouter();
  const { createPortfolio } = usePortfolio();
  const t = useTranslations('portfolio');
  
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
        accountType: formData.accountType as 'FUNDED_ACCOUNT' | 'PERSONAL' | 'PROP_FIRM' | 'DEMO' | 'LIVE',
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
              {t('create.title')}
            </h1>
            <p className="text-neutral-600 dark:text-neutral-400 mt-1">
              {t('create.subtitle')}
            </p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              {t('create.details')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Portfolio Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  {t('create.nameRequired')}
                </label>
                <Input
                  placeholder={t('create.namePlaceholder')}
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  {t('create.description')}
                </label>
                <Input
                  placeholder={t('create.descriptionPlaceholder')}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              {/* Account Type */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-neutral-900 dark:text-white">
                  {t('create.accountTypeRequired')}
                </label>
                <Select 
                  value={formData.accountType} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, accountType: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('create.accountTypePlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {accountTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {t(`accountTypes.${type}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Balance and Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-neutral-900 dark:text-white">
                    {t('create.startingBalanceRequired')}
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
                    {t('create.currencyRequired')}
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
                        <SelectItem key={currency} value={currency}>
                          {t(`currencies.${currency}`)}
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
                  {isSubmitting ? t('create.creating') : t('create.createButton')}
                </Button>
                <Link href="/dashboard">
                  <Button type="button" variant="outline">
                    {t('create.cancel')}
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