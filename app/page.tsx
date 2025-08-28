"use client";

import { SignedIn, SignedOut, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  BarChart3, 
  Target, 
  Activity, 
  Shield, 
  Zap, 
  Users, 
  ArrowRight, 
  CheckCircle,
  Star,
  Globe,
  Award,
  Sparkles,
  Clock,
  Play,
  ChevronRight,
  Monitor,
  Wallet
} from "lucide-react";
import { LandingNavbar } from "@/components/landing-navbar";
import { Meteors } from "@/components/magicui/meteors";
import { AnimatedBeam } from "@/components/magicui/animated-beam";
import { BorderBeam } from "@/components/magicui/border-beam";
import { Ripple } from "@/components/magicui/ripple";
import { Particles } from "@/components/magicui/particles";

function UserWelcome() {
  const { user } = useUser();
  
  return (
    <Card className="relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-chart-1/5 to-background shadow-2xl">
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-chart-1/10 opacity-50"></div>
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-chart-1/20 to-transparent rounded-full blur-3xl"></div>
      <CardHeader className="relative">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-chart-1 flex items-center justify-center shadow-lg">
            <TrendingUp className="h-6 w-6 text-white" />
          </div>
          <div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent">
              Welcome back, {user?.firstName || "Trader"}!
            </CardTitle>
            <CardDescription className="text-base">
              Your trading performance dashboard is ready. Continue your journey to profitability.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-background/50 border border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 rounded-full bg-chart-1 animate-pulse"></div>
              <span className="text-sm font-medium text-chart-1">Portfolio Active</span>
            </div>
            <div className="text-2xl font-bold">+$4,231</div>
            <div className="text-sm text-muted-foreground">Monthly P&L</div>
          </div>
          <div className="p-4 rounded-xl bg-background/50 border border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <Award className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Win Rate</span>
            </div>
            <div className="text-2xl font-bold">72.5%</div>
            <div className="text-sm text-muted-foreground">This month</div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild className="flex-1 h-12 bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg">
            <a href="/dashboard">
              <BarChart3 className="mr-2 h-5 w-5" />
              Open Dashboard
            </a>
          </Button>
          <Button variant="outline" asChild className="flex-1 h-12 border-2 hover:bg-primary/5">
            <a href="/dashboard/trades">
              <Activity className="mr-2 h-5 w-5" />
              Add New Trade
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20">
      {/* Landing Page Navbar */}
      <LandingNavbar />
      
      {/* Enhanced Hero Section */}
      <section className="relative py-24 lg:py-40 pt-36 lg:pt-48 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <Particles
            className="absolute inset-0"
            quantity={100}
            ease={80}
            color="#3b82f6"
            refresh
          />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-primary/10 to-chart-1/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-chart-1/10 to-primary/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
          <Ripple className="absolute inset-0" />
        </div>
        
        <div className="container mx-auto px-6 sm:px-8 lg:px-12 relative">
          <div className="text-center space-y-12 max-w-6xl mx-auto">
            {/* Status Badge */}
            <div className="flex justify-center">
              <div className="relative">
                <Badge variant="outline" className="px-6 py-3 text-sm font-medium border-2 border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all duration-300 rounded-full">
                  <Sparkles className="w-4 h-4 mr-2 text-primary" />
                  Professional Trading Journal Platform
                  <Star className="w-4 h-4 ml-2 text-yellow-500 fill-current" />
                </Badge>
                <BorderBeam size={200} duration={15} delay={5} />
              </div>
            </div>
            
            {/* Main Heading */}
            <div className="space-y-8">
              <div className="relative">
                <h1 className="text-6xl md:text-8xl lg:text-9xl font-bold tracking-tight leading-[0.9]">
                  Master Your{" "}
                  <span className="relative">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-chart-1 to-primary animate-gradient">
                      Trading
                    </span>
                    <div className="absolute -bottom-3 left-0 right-0 h-1.5 bg-gradient-to-r from-primary to-chart-1 rounded-full opacity-60"></div>
                  </span>
                  {" "}Journey
                </h1>
                <Meteors number={30} />
              </div>
              
              <p className="text-xl md:text-2xl lg:text-3xl text-muted-foreground max-w-4xl mx-auto leading-relaxed font-light">
                Transform your trading performance with our{" "}
                <span className="font-semibold text-primary">AI-powered analytics</span>,{" "}
                comprehensive tracking, and professional-grade insights.
                Built for traders who demand excellence.
              </p>
            </div>
            
            {/* Key Benefits */}
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              {[
                { icon: CheckCircle, text: "Real-time Analytics" },
                { icon: Shield, text: "Bank-level Security" },
                { icon: Zap, text: "Lightning Fast" },
                { icon: Globe, text: "Global Markets" }
              ].map((benefit, index) => (
                <div key={index} className="flex items-center gap-2 px-4 py-2 rounded-full bg-background/80 border border-border/50 shadow-sm">
                  <benefit.icon className="w-4 h-4 text-chart-1" />
                  <span className="font-medium">{benefit.text}</span>
                </div>
              ))}
            </div>
            
            {/* Action Buttons */}
            <SignedOut>
              <div className="flex flex-col sm:flex-row gap-6 justify-center mt-16">
                <div className="relative group">
                  <Button size="lg" className="text-xl px-12 py-7 h-auto bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-2xl shadow-primary/25 rounded-2xl transition-all duration-300 transform hover:scale-105 font-semibold">
                    <Play className="mr-3 h-6 w-6" />
                    Start Free Trial
                    <ArrowRight className="ml-3 h-6 w-6 transition-transform group-hover:translate-x-1" />
                  </Button>
                  <BorderBeam size={300} duration={12} delay={9} />
                </div>
                <Button variant="outline" size="lg" className="text-xl px-12 py-7 h-auto border-2 hover:bg-muted/50 rounded-2xl transition-all duration-300 hover:scale-105 font-semibold">
                  <Monitor className="mr-3 h-6 w-6" />
                  Watch Demo
                </Button>
              </div>
              
              {/* Trust Indicators */}
              <div className="flex flex-col items-center gap-6 mt-12">
                <p className="text-base text-muted-foreground font-medium">Trusted by 10,000+ professional traders worldwide</p>
                <div className="flex items-center gap-8 opacity-60">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="w-16 h-10 bg-muted/50 rounded-lg flex items-center justify-center">
                      <div className="w-12 h-6 bg-gradient-to-r from-muted-foreground/30 to-muted-foreground/50 rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            </SignedOut>
            
            <SignedIn>
              <div className="mt-12">
                <UserWelcome />
              </div>
            </SignedIn>
          </div>
        </div>
      </section>

      {/* Enhanced Features Section */}
      <section id="features" className="relative py-32 lg:py-40 bg-gradient-to-b from-muted/30 via-background to-muted/20 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <Particles
            className="absolute inset-0"
            quantity={80}
            ease={70}
            color="#3b82f6"
            refresh
          />
          <div className="absolute top-1/3 left-1/3 w-72 h-72 bg-gradient-to-r from-primary/5 to-chart-1/5 rounded-full blur-3xl animate-pulse delay-500"></div>
          <div className="absolute bottom-1/3 right-1/3 w-72 h-72 bg-gradient-to-r from-chart-1/5 to-primary/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>
        
        <div className="container mx-auto px-6 sm:px-8 lg:px-12 relative">
          <div className="text-center mb-24">
            <div className="flex justify-center mb-8">
              <div className="relative">
                <Badge variant="outline" className="px-6 py-3 text-sm font-medium border-2 border-primary/30 bg-primary/5 hover:bg-primary/10 transition-all duration-300 rounded-full">
                  <Zap className="w-4 h-4 mr-2 text-primary" />
                  Professional Trading Tools
                  <Sparkles className="w-4 h-4 ml-2 text-chart-1" />
                </Badge>
                <BorderBeam size={220} duration={12} delay={5} />
              </div>
            </div>
            
            <div className="relative mb-8">
              <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.9]">
                Everything You Need to{" "}
                <span className="relative">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-chart-1 to-primary animate-gradient">
                    Trade Successfully
                  </span>
                  <div className="absolute -bottom-3 left-0 right-0 h-1.5 bg-gradient-to-r from-primary to-chart-1 rounded-full opacity-60"></div>
                </span>
              </h2>
              <Meteors number={20} />
            </div>
            
            <p className="text-xl md:text-2xl lg:text-3xl text-muted-foreground max-w-4xl mx-auto leading-relaxed font-light">
              Comprehensive tools designed to help you{" "}
              <span className="font-semibold text-primary">track, analyze, and improve</span>{" "}
              your trading performance with professional-grade precision.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
            {/* Advanced Analytics Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-chart-1/10 transition-all duration-500 hover:scale-105 hover:border-chart-1/30">
                <div className="absolute inset-0 bg-gradient-to-br from-chart-1/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-chart-1/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-chart-1/20 to-green-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-chart-1/10 to-green-500/10 flex items-center justify-center border border-chart-1/20 group-hover:border-chart-1/40 transition-all duration-300">
                      <BarChart3 className="w-8 h-8 text-chart-1 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-chart-1 transition-colors duration-300">Advanced Analytics</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-chart-1 animate-pulse"></div>
                      <span className="text-sm font-medium text-chart-1">Real-time</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Comprehensive performance metrics, risk analysis, and detailed trading statistics with AI-powered insights.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-chart-1 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={18} delay={2} />
            </div>
            
            {/* Trade Tracking Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-primary/10 transition-all duration-500 hover:scale-105 hover:border-primary/30">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-blue-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-blue-500/10 flex items-center justify-center border border-primary/20 group-hover:border-primary/40 transition-all duration-300">
                      <Activity className="w-8 h-8 text-primary group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-primary transition-colors duration-300">Trade Tracking</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                      <span className="text-sm font-medium text-primary">Automated</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Log every trade with detailed entry/exit points, risk management, and comprehensive market analysis.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={16} delay={4} />
            </div>
            
            {/* Goal Setting Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-500 hover:scale-105 hover:border-orange-500/30">
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-500/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-500/20 to-yellow-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500/10 to-yellow-500/10 flex items-center justify-center border border-orange-500/20 group-hover:border-orange-500/40 transition-all duration-300">
                      <Target className="w-8 h-8 text-orange-500 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-orange-500 transition-colors duration-300">Goal Setting</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
                      <span className="text-sm font-medium text-orange-500">Targeted</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Set and track your trading goals with progress monitoring and detailed achievement insights.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-orange-500 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={20} delay={6} />
            </div>
            
            {/* Portfolio Management Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-green-500/10 transition-all duration-500 hover:scale-105 hover:border-green-500/30">
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-green-500/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 flex items-center justify-center border border-green-500/20 group-hover:border-green-500/40 transition-all duration-300">
                      <Wallet className="w-8 h-8 text-green-500 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-green-500 transition-colors duration-300">Portfolio Management</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                      <span className="text-sm font-medium text-green-500">Multi-account</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Track multiple accounts and portfolios with real-time P&L calculations and performance analytics.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-green-500 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={14} delay={8} />
            </div>
            
            {/* Risk Management Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-red-500/10 transition-all duration-500 hover:scale-105 hover:border-red-500/30">
                <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-500/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-red-500/20 to-pink-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500/10 to-pink-500/10 flex items-center justify-center border border-red-500/20 group-hover:border-red-500/40 transition-all duration-300">
                      <Shield className="w-8 h-8 text-red-500 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-red-500 transition-colors duration-300">Risk Management</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                      <span className="text-sm font-medium text-red-500">Protected</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Advanced risk metrics, position sizing calculators, and comprehensive risk-reward analysis.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={22} delay={10} />
            </div>
            
            {/* Community Insights Card */}
            <div className="relative group">
              <Card className="relative overflow-hidden border-2 border-border/50 bg-gradient-to-br from-card to-muted/30 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-500 hover:scale-105 hover:border-purple-500/30">
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              <CardHeader className="relative p-8">
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 rounded-2xl blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/10 to-indigo-500/10 flex items-center justify-center border border-purple-500/20 group-hover:border-purple-500/40 transition-all duration-300">
                      <Users className="w-8 h-8 text-purple-500 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  <div>
                    <CardTitle className="text-xl font-bold mb-2 group-hover:text-purple-500 transition-colors duration-300">Community Insights</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></div>
                      <span className="text-sm font-medium text-purple-500">Social</span>
                    </div>
                  </div>
                </div>
                
                <CardDescription className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors duration-300">
                  Learn from other successful traders and share your insights with the professional trading community.
                </CardDescription>
                
                <div className="mt-6 flex items-center gap-2 text-sm font-medium text-purple-500 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                  <span>Learn more</span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </CardHeader>
                <Meteors number={10} />
              </Card>
              <BorderBeam size={250} duration={24} delay={12} />
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Stats Section */}
      <section id="about" className="relative py-32 lg:py-40 overflow-hidden">
        {/* Background Elements */}
        <div className="absolute inset-0">
          <Particles
            className="absolute inset-0"
            quantity={60}
            ease={50}
            color="#3b82f6"
            refresh
          />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-primary/5 to-chart-1/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-chart-1/5 to-primary/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
          <Ripple className="absolute inset-0" />
        </div>
        
        <div className="container mx-auto px-6 sm:px-8 lg:px-12 relative">
          <div className="text-center mb-24">
            <div className="flex justify-center mb-8">
              <Badge variant="outline" className="px-6 py-3 text-sm font-medium border-2 border-chart-1/30 bg-chart-1/5 hover:bg-chart-1/10 transition-all duration-300 rounded-full">
                <Award className="w-4 h-4 mr-2 text-chart-1" />
                Proven Track Record
                <Globe className="w-4 h-4 ml-2 text-primary" />
              </Badge>
            </div>
            
            <div className="relative mb-8">
              <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold leading-[0.9]">
                Trusted by{" "}
                <span className="relative">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-chart-1 via-primary to-chart-1 animate-gradient">
                    Professional Traders
                  </span>
                  <div className="absolute -bottom-3 left-0 right-0 h-1.5 bg-gradient-to-r from-chart-1 to-primary rounded-full opacity-60"></div>
                </span>
              </h2>
              <Meteors number={15} />
            </div>
            
            <p className="text-xl md:text-2xl lg:text-3xl text-muted-foreground max-w-4xl mx-auto leading-relaxed font-light">
              Join thousands of traders who have{" "}
              <span className="font-semibold text-primary">improved their performance</span>{" "}
              and achieved consistent profitability with KepTrade.
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {/* Active Traders Stat */}
            <div className="group text-center relative">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-chart-1/10 to-green-500/10 rounded-3xl blur-2xl group-hover:blur-xl transition-all duration-500"></div>
                <div className="relative bg-gradient-to-br from-card to-muted/30 rounded-3xl p-8 border-2 border-border/50 group-hover:border-chart-1/30 transition-all duration-500 group-hover:shadow-2xl group-hover:shadow-chart-1/10">
                  <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-chart-1/10 to-green-500/10 flex items-center justify-center border border-chart-1/20">
                      <Users className="w-8 h-8 text-chart-1" />
                    </div>
                  </div>
                  <div className="text-5xl lg:text-6xl font-bold text-chart-1 mb-2 group-hover:scale-110 transition-transform duration-500">
                    10K+
                  </div>
                  <div className="text-lg font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                    Active Traders
                  </div>
                  <div className="mt-4 h-1 bg-gradient-to-r from-chart-1 to-green-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
                <BorderBeam size={200} duration={12} delay={1} />
              </div>
            </div>
            
            {/* Trades Logged Stat */}
            <div className="group text-center relative">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-blue-500/10 rounded-3xl blur-2xl group-hover:blur-xl transition-all duration-500"></div>
                <div className="relative bg-gradient-to-br from-card to-muted/30 rounded-3xl p-8 border-2 border-border/50 group-hover:border-primary/30 transition-all duration-500 group-hover:shadow-2xl group-hover:shadow-primary/10">
                  <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-blue-500/10 flex items-center justify-center border border-primary/20">
                      <Activity className="w-8 h-8 text-primary" />
                    </div>
                  </div>
                  <div className="text-5xl lg:text-6xl font-bold text-primary mb-2 group-hover:scale-110 transition-transform duration-500">
                    2M+
                  </div>
                  <div className="text-lg font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                    Trades Logged
                  </div>
                  <div className="mt-4 h-1 bg-gradient-to-r from-primary to-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
                <BorderBeam size={200} duration={14} delay={2} />
              </div>
            </div>
            
            {/* Satisfaction Rate Stat */}
            <div className="group text-center relative">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-yellow-500/10 rounded-3xl blur-2xl group-hover:blur-xl transition-all duration-500"></div>
                <div className="relative bg-gradient-to-br from-card to-muted/30 rounded-3xl p-8 border-2 border-border/50 group-hover:border-orange-500/30 transition-all duration-500 group-hover:shadow-2xl group-hover:shadow-orange-500/10">
                  <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500/10 to-yellow-500/10 flex items-center justify-center border border-orange-500/20">
                      <Award className="w-8 h-8 text-orange-500" />
                    </div>
                  </div>
                  <div className="text-5xl lg:text-6xl font-bold text-orange-500 mb-2 group-hover:scale-110 transition-transform duration-500">
                    98%
                  </div>
                  <div className="text-lg font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                    Satisfaction Rate
                  </div>
                  <div className="mt-4 h-1 bg-gradient-to-r from-orange-500 to-yellow-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
                <BorderBeam size={200} duration={16} delay={3} />
              </div>
            </div>
            
            {/* Support Availability Stat */}
            <div className="group text-center relative">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-3xl blur-2xl group-hover:blur-xl transition-all duration-500"></div>
                <div className="relative bg-gradient-to-br from-card to-muted/30 rounded-3xl p-8 border-2 border-border/50 group-hover:border-purple-500/30 transition-all duration-500 group-hover:shadow-2xl group-hover:shadow-purple-500/10">
                  <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 flex items-center justify-center border border-purple-500/20">
                      <Clock className="w-8 h-8 text-purple-500" />
                    </div>
                  </div>
                  <div className="text-5xl lg:text-6xl font-bold text-purple-500 mb-2 group-hover:scale-110 transition-transform duration-500">
                    24/7
                  </div>
                  <div className="text-lg font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                    Support Available
                  </div>
                  <div className="mt-4 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                </div>
                <BorderBeam size={200} duration={18} delay={4} />
              </div>
            </div>
          </div>
          
          {/* Additional Trust Indicators */}
          <div className="mt-20 text-center">
            <div className="flex flex-col items-center gap-8">
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-chart-1 animate-pulse"></div>
                  <span>SOC 2 Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                  <span>256-bit Encryption</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></div>
                  <span>99.9% Uptime</span>
                </div>
              </div>
              
              <div className="flex items-center gap-8 opacity-50">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="w-16 h-10 bg-muted/30 rounded-lg flex items-center justify-center border border-border/30">
                    <div className="w-12 h-6 bg-gradient-to-r from-muted-foreground/20 to-muted-foreground/40 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced CTA Section */}
      <section className="relative py-32 lg:py-40 overflow-hidden">
        {/* Enhanced Background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-chart-1 to-primary"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
          <Particles
            className="absolute inset-0"
            quantity={100}
            ease={60}
            color="#ffffff"
            refresh
          />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-white/5 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
          <Ripple className="absolute inset-0" />
        </div>
        
        <div className="container mx-auto px-6 sm:px-8 lg:px-12 relative">
          <div className="text-center max-w-6xl mx-auto">
            {/* Status Badge */}
            <div className="flex justify-center mb-12">
              <div className="relative">
                <Badge variant="outline" className="px-8 py-4 text-base font-medium border-2 border-white/30 bg-white/10 backdrop-blur-sm hover:bg-white/20 transition-all duration-300 rounded-full">
                  <Sparkles className="w-5 h-5 mr-3 text-white" />
                  Start Your Trading Journey Today
                  <ArrowRight className="w-5 h-5 ml-3 text-white" />
                </Badge>
                <BorderBeam size={280} duration={10} delay={2} />
              </div>
            </div>
            
            {/* Main Heading */}
            <div className="relative mb-12">
              <h2 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-[0.9]">
                Ready to Transform{" "}
                <span className="relative">
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-white/90 to-white animate-gradient">
                    Your Trading?
                  </span>
                  <div className="absolute -bottom-3 left-0 right-0 h-1.5 bg-gradient-to-r from-white/60 to-white/40 rounded-full"></div>
                </span>
              </h2>
              <Meteors number={25} />
            </div>
            
            <p className="text-xl md:text-2xl lg:text-3xl text-white/80 mb-16 max-w-4xl mx-auto leading-relaxed font-light">
              Start your journey to{" "}
              <span className="font-semibold text-white">consistent profitability</span>{" "}
              with our comprehensive trading journal platform. Join thousands of successful traders worldwide.
            </p>
            
            {/* Key Benefits for CTA */}
            <div className="flex flex-wrap justify-center gap-6 mb-16">
              {[
                { icon: CheckCircle, text: "Free 14-day trial" },
                { icon: Shield, text: "No credit card required" },
                { icon: Zap, text: "Setup in 2 minutes" },
                { icon: Award, text: "Cancel anytime" }
              ].map((benefit, index) => (
                <div key={index} className="flex items-center gap-3 px-6 py-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all duration-300">
                  <benefit.icon className="w-5 h-5 text-white" />
                  <span className="font-medium text-white">{benefit.text}</span>
                </div>
              ))}
            </div>
            
            {/* Action Buttons */}
            <SignedOut>
              <div className="flex flex-col sm:flex-row gap-8 justify-center mb-16">
                <div className="relative group">
                  <Button 
                    size="lg" 
                    className="text-xl px-16 py-8 h-auto bg-white text-primary hover:bg-white/90 shadow-2xl shadow-black/25 rounded-2xl transition-all duration-300 transform hover:scale-105 font-semibold"
                  >
                    <Play className="mr-4 h-7 w-7" />
                    Start Free Trial
                    <ArrowRight className="ml-4 h-7 w-7 transition-transform group-hover:translate-x-1" />
                  </Button>
                  <BorderBeam size={350} duration={8} delay={1} />
                </div>
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="text-xl px-16 py-8 h-auto border-2 border-white/30 text-white hover:bg-white/10 backdrop-blur-sm rounded-2xl transition-all duration-300 hover:scale-105 font-semibold"
                >
                  <Monitor className="mr-4 h-7 w-7" />
                  Watch Demo
                </Button>
              </div>
              
              {/* Trust Indicators */}
              <div className="text-center">
                <p className="text-white/60 text-lg mb-8 font-medium">Trusted by 10,000+ professional traders worldwide</p>
                <div className="flex items-center justify-center gap-3 text-white/40">
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <Star className="w-5 h-5 fill-current" />
                  <span className="ml-3 font-medium text-base">4.9/5 from 2,500+ reviews</span>
                </div>
              </div>
            </SignedOut>
            
            <SignedIn>
              <div className="flex justify-center">
                <div className="relative group">
                  <Button 
                    size="lg" 
                    className="text-xl px-16 py-8 h-auto bg-white text-primary hover:bg-white/90 shadow-2xl shadow-black/25 rounded-2xl transition-all duration-300 transform hover:scale-105 font-semibold" 
                    asChild
                  >
                    <a href="/dashboard">
                      <BarChart3 className="mr-4 h-7 w-7" />
                      Go to Dashboard
                      <ChevronRight className="ml-4 h-7 w-7 transition-transform group-hover:translate-x-1" />
                    </a>
                  </Button>
                  <BorderBeam size={350} duration={8} delay={1} />
                </div>
              </div>
            </SignedIn>
          </div>
        </div>
        
        {/* Bottom Gradient Fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent"></div>
      </section>
    </div>
  );
}
