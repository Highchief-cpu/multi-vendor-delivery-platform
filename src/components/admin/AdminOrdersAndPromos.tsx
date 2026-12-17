import React, { useMemo, useState } from 'react';
import {
  Ban,
  Bike,
  ClipboardList,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import {
  CategoryInfo,
  DiscountType,
  Order,
  OrderStatus,
  PromotionCode,
  RiderApplication,
} from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';
import { ALL_ORDER_STATUSES, TERMINAL_ORDER_STATUSES } from '@/src/utils/orders';

interface AdminOrdersSectionProps {
  orders: Order[];
  availableApprovedRiders: RiderApplication[];
  onAssignRider: (orderId: string, riderAccountId: string) => void;
  onCancelOrder: (orderId: string, reason?: string) => void;
}

export function AdminOrdersSection({
  orders,
  availableApprovedRiders,
  onAssignRider,
  onCancelOrder,
}: AdminOrdersSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [selectedRiderByOrder, setSelectedRiderByOrder] = useState<Record<string, string>>({});
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (q) {
        const hay = `${order.id} ${order.vendor.name} ${order.customer.fullName} ${order.customer.phone} ${order.deliveryAddress} ${order.assignedRiderName ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter]);

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) ?? null : null),
    [orders, selectedOrderId]
  );

  return (
    <div className="space-y-5">
      {/* Search & Status Filters */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, store, customer, rider..."
            aria-label="Search orders"
            className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#14532D]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-stone-600">
            Online Approved Riders:{' '}
            <strong className="text-[#14532D] tabular-nums">
              {availableApprovedRiders.length}
            </strong>
          </span>

          <select
            aria-label="Filter orders by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-medium bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
          >
            <option value="all">All Statuses ({orders.length})</option>
            {ALL_ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status} ({orders.filter((o) => o.status === status).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Vendor &amp; Customer</th>
                <th className="py-3 px-4">Rider</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-stone-500">
                    <ClipboardList className="w-8 h-8 text-stone-400 mx-auto mb-2" />
                    {orders.length === 0
                      ? 'No platform orders placed yet.'
                      : 'No orders match your search or status filter.'}
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isSelected = selectedOrderId === order.id;
                  const canCancel = !TERMINAL_ORDER_STATUSES.has(order.status);
                  const chosenRider =
                    selectedRiderByOrder[order.id] ?? availableApprovedRiders[0]?.accountId ?? '';

                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-[#FAF9F6] ${isSelected ? 'bg-emerald-50/50' : ''}`}
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-stone-900 tabular-nums text-xs">
                          {order.id}
                        </p>
                        <p className="text-[11px] text-stone-500">
                          {new Date(order.createdAt).toLocaleString()}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <p className="font-semibold text-stone-900">{order.vendor.name}</p>
                        <p className="text-stone-600">
                          {order.customer.fullName} · {order.deliveryAddress}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {order.assignedRiderName ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#14532D] font-semibold">
                            <Bike className="w-3 h-3" />
                            {order.assignedRiderName}
                          </span>
                        ) : order.status === 'Ready for Pickup' ? (
                          availableApprovedRiders.length > 0 ? (
                            <div className="flex items-center gap-1.5">
                              <select
                                aria-label={`Select rider for ${order.id}`}
                                value={chosenRider}
                                onChange={(e) =>
                                  setSelectedRiderByOrder((prev) => ({
                                    ...prev,
                                    [order.id]: e.target.value,
                                  }))
                                }
                                className="h-8 px-2 rounded-lg border border-stone-300 text-xs bg-white"
                              >
                                {availableApprovedRiders.map((r) => (
                                  <option key={r.accountId} value={r.accountId}>
                                    {r.fullName}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => onAssignRider(order.id, chosenRider)}
                                className="h-8 px-2.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
                              >
                                Assign
                              </button>
                            </div>
                          ) : (
                            <span className="text-amber-800">No online riders</span>
                          )
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-900">
                        {formatNaira(order.total)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(isSelected ? null : order.id)}
                            className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50"
                          >
                            {isSelected ? 'Close' : 'Details'}
                          </button>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => onCancelOrder(order.id)}
                              className="h-8 px-2.5 rounded-lg border border-red-300 bg-white text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Panel */}
      {selectedOrder && (
        <section
          aria-label="Order detail panel"
          className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                  {selectedOrder.id}
                </span>
                <OrderStatusBadge status={selectedOrder.status} />
              </div>
              <h3 className="font-display text-2xl font-semibold text-stone-900">
                {selectedOrder.vendor.name} → {selectedOrder.customer.fullName}
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Placed {new Date(selectedOrder.createdAt).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              aria-label="Close order details panel"
              className="w-9 h-9 rounded-xl border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <OrderLifecycleTracker
            status={selectedOrder.status}
            hasAssignedRider={Boolean(selectedOrder.assignedRiderId)}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1">
              <p className="font-semibold text-stone-500 uppercase tracking-wider">Vendor</p>
              <p className="font-semibold text-stone-900">{selectedOrder.vendor.name}</p>
              <p className="text-stone-600">
                {selectedOrder.vendor.businessAddress || selectedOrder.vendor.area}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1">
              <p className="font-semibold text-stone-500 uppercase tracking-wider">Customer</p>
              <p className="font-semibold text-stone-900">{selectedOrder.customer.fullName}</p>
              <p className="text-stone-600">{selectedOrder.customer.phone}</p>
              <p className="text-stone-600">{selectedOrder.deliveryAddress}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1">
              <p className="font-semibold text-stone-500 uppercase tracking-wider">
                Assigned Rider
              </p>
              <p className="font-semibold text-stone-900">
                {selectedOrder.assignedRiderName || 'Not yet assigned'}
              </p>
              {selectedOrder.promoCode && (
                <p className="text-[#14532D] font-medium">
                  Promo: {selectedOrder.promoCode} (-
                  {formatNaira(selectedOrder.discountAmount ?? 0)})
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-stone-900">Items &amp; Pricing</h4>
              <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl px-4 text-xs">
                {selectedOrder.items.map((item) => (
                  <li key={item.productId} className="py-2.5 flex justify-between gap-3">
                    <span>
                      <strong>{item.quantity}x</strong> {item.name} ({item.unitLabel})
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatNaira(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatNaira(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discountAmount && selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-[#14532D] font-medium">
                    <span>Promo ({selectedOrder.promoCode})</span>
                    <span className="tabular-nums">
                      -{formatNaira(selectedOrder.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="tabular-nums">{formatNaira(selectedOrder.deliveryFee)}</span>
                </div>
                <div className="pt-1 border-t border-stone-200 flex justify-between font-semibold text-stone-900">
                  <span>Total</span>
                  <span className="tabular-nums">{formatNaira(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-stone-900">Audit Timeline</h4>
              <ol className="space-y-1.5 border-l-2 border-stone-200 ml-2 pl-4 text-xs">
                {selectedOrder.statusHistory.map((entry, idx) => (
                  <li key={`${entry.status}-${idx}`}>
                    <span className="font-semibold text-stone-900">{entry.status}</span>{' '}
                    <span className="text-stone-500">
                      ({entry.actor}) · {new Date(entry.timestamp).toLocaleString()}
                    </span>
                    {entry.note && <p className="text-stone-600">{entry.note}</p>}
                  </li>
                ))}
              </ol>

              {!TERMINAL_ORDER_STATUSES.has(selectedOrder.status) && (
                <div className="pt-3 border-t border-stone-200 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for admin cancellation..."
                    aria-label="Cancellation reason"
                    className="flex-1 h-9 px-3 rounded-xl border border-stone-300 text-xs focus:outline-none focus:border-red-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onCancelOrder(selectedOrder.id, cancelReason);
                      setCancelReason('');
                    }}
                    className="h-9 px-4 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Cancel Order
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

interface AdminPromosAndCategoriesSectionProps {
  promotions: PromotionCode[];
  categories: CategoryInfo[];
  onCreatePromotion: (input: {
    code: string;
    description: string;
    discountType: DiscountType;
    discountValue: number;
    minimumOrderAmount?: number;
    expiresAt: string;
    active: boolean;
  }) => { ok: boolean; error?: string };
  onTogglePromotionActive: (promoId: string) => void;
  onDeletePromotion: (promoId: string) => void;
  onCreateCategory: (input: {
    name: string;
    shortDescription: string;
  }) => { ok: boolean; error?: string };
  onUpdateCategory: (
    categoryId: string,
    updates: Partial<Pick<CategoryInfo, 'name' | 'shortDescription' | 'active'>>
  ) => void;
}

export function AdminPromosAndCategoriesSection({
  promotions,
  categories,
  onCreatePromotion,
  onTogglePromotionActive,
  onDeletePromotion,
  onCreateCategory,
  onUpdateCategory,
}: AdminPromosAndCategoriesSectionProps) {
  // Promo form state
  const [promoCode, setPromoCode] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('15');
  const [minOrder, setMinOrder] = useState('');
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [promoActive, setPromoActive] = useState(true);
  const [promoFormError, setPromoFormError] = useState<string | null>(null);

  // Category form state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoFormError(null);
    const res = onCreatePromotion({
      code: promoCode,
      description: promoDesc,
      discountType,
      discountValue: Number(discountValue),
      minimumOrderAmount: minOrder.trim() ? Number(minOrder) : undefined,
      expiresAt,
      active: promoActive,
    });
    if (!res.ok) {
      setPromoFormError(res.error ?? 'Could not create promo code.');
      return;
    }
    setPromoCode('');
    setPromoDesc('');
    setMinOrder('');
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCatFormError(null);
    const res = onCreateCategory({
      name: catName,
      shortDescription: catDesc,
    });
    if (!res.ok) {
      setCatFormError(res.error ?? 'Could not add category.');
      return;
    }
    setCatName('');
    setCatDesc('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Promo Codes */}
      <section className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Discount &amp; Promo Codes
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Active codes can be applied directly by customers at checkout.
          </p>
        </div>

        <form
          onSubmit={handlePromoSubmit}
          className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="admin-promo-code" className="block text-xs font-medium text-stone-700 mb-1">
                Promo Code *
              </label>
              <input
                id="admin-promo-code"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="SAVE15"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs font-semibold uppercase"
              />
            </div>

            <div>
              <label htmlFor="admin-promo-type" className="block text-xs font-medium text-stone-700 mb-1">
                Discount Type
              </label>
              <select
                id="admin-promo-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs font-medium"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₦)</option>
              </select>
            </div>

            <div>
              <label htmlFor="admin-promo-val" className="block text-xs font-medium text-stone-700 mb-1">
                {discountType === 'percentage' ? 'Percent Off (%)' : 'Discount (₦)'}
              </label>
              <input
                id="admin-promo-val"
                type="number"
                min={1}
                max={discountType === 'percentage' ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="admin-promo-min" className="block text-xs font-medium text-stone-700 mb-1">
                Min. Subtotal (₦, optional)
              </label>
              <input
                id="admin-promo-min"
                type="number"
                min={0}
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                placeholder="0"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs tabular-nums"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="admin-promo-exp" className="block text-xs font-medium text-stone-700 mb-1">
                Expiry Date
              </label>
              <input
                id="admin-promo-exp"
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs"
              />
            </div>
            <div className="sm:col-span-1">
              <label htmlFor="admin-promo-desc" className="block text-xs font-medium text-stone-700 mb-1">
                Description
              </label>
              <input
                id="admin-promo-desc"
                type="text"
                value={promoDesc}
                onChange={(e) => setPromoDesc(e.target.value)}
                placeholder="Weekend 15% off"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs"
              />
            </div>
          </div>

          {promoFormError && (
            <p role="alert" className="text-xs text-red-700 font-medium">
              {promoFormError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-800 cursor-pointer">
              <input
                type="checkbox"
                checked={promoActive}
                onChange={(e) => setPromoActive(e.target.checked)}
                className="w-4 h-4 accent-[#14532D]"
              />
              Activate immediately
            </label>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Promo Code
            </button>
          </div>
        </form>

        {promotions.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-stone-200 rounded-xl bg-[#FAF9F6] text-xs text-stone-500">
            <Tag className="w-7 h-7 text-stone-400 mx-auto mb-2" />
            No promo codes created yet. Create a discount code above to test at checkout.
          </div>
        ) : (
          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Discount</th>
                  <th className="py-2.5 px-3">Expiry</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {promotions.map((promo) => (
                  <tr key={promo.id}>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-stone-900">{promo.code}</p>
                      <p className="text-[11px] text-stone-500">{promo.description}</p>
                    </td>
                    <td className="py-3 px-3 font-semibold text-stone-800 tabular-nums">
                      {promo.discountType === 'percentage'
                        ? `${promo.discountValue}% off`
                        : `${formatNaira(promo.discountValue)} off`}
                      {promo.minimumOrderAmount ? (
                        <span className="block text-[11px] font-normal text-stone-500">
                          Min {formatNaira(promo.minimumOrderAmount)}
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-3 text-stone-600 tabular-nums">
                      {promo.expiresAt || 'No expiry'}
                      <span className="block text-[11px] text-stone-500">
                        Used {promo.usageCount}x
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          promo.active
                            ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                            : 'bg-stone-100 border-stone-200 text-stone-600'
                        }`}
                      >
                        {promo.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePromotionActive(promo.id)}
                          className="h-7 px-2.5 rounded-lg border border-stone-300 bg-white font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          {promo.active ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePromotion(promo.id)}
                          aria-label={`Delete promo ${promo.code}`}
                          className="h-7 w-7 rounded-lg border border-stone-300 text-stone-600 hover:text-red-700 hover:border-red-300 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Right: Marketplace Categories */}
      <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-stone-900">
            Marketplace Categories
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Active categories appear across customer discovery, vendor onboarding, and footer links.
          </p>
        </div>

        <form
          onSubmit={handleCategorySubmit}
          className="rounded-xl bg-[#FAF9F6] border border-stone-200 p-4 space-y-3"
        >
          <div>
            <label htmlFor="admin-cat-name" className="block text-xs font-medium text-stone-700 mb-1">
              New Category Name *
            </label>
            <input
              id="admin-cat-name"
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Pharmacies"
              className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs"
            />
          </div>
          <div>
            <label htmlFor="admin-cat-desc" className="block text-xs font-medium text-stone-700 mb-1">
              Short Description
            </label>
            <input
              id="admin-cat-desc"
              type="text"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Health essentials & neighbourhood pharmacies"
              className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-white text-xs"
            />
          </div>
          {catFormError && (
            <p role="alert" className="text-xs text-red-700 font-medium">
              {catFormError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category
            </button>
          </div>
        </form>

        <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl">
          {categories.map((cat) => {
            const isActive = cat.active !== false;
            const isEditing = editingCatId === cat.id;

            return (
              <div key={cat.id} className="p-3.5 space-y-2 text-xs">
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-stone-300 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={editCatDesc}
                      onChange={(e) => setEditCatDesc(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-stone-300 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        className="h-7 px-2.5 rounded-lg border border-stone-300 text-stone-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateCategory(cat.id, {
                            name: editCatName,
                            shortDescription: editCatDesc,
                          });
                          setEditingCatId(null);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-[#14532D] text-white font-semibold"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-stone-900">{cat.name}</p>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                            isActive
                              ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                              : 'bg-stone-100 border-stone-200 text-stone-600'
                          }`}
                        >
                          {isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>
                      <p className="text-stone-500 mt-0.5">{cat.shortDescription}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setEditCatName(cat.name);
                          setEditCatDesc(cat.shortDescription);
                        }}
                        className="h-7 px-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-medium"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateCategory(cat.id, { active: !isActive })}
                        className="h-7 px-2 rounded-lg border border-stone-300 text-stone-700 hover:bg-stone-50 font-medium"
                      >
                        {isActive ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
