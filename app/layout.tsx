import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'sonner';
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.keptrade.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Keptrade – Intelligent Trading Journal & Analytics Platform',
    template: '%s | Keptrade'
  },
  description: 'Keptrade helps active traders journal every position, analyse performance, and make smarter decisions with real-time insights.',
  keywords: [
    'trading journal',
    'trade analytics',
    'portfolio tracking',
    'performance insights',
    'Keptrade'
  ],
  alternates: {
    canonical: siteUrl
  },
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: 'Keptrade',
    title: 'Keptrade – Intelligent Trading Journal & Analytics Platform',
    description: 'Take control of your trading outcomes with structured journaling, detailed analytics, and actionable insights.',
    images: [
      {
        url: `${siteUrl}/window.svg`,
        width: 1200,
        height: 630,
        alt: 'Keptrade trading analytics dashboard'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Keptrade – Intelligent Trading Journal & Analytics Platform',
    description: 'Track, analyse, and improve your trading performance with Keptrade.',
    images: [`${siteUrl}/window.svg`]
  }
};

export const viewport: Viewport = {
  themeColor: '#000000'
};

/**
 * Root layout that wraps the application with authentication, theming, and global UI providers.
 *
 * @param children - The page or app content to render inside the layout
 * @returns A React element containing the top-level `<html>` and `<body>` with `ClerkProvider`, `ThemeProvider`, `Toaster`, and the provided `children`
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ClerkProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            storageKey="keptrade-theme"
          >
            {children}
            <Toaster
              richColors
              position="top-right"
              closeButton
              expand={true}
              toastOptions={{
                style: {
                  background: '#ffffff',
                  color: '#000000',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.15), 0 10px 10px -5px rgb(0 0 0 / 0.1)',
                  fontSize: '14px',
                  fontWeight: '500',
                  zIndex: 9999,
                },
                className: 'data-[type=error]:!bg-red-50 data-[type=error]:!text-red-900 data-[type=error]:!border-red-200 data-[type=success]:!bg-green-50 data-[type=success]:!text-green-900 data-[type=success]:!border-green-200',
                descriptionClassName: 'text-gray-600 text-sm',
                actionButtonStyle: {
                  background: '#000000',
                  color: '#ffffff',
                  border: 'none',
                  fontWeight: '500',
                },
                cancelButtonStyle: {
                  background: '#f3f4f6',
                  color: '#374151',
                  border: 'none',
                  fontWeight: '500',
                },
              }}
            />
          </ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}