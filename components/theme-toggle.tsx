"use client"

import * as React from "react"
import { Moon, Sun, Palette, Check, Monitor } from "lucide-react"
import { useTheme } from "next-themes"
import { useThemeColors } from "@/components/theme-provider"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"

export function ThemeToggle() {
  const { setTheme, theme } = useTheme()
  const { colorScheme, setColorScheme, availableSchemes } = useThemeColors()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="icon" 
          className="relative overflow-hidden bg-background/50 backdrop-blur-sm border-border/50 hover:bg-muted/50 transition-all duration-300 hover:scale-105 shadow-soft hover:shadow-glow"
        >
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all duration-500 dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all duration-500 dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-chart-1/10 opacity-0 hover:opacity-100 transition-opacity duration-300" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-56 bg-background/95 backdrop-blur-lg border-border/50 shadow-soft"
      >
        <DropdownMenuLabel>Theme Mode</DropdownMenuLabel>
        <DropdownMenuItem 
          onClick={() => setTheme("light")}
          className="hover:bg-muted/50 transition-colors duration-200 cursor-pointer"
        >
          <Sun className="mr-2 h-4 w-4" />
          Light
          {theme === "light" && <div className="ml-auto w-2 h-2 bg-primary rounded-full" />}
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => setTheme("dark")}
          className="hover:bg-muted/50 transition-colors duration-200 cursor-pointer"
        >
          <Moon className="mr-2 h-4 w-4" />
          Dark
          {theme === "dark" && <div className="ml-auto w-2 h-2 bg-primary rounded-full" />}
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => setTheme("system")}
          className="hover:bg-muted/50 transition-colors duration-200 cursor-pointer"
        >
          <Monitor className="mr-2 h-4 w-4" />
          System
          {theme === "system" && <div className="ml-auto w-2 h-2 bg-primary rounded-full" />}
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        
        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="hover:bg-muted/50 transition-colors duration-200">
            <Palette className="mr-2 h-4 w-4" />
            Color Scheme
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="bg-background/95 backdrop-blur-lg border-border/50 shadow-soft">
            <DropdownMenuLabel>Choose Colors</DropdownMenuLabel>
            {availableSchemes.map((scheme) => (
              <DropdownMenuItem
                key={scheme.id}
                onClick={() => setColorScheme(scheme.id)}
                className="flex items-center justify-between hover:bg-muted/50 transition-colors duration-200 cursor-pointer"
              >
                <div className="flex items-center">
                  <div 
                    className="mr-2 h-4 w-4 rounded-full border border-border shadow-sm"
                    style={{ backgroundColor: scheme.colors.primary }}
                  />
                  <div>
                    <div className="font-medium">{scheme.name}</div>
                    <div className="text-xs text-muted-foreground">{scheme.description}</div>
                  </div>
                </div>
                {colorScheme === scheme.id && <div className="w-2 h-2 bg-primary rounded-full" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}