import { ClerkProvider } from '@clerk/nextjs';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from 'sonner';
import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning>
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
