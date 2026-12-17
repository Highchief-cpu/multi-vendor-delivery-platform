import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { CartItem, CustomerOrderDetails, Vendor } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

export interface WhatsAppOrderPayload {
  orderRef: string;
  vendor: Vendor;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  customer: CustomerOrderDetails;
}

/**
 * Normalizes a phone number for WhatsApp click-to-chat (digits only, international format).
 * Converts Nigerian local numbers beginning with `0` (e.g. `0803 123 4567`) to `2348031234567`,
 * handles `00234...`, `+234 (0)803...`, and strips whitespace, brackets, dashes, and `+`.
 */
export function normalizeWhatsAppNumber(raw: string): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';

  // Strip international dialing prefix "00" (e.g., 00234... -> 234...)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Fix accidental "2340..." where a leading 0 was kept after +234
  if (digits.startsWith('2340') && digits.length === 14) {
    digits = `234${digits.slice(4)}`;
  }

  // Convert 11-digit Nigerian local number starting with 0 -> 234XXXXXXXXXX
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[789]/.test(digits)) {
    // Handle 10-digit Nigerian mobile number without leading 0
    digits = `234${digits}`;
  }

  return digits;
}

export function sanitizeWhatsAppNumber(raw: string): string {
  return normalizeWhatsAppNumber(raw);
}

export function isValidWhatsAppNumber(rawOrNormalized: string): boolean {
  const normalized = normalizeWhatsAppNumber(rawOrNormalized);
  if (!/^\d{10,15}$/.test(normalized)) return false;
  if (normalized.startsWith('0')) return false;
  if (/^(\d)\1+$/.test(normalized)) return false;

  // Enforce standard 13-digit E.164 length when targeting Nigeria (+234)
  if (normalized.startsWith('234') && normalized.length !== 13) {
    return false;
  }

  return true;
}

export function formatDisplayWhatsAppNumber(raw: string): string {
  const normalized = normalizeWhatsAppNumber(raw);
  return normalized ? `+${normalized}` : 'Invalid number';
}

export function generateWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const { orderRef, vendor, items, subtotal, deliveryFee, total, customer } = payload;

  const itemLines = items.map(
    (item, index) =>
      `${index + 1}. ${item.quantity}x ${item.name} (${item.unitLabel} @ ${formatNaira(item.price)}) — ${formatNaira(item.price * item.quantity)}`
  );

  const lines: string[] = [
    `*New ${MARKETPLACE_CONFIG.brandName} Order (${orderRef})*`,
    `Store: ${vendor.name}`,
    '',
    '*Customer Details*',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Delivery Address: ${customer.deliveryAddress.trim()}`,
  ];

  if (customer.deliveryInstructions.trim()) {
    lines.push(`Delivery Note: ${customer.deliveryInstructions.trim()}`);
  }

  lines.push(
    '',
    '*Order Items*',
    ...itemLines,
    '',
    `Subtotal: ${formatNaira(subtotal)}`,
    `Delivery Fee: ${deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}`,
    `*Total: ${formatNaira(total)}*`,
    '',
    'Please confirm availability, payment details, and estimated delivery time. Thank you!'
  );

  return lines.join('\n');
}

export function buildWhatsAppClickToChatUrl(whatsappNumber: string, message: string): string | null {
  const normalized = normalizeWhatsAppNumber(whatsappNumber);
  if (!isValidWhatsAppNumber(normalized)) {
    return null;
  }
  const trimmedMessage = message.trim();
  if (!trimmedMessage) {
    return null;
  }
  return `https://wa.me/${normalized}?text=${encodeURIComponent(trimmedMessage)}`;
}
