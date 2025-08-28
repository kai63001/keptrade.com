"use client"

import { useState, useEffect } from "react"
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  TrendingUp, 
  Menu, 
  X, 
  ArrowRight,
  BarChart3,
  Shield,
  Users,
  FileText,
  Phone,
  Play,
  Sparkles,
  ChevronDown,
  Globe,
  Star
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export function LandingNavbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const navigationItems = [
    {
      label: "Features",
      href: "#features",
      dropdown: [
        { label: "Advanced Analytics", href: "#analytics", icon: BarChart3, desc: "Real-time performance metrics" },
        { label: "Trade Tracking", href: "#tracking", icon: TrendingUp, desc: "Comprehensive trade logging" },
        { label: "Risk Management", href: "#risk", icon: Shield, desc: "Advanced risk controls" },
        { label: "Portfolio Management", href: "#portfolio", icon: BarChart3, desc: "Multi-account tracking" }
      ]
    },
    {
      label: "Solutions",
      href: "#solutions",
      dropdown: [
        { label: "For Individual Traders", href: "#individual", icon: Users, desc: "Personal trading journal" },
        { label: "For Trading Teams", href: "#teams", icon: Users, desc: "Collaborative analytics" },
        { label: "For Institutions", href: "#enterprise", icon: Globe, desc: "Enterprise solutions" }
      ]
    },
    { label: "Pricing", href: "#pricing" },
    { label: "Resources", href: "#resources" },
    { label: "About", href: "#about" }
  ]

  return (
    <nav className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-500",
      isScrolled 
        ? "bg-background/90 backdrop-blur-2xl border-b border-border/30 shadow-2xl shadow-primary/10 glass" 
        : "bg-transparent"
    )}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          {/* Logo Section */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/30 to-chart-1/30 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500 animate-glow"></div>
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-chart-1 shadow-glow group-hover:shadow-2xl group-hover:scale-105 transition-all duration-500">
                <TrendingUp className="h-6 w-6 text-white group-hover:animate-pulse" />
              </div>
            </div>
            <div className="hidden sm:block">
              <div className="text-2xl font-bold bg-gradient-to-r from-primary to-chart-1 bg-clip-text text-transparent">
                KepTrade
              </div>
              <div className="text-xs text-muted-foreground -mt-1">Trading Journal</div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            {navigationItems.map((item) => (
              <div key={item.label} className="relative group">
                {item.dropdown ? (
                  <div
                    className="flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-medium text-foreground hover:text-primary hover:bg-primary/5 transition-all duration-300 cursor-pointer group"
                    onMouseEnter={() => setActiveDropdown(item.label)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <span>{item.label}</span>
                    <ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:rotate-180" />
                  </div>
                ) : (
                  <Link 
                    href={item.href}
                    className="px-4 py-2 rounded-xl text-sm font-medium text-foreground hover:text-primary hover:bg-primary/5 hover:shadow-soft transition-all duration-300 group"
                  >
                    {item.label}
                  </Link>
                )}

                {/* Dropdown Menu */}
                {item.dropdown && (
                  <div 
                    className={cn(
                      "absolute top-full left-0 mt-2 w-80 glass-dark backdrop-blur-2xl border border-border/30 rounded-2xl shadow-2xl shadow-primary/20 opacity-0 invisible transform translate-y-4 scale-95 transition-all duration-500",
                      activeDropdown === item.label && "opacity-100 visible translate-y-0 scale-100"
                    )}
                    onMouseEnter={() => setActiveDropdown(item.label)}
                    onMouseLeave={() => setActiveDropdown(null)}
                  >
                    <div className="p-6 space-y-4">
                      {item.dropdown.map((subItem) => (
                        <Link 
                          key={subItem.label}
                          href={subItem.href}
                          className="flex items-start gap-4 p-3 rounded-xl hover:bg-primary/5 hover:shadow-soft transition-all duration-300 group"
                        >
                          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/10 to-chart-1/10 flex items-center justify-center border border-primary/20 group-hover:border-primary/40 group-hover:scale-105 transition-all duration-300">
                            <subItem.icon className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium text-foreground group-hover:text-primary transition-colors">{subItem.label}</div>
                            <div className="text-sm text-muted-foreground">{subItem.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-4">
            {/* Status Badge */}
            <div className="hidden md:block">
              <Badge variant="outline" className="px-3 py-1 text-xs border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors">
                <div className="w-2 h-2 rounded-full bg-chart-1 mr-2 animate-pulse"></div>
                Live Trading
              </Badge>
            </div>

            <SignedOut>
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="sm" className="hidden sm:flex rounded-xl hover:bg-primary/5">
                  <FileText className="h-4 w-4 mr-2" />
                  Login
                </Button>
                <Button size="sm" className="bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg shadow-primary/25 rounded-xl">
                  <Play className="h-4 w-4 mr-2" />
                  Start Free Trial
                </Button>
              </div>
            </SignedOut>
            
            <SignedIn>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" className="hidden sm:flex rounded-xl border-2" asChild>
                  <Link href="/dashboard">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Dashboard
                  </Link>
                </Button>
                <UserButton 
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: "w-10 h-10 rounded-xl",
                    }
                  }}
                />
              </div>
            </SignedIn>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden p-2 h-10 w-10 rounded-xl"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 right-0 bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-2xl">
            <div className="p-6 space-y-6">
              {/* Mobile Navigation Items */}
              <div className="space-y-4">
                {navigationItems.map((item) => (
                  <div key={item.label}>
                    <Link 
                      href={item.href}
                      className="block px-4 py-3 rounded-xl text-base font-medium text-foreground hover:text-primary hover:bg-primary/5 transition-all"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </Link>
                    {item.dropdown && (
                      <div className="ml-4 mt-2 space-y-2">
                        {item.dropdown.map((subItem) => (
                          <Link 
                            key={subItem.label}
                            href={subItem.href}
                            className="block px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all"
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            {subItem.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Mobile Actions */}
              <div className="border-t border-border/50 pt-6 space-y-4">
                <SignedOut>
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full rounded-xl border-2" size="lg">
                      <FileText className="h-4 w-4 mr-2" />
                      Login
                    </Button>
                    <Button className="w-full bg-gradient-to-r from-primary to-chart-1 hover:from-primary/90 hover:to-chart-1/90 shadow-lg rounded-xl" size="lg">
                      <Play className="h-4 w-4 mr-2" />
                      Start Free Trial
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </div>
                </SignedOut>
                
                <SignedIn>
                  <Button variant="outline" className="w-full rounded-xl border-2" size="lg" asChild>
                    <Link href="/dashboard" onClick={() => setIsMobileMenuOpen(false)}>
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Go to Dashboard
                    </Link>
                  </Button>
                </SignedIn>

                {/* Mobile Status */}
                <div className="flex justify-center">
                  <Badge variant="outline" className="px-4 py-2 border-primary/30 bg-primary/5">
                    <div className="w-2 h-2 rounded-full bg-chart-1 mr-2 animate-pulse"></div>
                    Live Trading Platform
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}