import { PortfolioTransactionsManager } from '@/components/portfolio/portfolio-transactions-manager';

export default function PortfolioTransactionsPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;

  return <PortfolioTransactionsManager portfolioId={id} />;
}
