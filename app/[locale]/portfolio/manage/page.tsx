'use client';

import { usePortfolio } from '@/contexts/portfolio-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Edit2, Trash2, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Link from 'next/link';

const accountTypeColors = {
  FTMO: 'bg-blue-500',
  FUNDED_ACCOUNT: 'bg-green-500',
  PERSONAL: 'bg-purple-500',
  PROP_FIRM: 'bg-orange-500',
  DEMO: 'bg-gray-500',
  LIVE: 'bg-red-500',
};

export default function ManagePortfoliosPage() {
  const { portfolios, currentPortfolio, setCurrentPortfolio, deletePortfolio } = usePortfolio();

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this portfolio? This action cannot be undone.')) {
      deletePortfolio(id);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-neutral-900 dark:text-white">
                Manage Portfolios
              </h1>
              <p className="text-neutral-600 dark:text-neutral-400 mt-1">
                View and manage all your trading portfolios
              </p>
            </div>
          </div>
          
          <Link href="/portfolio/create">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Create Portfolio
            </Button>
          </Link>
        </div>

        {/* Portfolio Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {portfolios.map((portfolio) => (
            <Card 
              key={portfolio.id} 
              className={`relative ${
                currentPortfolio?.id === portfolio.id 
                  ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/20' 
                  : ''
              }`}
            >
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
                <div className="flex items-start gap-3">
                  <div 
                    className={`w-4 h-4 mt-1 ${accountTypeColors[portfolio.accountType]}`}
                  />
                  <div>
                    <CardTitle className="text-lg">{portfolio.name}</CardTitle>
                    {portfolio.description && (
                      <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                        {portfolio.description}
                      </p>
                    )}
                  </div>
                </div>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem 
                      onClick={() => setCurrentPortfolio(portfolio)}
                      disabled={currentPortfolio?.id === portfolio.id}
                    >
                      Set as Current
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Edit2 className="h-4 w-4 mr-2" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => handleDelete(portfolio.id)}
                      className="text-red-600 focus:text-red-600"
                      disabled={portfolios.length === 1}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Account Type
                    </span>
                    <Badge variant="secondary">
                      {portfolio.accountType}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Balance
                    </span>
                    <span className="font-medium">
                      {portfolio.currency} {portfolio.balance.toLocaleString()}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      Created
                    </span>
                    <span className="text-sm">
                      {portfolio.createdAt.toLocaleDateString()}
                    </span>
                  </div>
                  
                  {currentPortfolio?.id === portfolio.id && (
                    <div className="pt-2">
                      <Badge className="bg-blue-500 text-white">
                        Current Portfolio
                      </Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {portfolios.length === 0 && (
          <div className="text-center py-12">
            <div className="text-neutral-400 mb-4">
              <Plus className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-neutral-900 dark:text-white mb-2">
              No portfolios yet
            </h3>
            <p className="text-neutral-600 dark:text-neutral-400 mb-4">
              Create your first portfolio to start tracking your trades
            </p>
            <Link href="/portfolio/create">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Portfolio
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}