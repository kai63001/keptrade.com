import { PortfolioTransactionsManager } from '@/components/portfolio/portfolio-transactions-manager';

export default async function PortfolioTransactionsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <PortfolioTransactionsManager portfolioId={id} />;
}
