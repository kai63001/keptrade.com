"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLocale, useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import Link from "next/link";
import Script from "next/script";
import {
  TrendingDown,
  BarChart3,
  Target,
  Shield,
  Zap,
  CheckCircle,
  ArrowRight,
  Brain,
  LineChart,
  Star,
  Users,
  TrendingUp,
  Clock,
  Award,
  Sparkles,
  MapPin,
  Menu,
} from "lucide-react";
import { pricingPlans } from "@/lib/pricing-plans";

/**
 * Render the localized, responsive multipane marketing homepage for Keptrade.
 *
 * The component includes header and mobile navigation (Dialog), hero, problem,
 * features, statistics, testimonials, pricing with a monthly/yearly toggle,
 * final CTA, footer, and injects locale-aware JSON-LD structured data.
 *
 * @returns A JSX element containing the complete homepage layout
 */
export function HomeContent() {
  const t = useTranslations();
  const locale = useLocale();
  const [isYearly, setIsYearly] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Keptrade',
    inLanguage: locale,
    url: `${siteUrl}/${locale}`,
    description: t('hero.subtitle'),
    publisher: {
      '@type': 'Organization',
      name: 'Keptrade',
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/window.svg`
      }
    },
    potentialAction: {
      '@type': 'Action',
      name: t('hero.startFreeTrial'),
      target: `${siteUrl}/${locale}/sign-up`
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-900 to-neutral-950 -z-10" />
      <Script
        id="keptrade-ld-json"
        type="application/ld+json"
        strategy="afterInteractive"
      >
        {JSON.stringify(structuredData)}
      </Script>
      {/* Header */}
      <header className="border-b border-neutral-800 bg-black/90 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-black" />
            </div>
            <div className="font-bold text-xl text-white">Keptrade</div>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <LanguageSwitcher />
            <Link href="/dashboard/upgrade">
              <Button
                variant="ghost"
                className="text-gray-400 hover:text-white hover:bg-neutral-800/50"
              >
                Pricing
              </Button>
            </Link>
            <Link href="/sign-in">
              <Button
                variant="ghost"
                className="text-gray-400 hover:text-white hover:bg-neutral-800/50"
              >
                {t("nav.login")}
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button className="bg-white text-black hover:bg-gray-200 font-medium border-0">
                {t("nav.getStarted")}
              </Button>
            </Link>
          </div>

          <div className="flex items-center gap-3 md:hidden">
            <LanguageSwitcher />
            <Button
              variant="ghost"
              size="icon"
              className="text-gray-300 hover:text-white hover:bg-neutral-800/60"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogContent className="sm:max-w-sm overflow-hidden border-neutral-800 bg-neutral-950 p-0">
          <DialogHeader className="px-4 py-3 border-b border-neutral-800 text-left">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-base">
                <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-black" />
                </div>
                Keptrade
              </DialogTitle>
            </div>
          </DialogHeader>
          <nav className="flex flex-col gap-2 px-4 py-4 text-base">
            <Link
              href="/dashboard/upgrade"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center rounded-md px-3 py-3 text-gray-300 transition hover:bg-neutral-900 hover:text-white"
            >
              Pricing
            </Link>
            <Link
              href="/sign-in"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center rounded-md px-3 py-3 text-gray-300 transition hover:bg-neutral-900 hover:text-white"
            >
              {t("nav.login")}
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center rounded-md bg-white px-3 py-3 font-medium text-black transition hover:bg-gray-200"
            >
              {t("nav.getStarted")}
            </Link>
          </nav>
        </DialogContent>
      </Dialog>

      {/* Hero Section */}
      <section className="py-24 px-6 relative z-10">
        <div className="container mx-auto max-w-5xl text-center">
          <div className="mb-8">
            <Badge className="bg-neutral-900 border border-neutral-700 text-gray-400 px-4 py-2">
              {t("hero.badge")}
            </Badge>
          </div>

          <h1 className="text-5xl md:text-7xl font-light mb-8 leading-tight tracking-tight">
            <span className="text-white block mb-2">{t("hero.title")}</span>
            <span className="text-white font-normal">
              {t("hero.titleHighlight")}
            </span>
          </h1>

          <p className="text-xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed">
            {t("hero.subtitle")}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              className="bg-white text-black hover:bg-gray-200 font-medium px-8 py-3 border-0"
            >
              {t("hero.startFreeTrial")}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
            >
              {t("finalCta.learnMore")}
            </Button>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              {t("hero.trust.noCreditCard")}
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              {t("hero.trust.freeTrial")}
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              {t("hero.trust.cancelAnytime")}
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 px-6 bg-neutral-950 relative z-10">
        <div className="container mx-auto max-w-5xl text-center">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
            {t("problems.title")}
            <span className="block font-normal">
              {t("problems.titleHighlight")}
            </span>
          </h2>
          <div className="w-16 h-0.5 bg-white mx-auto mb-16" />

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <TrendingDown className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  {t("problems.costlyMistakes.title")}
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  {t("problems.costlyMistakes.description")}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  {t("problems.emotionalTrading.title")}
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  {t("problems.emotionalTrading.description")}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <BarChart3 className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  {t("problems.noProgress.title")}
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  {t("problems.noProgress.description")}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-8">
            <p className="text-xl text-gray-300">{t("problems.statistic")}</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 relative z-10">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              {t("features.title")}
              <span className="block font-normal">
                {t("features.titleHighlight")}
              </span>
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              {t("features.subtitle")}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* AI Analytics */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.aiAnalytics.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.aiAnalytics.description")}
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    {t("features.aiAnalytics.features.0")}
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    {t("features.aiAnalytics.features.1")}
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    {t("features.aiAnalytics.features.2")}
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Psychology Tracking */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Brain className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.psychologyTracking.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.psychologyTracking.description")}
                </p>
              </CardContent>
            </Card>

            {/* Smart Goals */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Target className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.smartGoals.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.smartGoals.description")}
                </p>
              </CardContent>
            </Card>

            {/* Risk Management */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.riskManagement.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.riskManagement.description")}
                </p>
              </CardContent>
            </Card>

            {/* Real-Time Insights */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.realTimeInsights.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.realTimeInsights.description")}
                </p>
              </CardContent>
            </Card>

            {/* Advanced Reporting */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <LineChart className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  {t("features.advancedReporting.title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  {t("features.advancedReporting.description")}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="py-20 px-6 bg-gradient-to-b from-neutral-950 to-black relative z-10">
        <div className="container mx-auto max-w-6xl text-center">
          <div className="mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              {t("statistics.title")}
            </h2>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              {t("statistics.subtitle")}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-8 hover:border-neutral-700 transition-all duration-300">
              <div className="flex items-center justify-center w-16 h-16 bg-white/10 rounded-full mx-auto mb-4">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="text-4xl font-bold text-white mb-2">
                {t("statistics.activeUsers")}
              </div>
              <div className="text-gray-400">{t("statistics.activeUsersLabel")}</div>
            </div>

            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-8 hover:border-neutral-700 transition-all duration-300">
              <div className="flex items-center justify-center w-16 h-16 bg-green-500/10 rounded-full mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-green-400" />
              </div>
              <div className="text-4xl font-bold text-white mb-2">
                {t("statistics.winRateImprovement")}
              </div>
              <div className="text-gray-400">{t("statistics.winRateLabel")}</div>
            </div>

            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-8 hover:border-neutral-700 transition-all duration-300">
              <div className="flex items-center justify-center w-16 h-16 bg-blue-500/10 rounded-full mx-auto mb-4">
                <BarChart3 className="w-8 h-8 text-blue-400" />
              </div>
              <div className="text-4xl font-bold text-white mb-2">
                {t("statistics.tradesToday")}
              </div>
              <div className="text-gray-400">{t("statistics.tradesTodayLabel")}</div>
            </div>

            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-8 hover:border-neutral-700 transition-all duration-300">
              <div className="flex items-center justify-center w-16 h-16 bg-yellow-500/10 rounded-full mx-auto mb-4">
                <Award className="w-8 h-8 text-yellow-400" />
              </div>
              <div className="text-4xl font-bold text-white mb-2">
                {t("statistics.satisfaction")}
              </div>
              <div className="text-gray-400">{t("statistics.satisfactionLabel")}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Testimonials Section */}
      <section className="py-20 px-6 bg-black relative z-10">
        <div className="container mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              {t("testimonials.title")}
              <span className="block font-normal">{t("testimonials.titleHighlight")}</span>
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <div className="flex justify-center items-center gap-3 mb-8">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-white text-white" />
                ))}
              </div>
              <span className="text-lg text-gray-400">
                {t("testimonials.rating")}
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Sarah's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-pink-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    S
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.sarah.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.sarah.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.sarah.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.sarah.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Mike's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    M
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.mike.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.mike.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.mike.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.mike.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Alex's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    A
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.alex.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.alex.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.alex.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.alex.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Emma's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    E
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.emma.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.emma.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.emma.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.emma.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* James's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    J
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.james.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.james.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.james.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.james.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Maria's Testimonial */}
            <Card className="bg-gradient-to-br from-neutral-900 to-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-all duration-300 hover:shadow-2xl hover:shadow-white/5">
              <CardContent className="pt-8 pb-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    M
                  </div>
                  <div>
                    <h4 className="font-semibold text-white">{t("testimonials.maria.name")}</h4>
                    <p className="text-sm text-gray-400">{t("testimonials.maria.role")}</p>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      {t("testimonials.maria.location")}
                    </div>
                  </div>
                </div>
                <p className="text-gray-300 mb-6 leading-relaxed">
                  &quot;{t("testimonials.maria.quote")}&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 bg-gradient-to-b from-black to-neutral-950 relative z-10">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              Simple, Transparent Pricing
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <p className="text-xl text-gray-400 mb-8">
              Choose the perfect plan for your trading journey
            </p>

            {/* Billing Toggle */}
            <div className="flex items-center justify-center gap-4 mb-12">
              <span className="text-gray-400">Monthly</span>
              <div className="relative">
                <input
                  type="checkbox"
                  id="yearly-billing"
                  className="sr-only peer"
                  checked={isYearly}
                  onChange={(e) => setIsYearly(e.target.checked)}
                />
                <label
                  htmlFor="yearly-billing"
                  className="block w-14 h-7 bg-neutral-700 peer-checked:bg-white rounded-full cursor-pointer transition-colors"
                >
                  <div className="w-6 h-6 bg-white peer-checked:bg-black rounded-full absolute top-0.5 left-0.5 peer-checked:translate-x-7 transition-transform"></div>
                </label>
              </div>
              <span className="text-white">Yearly</span>
              <Badge className="bg-green-500/20 border-green-500/50 text-green-400 px-2 py-1 text-xs">
                Save 16%
              </Badge>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 items-stretch">
            {pricingPlans.map((plan) => (
              <Card
                key={plan.id}
                className={`relative transition-all duration-300 hover:scale-105 flex flex-col h-full ${
                  plan.popular
                    ? 'bg-gradient-to-b from-white/5 to-neutral-950 border-2 border-white shadow-2xl shadow-white/10'
                    : 'bg-neutral-950/50 backdrop-blur-sm border border-neutral-800 hover:border-neutral-700'
                } rounded-xl`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-50 whitespace-nowrap">
                    <Badge className="bg-white text-black px-3 py-1.5 font-semibold rounded-full shadow-lg text-sm">
                      Popular
                    </Badge>
                  </div>
                )}

                <CardHeader className="text-center pb-4">
                  <CardTitle className={`text-2xl font-semibold mb-2 ${
                    plan.popular ? 'text-white' : 'text-gray-300'
                  }`}>
                    {plan.name}
                  </CardTitle>
                  <p className={`text-sm mb-4 ${
                    plan.popular ? 'text-gray-300' : 'text-gray-400'
                  }`}>
                    {plan.description}
                  </p>

                  <div className="mb-6">
                    <div className="flex items-baseline justify-center gap-1">
                      <span className={`text-4xl font-bold ${
                        plan.popular ? 'text-white' : 'text-gray-300'
                      }`}>
                        {isYearly ? plan.yearlyPrice === 0 ? 'Free' : `$${plan.yearlyPrice}` : plan.monthlyPrice === 0 ? 'Free' : `$${plan.monthlyPrice}`}
                      </span>
                      {(isYearly ? plan.yearlyPrice > 0 : plan.monthlyPrice > 0) && (
                        <span className="text-gray-500">/{isYearly ? 'year' : 'month'}</span>
                      )}
                    </div>
                    {isYearly && plan.monthlyPrice > 0 && (
                      <div className="text-sm text-green-400 mt-1">
                        Save ${(plan.monthlyPrice * 12 - plan.yearlyPrice).toFixed(2)}/year
                      </div>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-6 flex-grow flex flex-col">
                  <div>
                    <h4 className={`font-medium mb-3 ${
                      plan.popular ? 'text-white' : 'text-gray-300'
                    }`}>
                      Features
                    </h4>
                    <ul className="space-y-3">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <CheckCircle className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                            plan.popular ? 'text-green-400' : 'text-green-500'
                          }`} />
                          <span className={`text-sm ${
                            plan.popular ? 'text-gray-300' : 'text-gray-400'
                          }`}>
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {plan.limitations.length > 0 && (
                    <div>
                      <h4 className={`font-medium mb-3 ${
                        plan.popular ? 'text-white' : 'text-gray-300'
                      }`}>
                        Limitations
                      </h4>
                      <ul className="space-y-3">
                        {plan.limitations.map((limitation, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <div className="w-5 h-5 mt-0.5 flex-shrink-0 flex items-center justify-center">
                              <div className="w-3 h-0.5 bg-gray-500 rounded-full" />
                            </div>
                            <span className={`text-sm ${
                              plan.popular ? 'text-gray-400' : 'text-gray-500'
                            }`}>
                              {limitation}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-auto"> {/* This pushes the button to the bottom */}
                    <Link href="/dashboard/upgrade">
                    <Button
                      className={`w-full py-3 font-medium rounded-lg transition-all duration-300 ${
                        plan.popular
                          ? 'bg-white text-black hover:bg-gray-200 font-semibold shadow-lg'
                          : plan.id === 'free'
                          ? 'bg-neutral-800 hover:bg-neutral-700 text-white border-0'
                          : 'bg-neutral-800 hover:bg-neutral-700 text-white border-0'
                      }`}
                    >
                      {plan.cta}
                      <ArrowRight className="ml-2 w-4 h-4" />
                    </Button>
                  </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pricing Footer */}
          <div className="text-center mt-16">
            <div className="bg-neutral-900/50 backdrop-blur-sm border border-neutral-800 rounded-xl p-8 max-w-4xl mx-auto">
              <div className="flex flex-wrap justify-center items-center gap-8 text-gray-300 mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>Cancel anytime</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-400" />
                  <span>No hidden fees</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-blue-400" />
                  <span>Instant access</span>
                </div>
              </div>
              <p className="text-gray-400">
                All plans include our core trading journal features. Upgrade or downgrade anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-24 px-6 bg-gradient-to-r from-neutral-900 via-black to-neutral-900 relative z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1)_0%,transparent_70%)]" />
        <div className="container mx-auto max-w-5xl text-center relative z-10">
          <div className="mb-8">
            <div className="flex items-center justify-center mb-6">
              <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center shadow-2xl">
                <Sparkles className="w-10 h-10 text-black" />
              </div>
            </div>
            <h2 className="text-5xl md:text-7xl font-light mb-6 leading-tight">
              {t("finalCta.title")}
              <span className="block font-normal bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">
                {t("finalCta.titleHighlight")}
              </span>
            </h2>
          </div>

          <p className="text-2xl text-gray-300 mb-6 max-w-4xl mx-auto leading-relaxed">
            {t("finalCta.subtitle")}
          </p>
          
          <p className="text-lg text-gray-400 mb-12 max-w-3xl mx-auto">
            {t("finalCta.description")}
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center mb-12">
            <Button
              size="lg"
              className="bg-white text-black hover:bg-gray-200 font-semibold px-10 py-4 rounded-xl shadow-2xl hover:shadow-white/20 transition-all duration-300"
            >
              {t("finalCta.startTrial")}
              <ArrowRight className="ml-3 w-6 h-6" />
            </Button>
            <Button
              size="lg"
            >
              {t("finalCta.learnMore")}
            </Button>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-8 text-gray-400">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-400" />
              </div>
              {t("finalCta.trust.noCreditCard")}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                <Clock className="w-5 h-5 text-blue-400" />
              </div>
              {t("finalCta.trust.freeTrial")}
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                <Zap className="w-5 h-5 text-purple-400" />
              </div>
              {t("finalCta.trust.quickSetup")}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-black border-t border-neutral-900 relative z-10">
        <div className="container mx-auto max-w-5xl">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white">Keptrade</h3>
              </div>
              <p className="text-gray-500 leading-relaxed">
                {t("footer.tagline")}
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">
                {t("footer.product.title")}
              </h4>
              <ul className="space-y-2 text-gray-500">
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.product.features")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.product.pricing")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.product.api")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.product.integrations")}
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">
                {t("footer.support.title")}
              </h4>
              <ul className="space-y-2 text-gray-500">
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.support.helpCenter")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.support.contact")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.support.status")}
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  {t("footer.support.community")}
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-neutral-900 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-gray-500">{t("footer.legal.copyright")}</div>
            <div className="flex gap-6 text-sm text-gray-500">
              <span className="hover:text-white cursor-pointer transition-colors">
                {t("footer.legal.privacy")}
              </span>
              <span className="hover:text-white cursor-pointer transition-colors">
                {t("footer.legal.terms")}
              </span>
              <span className="hover:text-white cursor-pointer transition-colors">
                {t("footer.legal.cookies")}
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}