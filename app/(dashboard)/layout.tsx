"use client"

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { BarChart3, TrendingUp, Wallet, PieChart, Settings, FileText, Target, DollarSign, Activity, User, Home } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { PortfolioSwitcher } from "@/components/portfolio-switcher"
import { PortfolioProvider, usePortfolio } from "@/contexts/portfolio-context"
import { UserButton } from "@clerk/nextjs"

function HeaderPortfolioIndicator() {
  const { selectedPortfolio } = usePortfolio()
  
  return (
    <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-card border border-border/50">
      <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/10">
        <Wallet className="h-3 w-3 text-primary" />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-foreground">{selectedPortfolio.name}</span>
        <Badge variant={selectedPortfolio.status === "Demo" ? "secondary" : "default"} className="text-xs px-2 py-0.5">
          {selectedPortfolio.status}
        </Badge>
      </div>
    </div>
  )
}

function AppSidebar() {
  const { selectedPortfolio } = usePortfolio()
  
  return (
    <Sidebar variant="inset" className="border-r border-border/50">
      <SidebarHeader className="border-b border-border/50 bg-card/50">
        <div className="flex items-center gap-3 px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <TrendingUp className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold text-foreground">KepTrade</span>
            <span className="text-xs text-muted-foreground font-medium">Trading Platform</span>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="px-4 py-6">
        {/* Portfolio Switcher */}
        <div className="mb-6">
          <PortfolioSwitcher />
        </div>
        
        {/* Main Navigation */}
        <div className="space-y-2">
          <div className="px-2 mb-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Trading</h3>
          </div>
          
          <SidebarMenu className="space-y-1">
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard">
                  <BarChart3 className="h-5 w-5" />
                  <span className="font-medium">Overview</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/trades">
                  <Activity className="h-5 w-5" />
                  <span className="font-medium">Trades</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/analytics">
                  <TrendingUp className="h-5 w-5" />
                  <span className="font-medium">Analytics</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/portfolio">
                  <Wallet className="h-5 w-5" />
                  <span className="font-medium">Portfolio</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
        
        {/* Analytics Section */}
        <div className="space-y-2 mt-8">
          <div className="px-2 mb-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Analytics</h3>
          </div>
          
          <SidebarMenu className="space-y-1">
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/performance">
                  <PieChart className="h-5 w-5" />
                  <span className="font-medium">Performance</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/goals">
                  <Target className="h-5 w-5" />
                  <span className="font-medium">Goals</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/reports">
                  <FileText className="h-5 w-5" />
                  <span className="font-medium">Reports</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
        
        {/* Settings Section */}
        <div className="space-y-2 mt-8">
          <div className="px-2 mb-4">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">System</h3>
          </div>
          
          <SidebarMenu className="space-y-1">
            <SidebarMenuItem>
              <SidebarMenuButton asChild className="h-11 px-3 rounded-lg hover:bg-accent/50 transition-colors">
                <Link href="/dashboard/settings">
                  <Settings className="h-5 w-5" />
                  <span className="font-medium">Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarContent>
      
      <SidebarFooter className="border-t border-border/50 bg-card/30">
        <div className="p-4 space-y-4">
          <div className="rounded-xl bg-card border border-border/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/10">
                <DollarSign className="h-4 w-4 text-primary" />
              </div>
              <span className="text-sm font-semibold text-foreground">Monthly P&L</span>
            </div>
            <div className={`text-xl font-bold mb-1 ${
              selectedPortfolio.profit >= 0 ? "text-primary" : "text-destructive"
            }`}>
              {selectedPortfolio.profit >= 0 ? "+" : ""}${selectedPortfolio.profit.toFixed(2)}
            </div>
            <div className={`text-xs font-medium ${
              selectedPortfolio.profitPercent >= 0 ? "text-primary" : "text-destructive"
            }`}>
              {selectedPortfolio.profitPercent >= 0 ? "+" : ""}{selectedPortfolio.profitPercent}% this month
            </div>
          </div>
          
          <Button variant="ghost" size="sm" className="w-full justify-start h-10 px-3 rounded-lg" asChild>
            <Link href="/">
              <Home className="h-4 w-4 mr-3" />
              <span className="font-medium">Back to Home</span>
            </Link>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <PortfolioProvider>
      <SidebarProvider>
        <AppSidebar />
        <main className="flex-1 overflow-hidden">
          <div className="flex h-screen flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-card/30 backdrop-blur-sm">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="h-10 w-10 rounded-lg hover:bg-accent/50 transition-colors" />
                <div className="hidden sm:block">
                  <HeaderPortfolioIndicator />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-sm font-medium text-muted-foreground hidden md:block">
                  Trading Dashboard
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <UserButton 
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox: "h-10 w-10 rounded-lg",
                        userButtonPopoverCard: "shadow-xl border border-border/50 bg-card",
                        userButtonPopoverMain: "bg-card",
                        userButtonPopoverFooter: "bg-muted/20 border-t border-border/50"
                      }
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              {children}
            </div>
          </div>
        </main>
      </SidebarProvider>
    </PortfolioProvider>
  )
}