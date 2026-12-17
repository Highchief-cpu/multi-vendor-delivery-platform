import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  ShieldAlert,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import { ProductVisual } from '@/src/components/ProductVisual';
import { SimulatedDeliveryMap } from '@/src/components/SimulatedDeliveryMap';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';
import { AppRoute, Order } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';
import {
  generateWhatsAppMessageFromOrder,
  ORDER_STATUS_STYLES,
  TERMINAL_ORDER_STATUSES,
} from '@/src/utils/orders';
import { buildWhatsAppClickToChatUrl } from '@/src/utils/whatsapp';

interface MyOrdersPageProps {
  onNavigate: (route: AppRoute) => void;
}

type CustomerOrderFilter = 'all' | 'active' | 'completed' | 'closed';

export function MyOrdersPage({ onNavigate }: MyOrdersPageProps) {
  const { customerOrders, customerSessionId, cancelOrderByCustomer } = useMarketplace();
  const [filter, setFilter] = useState<CustomerOrderFilter>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  const selectedOrder = useMemo<Order | null>(
    () => (selectedOrderId ? customerOrders.find((o) => o.id === selectedOrderId) ?? null : null),
    [customerOrders, selectedOrderId]
  );

  useDialogAccessibility(
    Boolean(selectedOrder),
    () => {
      setSelectedOrderId(null);
      setConfirmCancelId(null);
    },
    modalRef
  );

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    let closed = 0;
    for (const order of customerOrders) {
      if (order.status === 'Delivered') completed += 1;
      else if (order.status === 'Cancelled' || order.status === 'Rejected') closed += 1;
      else active += 1;
    }
    return {
      all: customerOrders.length,
      active,
      completed,
      closed,
    };
  }, [customerOrders]);

  const filteredOrders = useMemo(() => {
    return customerOrders.filter((order) => {
      if (filter === 'all') return true;
      if (filter === 'completed') return order.status === 'Delivered';
      if (filter === 'closed') return order.status === 'Cancelled' || order.status === 'Rejected';
      return !TERMINAL_ORDER_STATUSES.has(order.status);
    });
  }, [customerOrders, filter]);

  const handleCancelOrder = (orderId: string) => {
    const result = cancelOrderByCustomer(customerSessionId, orderId);
    setConfirmCancelId(null);
    if (result.ok) {
      setActionFeedback({
        type: 'success',
        message: `Order ${orderId} was cancelled.`,
      });
    } else {
      setActionFeedback({
        type: 'error',
        message: result.error ?? 'Unable to cancel this order.',
      });
    }
  };

  const selectedOrderWhatsAppUrl = useMemo(() => {
    if (!selectedOrder) return null;
    const msg = generateWhatsAppMessageFromOrder(selectedOrder);
    return buildWhatsAppClickToChatUrl(selectedOrder.vendor.whatsappNumber, msg);
  }, [selectedOrder]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
            Order History
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
            My Orders
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 max-w-xl leading-relaxed">
            Track live order progress from vendor acceptance through delivery, or review completed
            and cancelled orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
          className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <Store className="w-3.5 h-3.5" />
          Browse Vendors
        </button>
      </div>

      {/* Demo Persistence Notice */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 flex items-start gap-3 text-xs text-stone-600">
        <ShieldAlert className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Orders are stored locally in this browser via <code className="font-mono">localStorage</code>{' '}
          and linked to your browser session. Status updates made by a vendor in the Vendor Portal
          appear here immediately.
        </p>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center justify-between gap-3 text-sm ${
            actionFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{actionFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Orders (${counts.all})` },
            { id: 'active', label: `In Progress (${counts.active})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
            { id: 'closed', label: `Cancelled & Rejected (${counts.closed})` },
          ] as { id: CustomerOrderFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`h-10 px-4 rounded-xl text-xs font-semibold transition-colors border ${
              filter === tab.id
                ? 'bg-[#14532D] text-white border-[#14532D]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List / Empty State */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 py-14 px-6 text-center space-y-3">
          <ClipboardList className="w-9 h-9 text-stone-400 mx-auto" />
          <h2 className="font-display text-xl font-semibold text-stone-900">
            {customerOrders.length === 0 ? 'You have not placed any orders yet' : 'No orders in this view'}
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            {customerOrders.length === 0
              ? 'Explore local restaurants, bakeries, and supermarkets, add items to your cart, and place your first order.'
              : 'Switch tabs above to view your active, completed, or cancelled orders.'}
          </p>
          {customerOrders.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
              className="mt-2 h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5"
            >
              Start Shopping
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const statusInfo = ORDER_STATUS_STYLES[order.status];

            return (
              <article
                key={order.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4 hover:border-stone-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-stone-100 pb-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                        {order.id}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <h2 className="font-display text-xl font-semibold text-stone-900">
                      {order.vendor.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Package className="w-3.5 h-3.5" />
                        {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {order.deliveryAddress}
                      </span>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <p className="text-lg font-semibold text-stone-900 tabular-nums">
                      {formatNaira(order.total)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="h-9 px-3.5 rounded-lg border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5"
                    >
                      Open Order Details
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Brief item preview + status description */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <p className="text-stone-600 line-clamp-1">
                    {order.items.map((item) => `${item.quantity}x ${item.name}`).join(', ')}
                    {order.assignedRiderName ? ` · Rider: ${order.assignedRiderName}` : ''}
                  </p>
                  <p className="text-stone-500 shrink-0">{statusInfo.description}</p>
                </div>

                <OrderLifecycleTracker
                  status={order.status}
                  hasAssignedRider={Boolean(order.assignedRiderId)}
                />
              </article>
            );
          })}
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
            onClick={() => {
              setSelectedOrderId(null);
              setConfirmCancelId(null);
            }}
          />
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-order-detail-title"
            tabIndex={-1}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-stone-200 shadow-2xl p-6 space-y-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                    {selectedOrder.id}
                  </span>
                  <OrderStatusBadge status={selectedOrder.status} />
                </div>
                <h2
                  id="customer-order-detail-title"
                  className="font-display text-2xl font-semibold text-stone-900"
                >
                  {selectedOrder.vendor.name}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Placed {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrderId(null);
                  setConfirmCancelId(null);
                }}
                aria-label="Close order details"
                className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <OrderLifecycleTracker
              status={selectedOrder.status}
              hasAssignedRider={Boolean(selectedOrder.assignedRiderId)}
            />

            {selectedOrder.assignedRiderId && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#14532D]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Bike className="w-4 h-4" />
                    Assigned Courier: {selectedOrder.assignedRiderName || 'Verified Rider'}
                  </span>
                  <span>Live status updates appear here automatically.</span>
                </div>
                <SimulatedDeliveryMap order={selectedOrder} />
              </div>
            )}

            {/* Vendor & Delivery Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                <p className="font-semibold text-stone-500 uppercase tracking-wider">Vendor</p>
                <p className="text-sm font-semibold text-stone-900">{selectedOrder.vendor.name}</p>
                <p className="text-stone-600">
                  {selectedOrder.vendor.businessAddress
                    ? `${selectedOrder.vendor.businessAddress}, ${selectedOrder.vendor.area}`
                    : selectedOrder.vendor.area}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(null);
                    onNavigate({ page: 'vendor', slug: selectedOrder.vendor.slug });
                  }}
                  className="pt-1 font-semibold text-[#14532D] hover:underline inline-flex items-center gap-1"
                >
                  Visit Storefront
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1">
                <p className="font-semibold text-stone-500 uppercase tracking-wider">
                  Delivery Details
                </p>
                <p className="text-sm font-semibold text-stone-900">
                  {selectedOrder.customer.fullName}
                </p>
                <p className="text-stone-600">{selectedOrder.customer.phone}</p>
                <p className="text-stone-700">{selectedOrder.deliveryAddress}</p>
                {selectedOrder.customer.deliveryInstructions && (
                  <p className="text-stone-500 pt-1">
                    Note: {selectedOrder.customer.deliveryInstructions}
                  </p>
                )}
              </div>
            </div>

            {/* Ordered Items Snapshot */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-900">
                Ordered Items (prices locked at checkout)
              </h3>
              <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-4">
                {selectedOrder.items.map((item) => (
                  <li key={item.productId} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg overflow-hidden border border-stone-200 shrink-0">
                        <ProductVisual
                          image={item.image}
                          illustrationType={item.illustrationType}
                          alt={item.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate">
                          <span className="font-semibold tabular-nums">{item.quantity}x</span>{' '}
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500 tabular-nums">
                          {formatNaira(item.unitPrice)} each · {item.unitLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-stone-900 tabular-nums shrink-0">
                      {formatNaira(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5 text-sm">
                <div className="flex justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-stone-900">
                    {formatNaira(selectedOrder.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Delivery fee</span>
                  <span className="tabular-nums font-medium text-stone-900">
                    {selectedOrder.deliveryFee === 0
                      ? 'Free'
                      : formatNaira(selectedOrder.deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-200 flex justify-between font-semibold text-stone-900">
                  <span>Total</span>
                  <span className="tabular-nums text-base">{formatNaira(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {/* Status History Timeline */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-stone-900">Status History</h3>
              <ol className="space-y-2 border-l-2 border-stone-200 ml-2 pl-4 text-xs">
                {selectedOrder.statusHistory.map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`} className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-stone-900">{entry.status}</span>
                      <span className="text-stone-400">·</span>
                      <span className="text-stone-500">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {entry.note && <p className="text-stone-600">{entry.note}</p>}
                  </li>
                ))}
              </ol>
            </div>

            {/* Modal Footer Actions */}
            <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                {selectedOrder.status === 'Pending' && (
                  <>
                    {confirmCancelId !== selectedOrder.id ? (
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(selectedOrder.id)}
                        className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Pending Order
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
                        <span className="text-xs font-medium text-red-900">Confirm cancel?</span>
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(selectedOrder.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-700 text-white text-xs font-semibold"
                        >
                          Yes, Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(null)}
                          className="px-2 py-1 text-xs text-stone-700 hover:underline"
                        >
                          Keep
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedOrderWhatsAppUrl && (
                  <a
                    href={selectedOrderWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-10 px-4 rounded-xl border border-[#14532D] text-[#14532D] text-xs font-semibold hover:bg-emerald-50 inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Message Vendor on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(null);
                    setConfirmCancelId(null);
                  }}
                  className="h-10 px-4 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
