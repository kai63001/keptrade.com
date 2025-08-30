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
import { usePathname } from "next/navigation"

function HeaderPortfolioIndicator() {
  const { selectedPortfolio } = usePortfolio()
  
  if (!selectedPortfolio) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-card border border-border/50">
        <div className="flex h-6 w-6 items-center justify-center rounded bg-primary/10">
          <Wallet className="h-3 w-3 text-primary" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">No Portfolio</span>
        </div>
      </div>
    )
  }
  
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
  const pathname = usePathname()
  
  return (
    <Sidebar variant="inset" className="border-r border-border">
      <SidebarHeader className="border-b border-border bg-card">
        <div className="flex items-center gap-3 px-6 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <TrendingUp className="h-6 w-6 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-foreground">KepTrade</span>
            <span className="text-xs text-muted-foreground">Trading Platform</span>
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
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard">
                  <BarChart3 className="h-4 w-4 data-[active=true]:animate-pulse" />
                  <span className="font-medium">Overview</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/trades'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/trades">
                  <Activity className="h-4 w-4" />
                  <span>Trades</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/analytics'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/analytics">
                  <TrendingUp className="h-4 w-4" />
                  <span>Analytics</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/portfolio'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/portfolio">
                  <Wallet className="h-4 w-4" />
                  <span>Portfolio</span>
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
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/performance'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/performance">
                  <PieChart className="h-4 w-4" />
                  <span>Performance</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/goals'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/goals">
                  <Target className="h-4 w-4" />
                  <span>Goals</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            
            <SidebarMenuItem>
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/reports'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/reports">
                  <FileText className="h-4 w-4" />
                  <span>Reports</span>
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
              <SidebarMenuButton 
                asChild 
                isActive={pathname === '/dashboard/settings'}
                className="h-10 px-3 rounded-md hover:bg-primary/5 data-[active=true]:bg-primary/10 data-[active=true]:text-primary data-[active=true]:shadow-md data-[active=true]:border-l-4 data-[active=true]:border-l-primary data-[active=true]:font-semibold"
              >
                <Link href="/dashboard/settings">
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </div>
      </SidebarContent>
      
      <SidebarFooter className="border-t border-border bg-card">
        <div className="p-4">
          {selectedPortfolio ? (
            <div className="rounded-lg bg-muted/20 border border-border p-3">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Monthly P&L</span>
              </div>
              <div className={`text-lg font-semibold mb-1 ${
                selectedPortfolio.profit >= 0 ? "text-green-600" : "text-red-600"
              }`}>
                {selectedPortfolio.profit >= 0 ? "+" : ""}${selectedPortfolio.profit.toFixed(2)}
              </div>
              <div className="flex items-center gap-2">
                <Badge 
                  variant="outline" 
                  className={`text-xs ${
                    selectedPortfolio.profitPercent >= 0 ? "text-green-600 border-green-600/20" : "text-red-600 border-red-600/20"
                  }`}
                >
                  {selectedPortfolio.profitPercent >= 0 ? "+" : ""}{selectedPortfolio.profitPercent.toFixed(1)}%
                </Badge>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-muted/20 border border-border p-3">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Monthly P&L</span>
              </div>
              <div className="text-sm text-muted-foreground">
                No portfolio selected
              </div>
            </div>
          )}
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
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="h-10 w-10 rounded-md hover:bg-accent" />
                <div className="hidden sm:block">
                  <HeaderPortfolioIndicator />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-sm text-muted-foreground hidden md:block">
                  Trading Dashboard
                </div>
                <div className="flex items-center gap-4">
                  <UserButton 
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox: "h-9 w-9 rounded-lg",
                        userButtonPopoverCard: "shadow-lg border border-border bg-card",
                        userButtonPopoverMain: "bg-card",
                        userButtonPopoverFooter: "bg-muted/20 border-t border-border"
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