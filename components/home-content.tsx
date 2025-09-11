"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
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
} from "lucide-react";

export function HomeContent() {
  const t = useTranslations();

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <div className="absolute inset-0 bg-gradient-to-b from-neutral-900 to-neutral-950 -z-10" />
      {/* Header */}
      <header className="border-b border-neutral-800 bg-black/90 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-sm flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-black" />
            </div>
            <div className="font-bold text-xl text-white">Keptrade</div>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Button
              variant="ghost"
              className="text-gray-400 hover:text-white hover:bg-neutral-800/50"
            >
              {t("nav.login")}
            </Button>
            <Button className="bg-white text-black hover:bg-gray-200 font-medium border-0">
              {t("nav.getStarted")}
            </Button>
          </div>
        </div>
      </header>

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
              size="lg"
              className="bg-white text-black hover:bg-gray-200 font-medium text-lg px-8 py-3 border-0"
            >
              {t("hero.startFreeTrial")}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border border-neutral-600 text-white hover:border-white hover:bg-neutral-900 text-lg px-8 py-3"
            >
              {t("hero.watchDemo")}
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
