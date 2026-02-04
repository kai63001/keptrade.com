import { PricingTable } from '@clerk/nextjs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowLeft, Crown } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'

/**
 * Displays subscription upgrade options and pricing.
 *
 * Renders a header with back navigation and title, a pricing table for selecting plans, and informational cards about cancellation, payment security, and support.
 *
 * @returns The rendered upgrade page as a React element.
 */
export default function UpgradePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-950 dark:to-neutral-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Crown className="h-6 w-6 text-yellow-500" />
              <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
                Upgrade Your Plan
              </h1>
            </div>
          </div>
          <p className="text-neutral-600 dark:text-neutral-400">
            Choose the perfect plan for your trading needs. Unlock premium features and take your trading to the next level.
          </p>
        </div>

        {/* Pricing Table */}
        <Card className="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl text-neutral-900 dark:text-white">
              Available Plans
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-6">
              <PricingTable
                newSubscriptionRedirectUrl="/dashboard"
              />
            </div>
          </CardContent>
        </Card>

        {/* Additional Info */}
        <div className="mt-8 grid md:grid-cols-3 gap-6">
          <Card className="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
            <CardContent className="p-6">
              <h3 className="font-semibold text-neutral-900 dark:text-white mb-2">
                Cancel Anytime
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                No long-term commitments. Upgrade or downgrade your subscription at any time.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
            <CardContent className="p-6">
              <h3 className="font-semibold text-neutral-900 dark:text-white mb-2">
                Secure Payments
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                All payments are processed securely through Stripe with industry-standard encryption.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
            <CardContent className="p-6">
              <h3 className="font-semibold text-neutral-900 dark:text-white mb-2">
                Priority Support
              </h3>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Get help when you need it with our dedicated support team for premium users.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}