"use client";

import { SignedIn, SignedOut, useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, BarChart3, Target, Activity, DollarSign, Shield, Zap, Users, ArrowRight, CheckCircle } from "lucide-react";

function UserWelcome() {
  const { user } = useUser();
  
  return (
    <Card className="border-chart-1 bg-gradient-to-r from-chart-1/5 to-chart-1/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-6 w-6 text-chart-1" />
          Welcome back, {user?.firstName || "Trader"}!
        </CardTitle>
        <CardDescription>
          Ready to continue your trading journal journey? Your performance is waiting.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-4">
          <Button asChild className="flex-1">
            <a href="/dashboard">
              <BarChart3 className="mr-2 h-4 w-4" />
              Open Dashboard
            </a>
          </Button>
          <Button variant="outline" asChild className="flex-1">
            <a href="/dashboard/trades">
              <Activity className="mr-2 h-4 w-4" />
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
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="text-center space-y-6 max-w-4xl mx-auto">
            <Badge variant="outline" className="mb-4">
              <Zap className="w-3 h-3 mr-1" />
              Professional Trading Journal
            </Badge>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Master Your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-chart-1 to-chart-3">
                Forex Trading
              </span>{" "}
              Journey
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Track, analyze, and improve your trading performance with our advanced journal platform. 
              Built for serious forex traders who want to achieve consistent profitability.
            </p>
            
            <SignedOut>
              <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                <Button size="lg" className="text-lg px-8">
                  Start Free Trial
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button variant="outline" size="lg" className="text-lg px-8">
                  View Demo
                </Button>
              </div>
            </SignedOut>
            
            <SignedIn>
              <div className="mt-8">
                <UserWelcome />
              </div>
            </SignedIn>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything You Need to Trade Successfully
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Comprehensive tools designed to help you track, analyze, and improve your trading performance.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-1/10 flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6 text-chart-1" />
                </div>
                <CardTitle>Advanced Analytics</CardTitle>
                <CardDescription>
                  Comprehensive performance metrics, risk analysis, and detailed trading statistics.
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
                  <Activity className="w-6 h-6 text-chart-3" />
                </div>
                <CardTitle>Trade Tracking</CardTitle>
                <CardDescription>
                  Log every trade with detailed entry/exit points, risk management, and market analysis.
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center mb-4">
                  <Target className="w-6 h-6 text-chart-2" />
                </div>
                <CardTitle>Goal Setting</CardTitle>
                <CardDescription>
                  Set and track your trading goals with progress monitoring and achievement insights.
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-1/10 flex items-center justify-center mb-4">
                  <DollarSign className="w-6 h-6 text-chart-1" />
                </div>
                <CardTitle>Portfolio Management</CardTitle>
                <CardDescription>
                  Track multiple accounts and portfolios with real-time P&L calculations.
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center mb-4">
                  <Shield className="w-6 h-6 text-chart-4" />
                </div>
                <CardTitle>Risk Management</CardTitle>
                <CardDescription>
                  Advanced risk metrics, position sizing calculators, and risk-reward analysis.
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-chart-5/10 flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-chart-5" />
                </div>
                <CardTitle>Community Insights</CardTitle>
                <CardDescription>
                  Learn from other successful traders and share your insights with the community.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Trusted by Professional Traders
            </h2>
            <p className="text-xl text-muted-foreground">
              Join thousands of traders who have improved their performance with KepTrade
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-chart-1 mb-2">10K+</div>
              <div className="text-muted-foreground">Active Traders</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-chart-1 mb-2">2M+</div>
              <div className="text-muted-foreground">Trades Logged</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-chart-1 mb-2">95%</div>
              <div className="text-muted-foreground">Satisfaction Rate</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-chart-1 mb-2">24/7</div>
              <div className="text-muted-foreground">Support Available</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-primary-foreground mb-4">
            Ready to Transform Your Trading?
          </h2>
          <p className="text-xl text-primary-foreground/80 mb-8 max-w-2xl mx-auto">
            Start your journey to consistent profitability with our comprehensive trading journal platform.
          </p>
          
          <SignedOut>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" variant="secondary" className="text-lg px-8">
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button size="lg" variant="outline" className="text-lg px-8 border-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/10">
                Contact Sales
              </Button>
            </div>
          </SignedOut>
          
          <SignedIn>
            <Button size="lg" variant="secondary" className="text-lg px-8" asChild>
              <a href="/dashboard">
                <BarChart3 className="mr-2 h-5 w-5" />
                Go to Dashboard
              </a>
            </Button>
          </SignedIn>
        </div>
      </section>
    </div>
  );
}
