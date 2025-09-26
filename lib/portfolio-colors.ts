export type PortfolioColorOption = {
  value: string;
  hex: string;
};

export const portfolioColorOptions: PortfolioColorOption[] = [
  { value: 'red', hex: '#f87171' },
  { value: 'orange', hex: '#fb923c' },
  { value: 'amber', hex: '#fbbf24' },
  { value: 'green', hex: '#34d399' },
  { value: 'teal', hex: '#14b8a6' },
  { value: 'blue', hex: '#3b82f6' },
  { value: 'indigo', hex: '#6366f1' },
  { value: 'violet', hex: '#8b5cf6' },
  { value: 'pink', hex: '#ec4899' },
  { value: 'slate', hex: '#64748b' },
];

export function getPortfolioColorHex(value?: string | null) {
  if (!value) {
    return '#3b82f6';
  }

  if (value.startsWith('#')) {
    return value;
  }

  const match = portfolioColorOptions.find((option) => option.value === value);
  return match ? match.hex : '#3b82f6';
}
