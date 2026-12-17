import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';

export function formatNaira(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formatted = new Intl.NumberFormat(MARKETPLACE_CONFIG.currencyLocale, {
    maximumFractionDigits: 0,
  }).format(Math.round(safeAmount));
  return `${MARKETPLACE_CONFIG.currencySymbol}${formatted}`;
}

export function isValidPhoneNumber(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s\-().+]/g, '');
  if (!/^\d+$/.test(cleaned)) return false;

  // Accept Nigerian local format (070/080/081/090/091 + 8 digits = 11 digits)
  if (/^0[789][01]\d{8}$/.test(cleaned)) return true;

  // Accept Nigerian international format (234 + 10 digits = 13 digits)
  if (/^234[789][01]\d{8}$/.test(cleaned)) return true;

  // Accept general international numbers (10 to 15 digits, not starting with 0)
  return cleaned.length >= 10 && cleaned.length <= 15 && !cleaned.startsWith('0');
}

export function generateOrderReference(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `MH-${num}`;
}
