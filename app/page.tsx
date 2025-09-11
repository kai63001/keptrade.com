import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Target,
  Shield,
  Zap,
  Users,
  CheckCircle,
  Star,
  ArrowRight,
  DollarSign,
  Clock,
  Brain,
  LineChart,
  Sparkles,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-950 text-white">{/* Clean minimal background */}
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
            <Button
              variant="ghost"
              className="text-gray-400 hover:text-white hover:bg-neutral-800/50"
            >
              Login
            </Button>
            <Button className="bg-white text-black hover:bg-gray-200 font-medium border-0">
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-24 px-6 relative z-10">
        <div className="container mx-auto max-w-5xl text-center">
          {/* Simple Badge */}
          <div className="mb-8">
            <Badge className="bg-neutral-900 border border-neutral-700 text-gray-400 px-4 py-2">
              Trusted by 10,000+ Traders
            </Badge>
          </div>

          {/* Clean Headline */}
          <h1 className="text-5xl md:text-7xl font-light mb-8 leading-tight tracking-tight">
            <span className="text-white block mb-2">Turn Your Trading</span>
            <span className="text-white font-normal">Chaos Into Profit</span>
          </h1>

          {/* Clean Subtitle */}
          <p className="text-xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed">
            Stop losing money to emotional trades and missed patterns.
            Keptrade&apos;s intelligent trading journal transforms your trading data
            into actionable insights that boost your win rate by 40%.
          </p>

          {/* Minimal CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Button
              size="lg"
              className="bg-white text-black hover:bg-gray-200 font-medium text-lg px-8 py-3 border-0"
            >
              Start Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border border-neutral-600 text-white hover:border-white hover:bg-neutral-900 text-lg px-8 py-3"
            >
              Watch Demo
            </Button>
          </div>

          {/* Clean Trust Indicators */}
          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              No credit card required
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              14-day free trial
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              Cancel anytime
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 px-6 bg-neutral-950 relative z-10">
        <div className="container mx-auto max-w-5xl text-center">
          <h2 className="text-4xl md:text-5xl font-light text-white mb-4">
            Are You Tired of These
            <span className="block font-normal">Trading Frustrations?</span>
          </h2>
          <div className="w-16 h-0.5 bg-white mx-auto mb-16" />

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <TrendingDown className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  Repeating Costly Mistakes
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  Making the same trading errors because you can&apos;t track
                  patterns in your losses
                </p>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <Brain className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  Emotional Trading Decisions
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  FOMO and panic trades destroying your account because you lack
                  data-driven discipline
                </p>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-8 pb-8 text-center">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
                  <BarChart3 className="w-6 h-6 text-black" />
                </div>
                <h3 className="font-medium text-xl text-white mb-4">
                  No Clear Progress Tracking
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  Unable to measure improvement or identify what strategies
                  actually work for you
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-8">
            <p className="text-xl text-gray-300">
              <span className="text-white font-bold text-2xl">95%</span> of
              traders lose money -
              <span className="text-white font-medium">
                but it doesn&apos;t have to be you.
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 relative z-10">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              Everything You Need to
              <span className="block font-normal">Trade Like a Pro</span>
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <p className="text-xl text-gray-400 max-w-2xl mx-auto">
              Transform your trading with intelligent analytics, automated
              insights, and proven strategies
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
                  AI-Powered Analytics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Advanced algorithms analyze your trades to identify winning
                  patterns and costly mistakes automatically.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Win/loss pattern recognition
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Risk-reward optimization
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Performance trend analysis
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
                  Psychology Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Monitor your emotional state and decision-making patterns to
                  eliminate costly psychological biases.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Emotion vs. performance correlation
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    FOMO and revenge trading alerts
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Confidence scoring system
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Smart Goals */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Target className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  Smart Goal Setting
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Set realistic, data-driven goals and track your progress with
                  personalized milestones.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Adaptive target setting
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Progress visualization
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Achievement celebrations
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Risk Management */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  Risk Management
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Advanced risk controls and position sizing recommendations to
                  protect your capital.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Dynamic position sizing
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Drawdown protection alerts
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Portfolio heat mapping
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Real-Time Insights */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <Zap className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  Real-Time Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Get instant feedback on your trades with live performance
                  metrics and improvement suggestions.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Live P&L tracking
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Trade quality scoring
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Instant improvement tips
                  </li>
                </ul>
              </CardContent>
            </Card>

            {/* Advanced Reporting */}
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="pb-4">
                <div className="w-12 h-12 bg-white rounded-sm flex items-center justify-center mb-4">
                  <LineChart className="w-6 h-6 text-black" />
                </div>
                <CardTitle className="text-lg font-medium text-white">
                  Advanced Reporting
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-gray-400 leading-relaxed">
                  Comprehensive reports that help you understand your trading
                  edge and areas for improvement.
                </p>
                <ul className="space-y-2 text-sm text-gray-500">
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Weekly/monthly summaries
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Strategy performance breakdown
                  </li>
                  <li className="flex items-center gap-3">
                    <div className="w-1 h-1 bg-white rounded-full" />
                    Exportable analytics
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-20 px-6 bg-neutral-950 relative z-10">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              Join Thousands of
              <span className="block font-normal">Profitable Traders</span>
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <div className="flex justify-center items-center gap-3 mb-8">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-white text-white" />
                ))}
              </div>
              <span className="text-lg text-gray-400">
                4.9/5 from 2,000+ reviews
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-6 pb-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <h4 className="font-medium text-white">Sarah M.</h4>
                    <p className="text-sm text-gray-400">Day Trader</p>
                  </div>
                </div>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  &quot;Increased my win rate from 45% to 68% in just 3 months. The
                  psychology tracking was a game-changer for controlling my
                  emotions.&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-white text-white" />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-6 pb-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <h4 className="font-medium text-white">Mike R.</h4>
                    <p className="text-sm text-gray-400">Swing Trader</p>
                  </div>
                </div>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  &quot;Finally profitable after 2 years of losses. The AI insights
                  helped me identify my biggest mistakes and fix them quickly.&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-white text-white" />
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardContent className="pt-6 pb-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                    <Clock className="w-6 h-6 text-black" />
                  </div>
                  <div>
                    <h4 className="font-medium text-white">Alex T.</h4>
                    <p className="text-sm text-gray-400">Options Trader</p>
                  </div>
                </div>
                <p className="text-gray-400 mb-4 leading-relaxed">
                  &quot;Saves me 2+ hours daily on trade analysis. The automated
                  reporting lets me focus on trading instead of spreadsheets.&quot;
                </p>
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-white text-white" />
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 relative z-10">
        <div className="container mx-auto max-w-5xl">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-light text-white mb-6">
              Choose Your
              <span className="block font-normal">Success Plan</span>
            </h2>
            <div className="w-16 h-0.5 bg-white mx-auto mb-8" />
            <p className="text-xl text-gray-400">
              Start free, upgrade when you&apos;re ready to maximize your profits
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl font-medium text-white mb-4">
                  Starter
                </CardTitle>
                <div>
                  <span className="text-3xl font-light text-white">Free</span>
                  <p className="text-gray-500 mt-1">Forever</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Up to 50 trades/month</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Basic analytics</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Manual trade entry</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Basic reports</span>
                  </li>
                </ul>
                <Button className="w-full bg-neutral-800 hover:bg-neutral-700 text-white border-0 py-2">
                  Get Started Free
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-neutral-950 border-2 border-white hover:border-gray-300 transition-colors relative">
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-white text-black px-3 py-1 font-medium">
                  Most Popular
                </Badge>
              </div>
              <CardHeader className="text-center pb-4 pt-6">
                <CardTitle className="text-xl font-medium text-white mb-4">
                  Pro
                </CardTitle>
                <div>
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-3xl font-light text-white">$29</span>
                    <span className="text-gray-400">/month</span>
                  </div>
                  <p className="text-gray-400 mt-1">14-day free trial</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">Unlimited trades</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">AI-powered analytics</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">Psychology tracking</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">Advanced reporting</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">Risk management tools</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-white">Email support</span>
                  </li>
                </ul>
                <Button className="w-full bg-white text-black hover:bg-gray-200 border-0 py-2 font-medium">
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors">
              <CardHeader className="text-center pb-4">
                <CardTitle className="text-xl font-medium text-white mb-4">
                  Enterprise
                </CardTitle>
                <div>
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-3xl font-light text-white">$99</span>
                    <span className="text-gray-400">/month</span>
                  </div>
                  <p className="text-gray-500 mt-1">For serious traders</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Everything in Pro</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">API integrations</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Custom strategies</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">Priority support</span>
                  </li>
                  <li className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span className="text-gray-400">
                      1-on-1 coaching session
                    </span>
                  </li>
                </ul>
                <Button
                  className="w-full border border-neutral-600 hover:border-white text-white hover:bg-neutral-900 bg-transparent py-2"
                  variant="outline"
                >
                  Contact Sales
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mt-12">
            <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-6 max-w-3xl mx-auto">
              <p className="text-lg text-gray-300 mb-2">
                <span className="text-white font-medium">
                  30-day money-back guarantee
                </span>{" "}
                •<span className="text-white font-medium"> Cancel anytime</span>{" "}
                •<span className="text-white font-medium"> No hidden fees</span>
              </p>
              <p className="text-gray-400">
                Join 10,000+ traders who&apos;ve improved their performance with
                Keptrade
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 px-6 bg-neutral-950 relative z-10">
        <div className="container mx-auto max-w-4xl text-center text-white">
          <div className="mb-6">
            <div className="w-16 h-16 bg-white rounded-sm flex items-center justify-center mx-auto mb-6">
              <TrendingUp className="w-8 h-8 text-black" />
            </div>
            <h2 className="text-4xl md:text-5xl font-light mb-4">
              Ready to Transform
              <span className="block font-normal">Your Trading?</span>
            </h2>
          </div>

          <p className="text-xl text-gray-400 mb-12 max-w-3xl mx-auto">
            Join thousands of traders who&apos;ve turned their losses into consistent
            profits with data-driven insights
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Button
              size="lg"
              className="bg-white text-black hover:bg-gray-200 font-medium text-lg px-8 py-3 border-0"
            >
              Start Your Free Trial
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border border-neutral-600 text-white hover:border-white hover:bg-neutral-900 text-lg px-8 py-3"
            >
              Schedule Demo
            </Button>
          </div>

          <div className="flex flex-wrap justify-center items-center gap-6 text-gray-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              No credit card required
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              14-day free trial
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-white" />
              Setup in 2 minutes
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
                The intelligent trading journal that helps you trade smarter,
                not harder.
              </p>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">Product</h4>
              <ul className="space-y-2 text-gray-500">
                <li className="hover:text-white cursor-pointer transition-colors">
                  Features
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  Pricing
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  API
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  Integrations
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-white mb-4">Support</h4>
              <ul className="space-y-2 text-gray-500">
                <li className="hover:text-white cursor-pointer transition-colors">
                  Help Center
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  Contact
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  Status
                </li>
                <li className="hover:text-white cursor-pointer transition-colors">
                  Community
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-neutral-900 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-gray-500">
              © 2024 Keptrade. All rights reserved.
            </div>
            <div className="flex gap-6 text-sm text-gray-500">
              <span className="hover:text-white cursor-pointer transition-colors">
                Privacy Policy
              </span>
              <span className="hover:text-white cursor-pointer transition-colors">
                Terms of Service
              </span>
              <span className="hover:text-white cursor-pointer transition-colors">
                Cookie Policy
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
