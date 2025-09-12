import { ClerkProvider } from '@clerk/nextjs';
import PortfolioGuard from '@/components/portfolio/portfolio-guard';

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <PortfolioGuard>
        {children}
      </PortfolioGuard>
    </ClerkProvider>
  );
}