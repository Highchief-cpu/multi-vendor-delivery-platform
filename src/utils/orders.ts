import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { Order, OrderStatus } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Assigned',
  'Arrived at Pickup',
  'Picked Up',
  'On the Way',
  'Delivered',
  'Rejected',
  'Cancelled',
];

export interface FulfillmentTimelineStep {
  key: string;
  status: OrderStatus;
  label: string;
  requiresRider?: boolean;
}

export const ORDER_TIMELINE_STEPS: FulfillmentTimelineStep[] = [
  { key: 'pending', status: 'Pending', label: 'Pending' },
  { key: 'vendor-accepted', status: 'Accepted', label: 'Store Accepted', requiresRider: false },
  { key: 'preparing', status: 'Preparing', label: 'Preparing' },
  { key: 'ready', status: 'Ready for Pickup', label: 'Ready' },
  { key: 'assigned', status: 'Assigned', label: 'Rider Assigned' },
  { key: 'rider-accepted', status: 'Accepted', label: 'Rider Accepted', requiresRider: true },
  { key: 'arrived', status: 'Arrived at Pickup', label: 'At Pickup' },
  { key: 'picked-up', status: 'Picked Up', label: 'Picked Up' },
  { key: 'on-the-way', status: 'On the Way', label: 'On the Way' },
  { key: 'delivered', status: 'Delivered', label: 'Delivered' },
];

export const TERMINAL_ORDER_STATUSES = new Set<OrderStatus>([
  'Delivered',
  'Rejected',
  'Cancelled',
]);

/**
 * Valid vendor status transitions enforcing forward store fulfillment.
 * Once a rider is assigned, delivery progression moves to the rider workflow.
 */
export const VENDOR_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Accepted', 'Rejected'],
  Accepted: ['Preparing', 'Rejected'],
  Preparing: ['Ready for Pickup'],
  'Ready for Pickup': ['Picked Up'],
  Assigned: [],
  'Arrived at Pickup': [],
  'Picked Up': ['On the Way'],
  'On the Way': ['Delivered'],
  Delivered: [],
  Rejected: [],
  Cancelled: [],
};

/**
 * Valid rider delivery transitions for orders assigned to that rider.
 */
export const RIDER_ALLOWED_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  Assigned: ['Accepted'],
  Accepted: ['Arrived at Pickup'],
  'Arrived at Pickup': ['Picked Up'],
  'Picked Up': ['On the Way'],
  'On the Way': ['Delivered'],
};

export interface OrderStatusStyle {
  badgeClass: string;
  dotClass: string;
  description: string;
}

export const ORDER_STATUS_STYLES: Record<OrderStatus, OrderStatusStyle> = {
  Pending: {
    badgeClass: 'bg-amber-50 border-amber-200 text-amber-900',
    dotClass: 'bg-amber-500',
    description: 'Waiting for the vendor to review and accept your order.',
  },
  Accepted: {
    badgeClass: 'bg-emerald-50 border-emerald-200 text-[#14532D]',
    dotClass: 'bg-[#15803D]',
    description: 'Order has been accepted and is moving forward.',
  },
  Preparing: {
    badgeClass: 'bg-blue-50 border-blue-200 text-blue-900',
    dotClass: 'bg-blue-600',
    description: 'Your items are currently being prepared and packed.',
  },
  'Ready for Pickup': {
    badgeClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    dotClass: 'bg-indigo-600',
    description: 'Packed and eligible for delivery rider assignment or pickup.',
  },
  Assigned: {
    badgeClass: 'bg-violet-50 border-violet-200 text-violet-900',
    dotClass: 'bg-violet-600',
    description: 'A delivery rider has been assigned and is reviewing the request.',
  },
  'Arrived at Pickup': {
    badgeClass: 'bg-cyan-50 border-cyan-200 text-cyan-900',
    dotClass: 'bg-cyan-600',
    description: 'Your assigned rider has arrived at the vendor store for pickup.',
  },
  'Picked Up': {
    badgeClass: 'bg-sky-50 border-sky-200 text-sky-900',
    dotClass: 'bg-sky-600',
    description: 'Order has been collected from the vendor by your rider.',
  },
  'On the Way': {
    badgeClass: 'bg-teal-50 border-teal-200 text-teal-900',
    dotClass: 'bg-teal-600',
    description: 'Rider is currently on the way to your delivery address.',
  },
  Delivered: {
    badgeClass: 'bg-emerald-100 border-emerald-300 text-[#14532D]',
    dotClass: 'bg-[#14532D]',
    description: 'Order delivered and completed.',
  },
  Rejected: {
    badgeClass: 'bg-red-50 border-red-200 text-red-800',
    dotClass: 'bg-red-600',
    description: 'Order could not be fulfilled by the vendor.',
  },
  Cancelled: {
    badgeClass: 'bg-stone-100 border-stone-300 text-stone-700',
    dotClass: 'bg-stone-500',
    description: 'Order was cancelled before vendor acceptance.',
  },
};

export function createUniqueOrderId(existingIds: Set<string>): string {
  for (let i = 0; i < 20; i += 1) {
    const code = Math.floor(100000 + Math.random() * 900000);
    const candidate = `ORD-${code}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `ORD-${Date.now().toString().slice(-6)}`;
}

export function isValidVendorTransition(
  from: OrderStatus,
  to: OrderStatus,
  hasAssignedRider = false
): boolean {
  if (hasAssignedRider) {
    return false;
  }
  return VENDOR_ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isValidRiderTransition(from: OrderStatus, to: OrderStatus): boolean {
  return RIDER_ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getTimelineStepIndex(status: OrderStatus, hasAssignedRider: boolean): number {
  if (status === 'Accepted') {
    return hasAssignedRider
      ? ORDER_TIMELINE_STEPS.findIndex((s) => s.key === 'rider-accepted')
      : ORDER_TIMELINE_STEPS.findIndex((s) => s.key === 'vendor-accepted');
  }
  return ORDER_TIMELINE_STEPS.findIndex((s) => s.status === status);
}

export function generateWhatsAppMessageFromOrder(order: Order): string {
  const itemLines = order.items.map(
    (item, index) =>
      `${index + 1}. ${item.quantity}x ${item.name} (${item.unitLabel} @ ${formatNaira(item.unitPrice)}) — ${formatNaira(item.lineTotal)}`
  );

  const lines: string[] = [
    `*New ${MARKETPLACE_CONFIG.brandName} Order (${order.id})*`,
    `Store: ${order.vendor.name}`,
    `Status: ${order.status}`,
    '',
    '*Customer Details*',
    `Name: ${order.customer.fullName}`,
    `Phone: ${order.customer.phone}`,
    `Delivery Address: ${order.deliveryAddress}`,
  ];

  if (order.customer.deliveryInstructions.trim()) {
    lines.push(`Delivery Note: ${order.customer.deliveryInstructions.trim()}`);
  }

  lines.push(
    '',
    '*Order Items*',
    ...itemLines,
    '',
    `Subtotal: ${formatNaira(order.subtotal)}`
  );

  if (order.discountAmount && order.discountAmount > 0) {
    lines.push(
      `Promo (${order.promoCode ?? 'DISCOUNT'}): -${formatNaira(order.discountAmount)}`
    );
  }

  lines.push(
    `Delivery Fee: ${order.deliveryFee === 0 ? 'Free' : formatNaira(order.deliveryFee)}`,
    `*Total: ${formatNaira(order.total)}*`,
    '',
    'Order recorded in MarketHub. Please confirm timing and delivery updates. Thank you!'
  );

  return lines.join('\n');
}
