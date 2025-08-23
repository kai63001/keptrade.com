"use client"

import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { BarChart3, TrendingUp, Wallet, PieChart, Settings, FileText, Target, DollarSign, Activity, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { PortfolioSwitcher } from "@/components/portfolio-switcher"
import { PortfolioProvider, usePortfolio } from "@/contexts/portfolio-context"
import { UserButton } from "@clerk/nextjs"

function HeaderPortfolioIndicator() {
  const { selectedPortfolio } = usePortfolio()
  
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sidebar-accent/30 border border-sidebar-accent">
      <Wallet className="h-4 w-4 text-primary" />
      <span className="text-sm font-medium">{selectedPortfolio.name}</span>
      <Badge variant={selectedPortfolio.status === "Demo" ? "secondary" : "default"} className="text-xs">
        {selectedPortfolio.status}
      </Badge>
    </div>
  )
}

function AppSidebar() {
  const { selectedPortfolio } = usePortfolio()
  
  return (
    <Sidebar variant="inset">
      <SidebarHeader>
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <TrendingUp className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">KepTrade</span>
              <span className="truncate text-xs text-muted-foreground">Trading Journal</span>
            </div>
          </div>
        </div>
        <Separator />
      </SidebarHeader>
      
      <SidebarContent>
        {/* Portfolio Switcher */}
        <div className="px-2 py-4">
          <PortfolioSwitcher />
        </div>
        
        <Separator className="mx-2" />
        
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard">
                <BarChart3 />
                <span>Overview</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/trades">
                <Activity />
                <span>Trades</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/analytics">
                <TrendingUp />
                <span>Analytics</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/portfolio">
                <Wallet />
                <span>Portfolio</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/performance">
                <PieChart />
                <span>Performance</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/goals">
                <Target />
                <span>Goals</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/reports">
                <FileText />
                <span>Reports</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        
        <Separator className="my-4" />
        
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <Link href="/dashboard/settings">
                <Settings />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarContent>
      
      <SidebarFooter>
        <div className="p-4 space-y-4">
          <div className="rounded-lg bg-muted p-3">
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="h-4 w-4 text-chart-1" />
              <span className="font-medium">Monthly P&L</span>
            </div>
            <div className={`mt-1 text-lg font-bold ${
              selectedPortfolio.profit >= 0 ? "text-chart-1" : "text-chart-2"
            }`}>
              {selectedPortfolio.profit >= 0 ? "+" : ""}${selectedPortfolio.profit.toFixed(2)}
            </div>
            <div className={`text-xs ${
              selectedPortfolio.profitPercent >= 0 ? "text-chart-1" : "text-chart-2"
            }`}>
              {selectedPortfolio.profitPercent >= 0 ? "+" : ""}{selectedPortfolio.profitPercent}% this month
            </div>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <TrendingUp className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>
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
            <div className="flex items-center justify-between p-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="flex items-center gap-3">
                <SidebarTrigger className="h-9 w-9" />
                <div className="hidden sm:block">
                  <HeaderPortfolioIndicator />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground hidden md:block">
                  Trading Dashboard
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <UserButton 
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox: "h-9 w-9",
                        userButtonPopoverCard: "shadow-2xl border-2 border-primary/10",
                        userButtonPopoverMain: "bg-background",
                        userButtonPopoverFooter: "bg-muted/30"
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