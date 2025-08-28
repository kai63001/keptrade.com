"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"
import { type ThemeProviderProps } from "next-themes"

// Custom theme context for color schemes
interface ThemeContextType {
  colorScheme: string
  setColorScheme: (scheme: string) => void
  availableSchemes: ColorScheme[]
}

interface ColorScheme {
  id: string
  name: string
  description: string
  colors: {
    primary: string
    secondary: string
    accent: string
  }
}

const defaultSchemes: ColorScheme[] = [
  {
    id: 'blue',
    name: 'Ocean Blue',
    description: 'Professional blue theme',
    colors: {
      primary: 'oklch(0.50 0.20 220)',
      secondary: 'oklch(0.96 0.006 220)',
      accent: 'oklch(0.94 0.013 220)'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald Green',
    description: 'Fresh green theme',
    colors: {
      primary: 'oklch(0.50 0.20 160)',
      secondary: 'oklch(0.96 0.006 160)',
      accent: 'oklch(0.94 0.013 160)'
    }
  },
  {
    id: 'purple',
    name: 'Royal Purple',
    description: 'Elegant purple theme',
    colors: {
      primary: 'oklch(0.50 0.20 280)',
      secondary: 'oklch(0.96 0.006 280)',
      accent: 'oklch(0.94 0.013 280)'
    }
  },
  {
    id: 'orange',
    name: 'Sunset Orange',
    description: 'Warm orange theme',
    colors: {
      primary: 'oklch(0.50 0.20 40)',
      secondary: 'oklch(0.96 0.006 40)',
      accent: 'oklch(0.94 0.013 40)'
    }
  }
]

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined)

export function useThemeColors() {
  const context = React.useContext(ThemeContext)
  if (!context) {
    throw new Error('useThemeColors must be used within a ThemeProvider')
  }
  return context
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  const [colorScheme, setColorScheme] = React.useState('blue')

  // Apply color scheme to CSS variables
  React.useEffect(() => {
    const scheme = defaultSchemes.find(s => s.id === colorScheme)
    if (scheme) {
      const root = document.documentElement
      root.style.setProperty('--primary', scheme.colors.primary)
      root.style.setProperty('--secondary', scheme.colors.secondary)
      root.style.setProperty('--accent', scheme.colors.accent)
      
      // Store in localStorage
      localStorage.setItem('color-scheme', colorScheme)
    }
  }, [colorScheme])

  // Load saved color scheme on mount
  React.useEffect(() => {
    const saved = localStorage.getItem('color-scheme')
    if (saved && defaultSchemes.find(s => s.id === saved)) {
      setColorScheme(saved)
    }
  }, [])

  const contextValue: ThemeContextType = {
    colorScheme,
    setColorScheme,
    availableSchemes: defaultSchemes
  }

  return (
    <ThemeContext.Provider value={contextValue}>
      <NextThemesProvider {...props}>{children}</NextThemesProvider>
    </ThemeContext.Provider>
  )
}