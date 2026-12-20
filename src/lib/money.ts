/**
 * Formats integer minor units (e.g., paise/cents) safely without IEEE 754 float currency arithmetic.
 */
export function formatMinorUnitsCurrency(
  minorUnits: number,
  currencyCode = 'INR',
  locale = 'en-IN',
): string {
  const safeMinor = Number.isFinite(minorUnits) ? Math.trunc(minorUnits) : 0;
  const isNegative = safeMinor < 0;
  const absMinor = Math.abs(safeMinor);
  const whole = Math.floor(absMinor / 100);
  const frac = absMinor % 100;
  const numeric = Number(`${whole}.${String(frac).padStart(2, '0')}`);

  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
    return isNegative ? `-${formatted}` : formatted;
  } catch {
    const sign = isNegative ? '-' : '';
    return `${sign}${currencyCode} ${whole}.${String(frac).padStart(2, '0')}`;
  }
}

export function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}
