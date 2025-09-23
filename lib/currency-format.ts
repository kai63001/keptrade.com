/**
 * Format currency with proper commas and currency symbol
 * @param amount - The amount to format (can be string or number)
 * @param currency - Currency code (default: 'USD')
 * @param locale - Locale for formatting (default: 'en-US')
 * @returns Formatted currency string
 */
export function formatCurrency(
  amount: string | number,
  currency: string = 'USD',
  locale: string = 'en-US'
): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return '$0.00';
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
}

/**
 * Format number with commas but no currency symbol
 * @param amount - The amount to format (can be string or number)
 * @param locale - Locale for formatting (default: 'en-US')
 * @returns Formatted number string with commas
 */
export function formatNumber(
  amount: string | number,
  locale: string = 'en-US'
): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return '0';
  }

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
}

/**
 * Format large numbers with commas, removing decimal places for whole numbers
 * @param amount - The amount to format (can be string or number)
 * @param locale - Locale for formatting (default: 'en-US')
 * @returns Formatted number string
 */
export function formatLargeNumber(
  amount: string | number,
  locale: string = 'en-US'
): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (isNaN(numAmount)) {
    return '0';
  }

  // If it's a whole number, don't show decimals
  if (Number.isInteger(numAmount)) {
    return new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
    }).format(numAmount);
  }

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
}