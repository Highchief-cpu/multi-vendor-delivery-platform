import { useRef } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { ProductVisual } from '@/src/components/ProductVisual';
import { useCart } from '@/src/context/CartContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';
import { formatNaira } from '@/src/utils/formatters';

interface CartDrawerProps {
  onCheckout: () => void;
  onBrowseVendors: () => void;
  onNavigateVendor: (slug: string) => void;
}

export function CartDrawer({ onCheckout, onBrowseVendors, onNavigateVendor }: CartDrawerProps) {
  const {
    cart,
    activeVendor,
    unavailableItems,
    hasUnavailableItems,
    hasPriceChanges,
    isVendorMissing,
    isVendorClosed,
    isVendorSuspended,
    canProceedToCheckout,
    subtotal,
    deliveryFee,
    total,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    removeUnavailableItems,
    acknowledgePriceChanges,
    clearCart,
  } = useCart();

  const drawerRef = useRef<HTMLElement>(null);
  useDialogAccessibility(isDrawerOpen, closeDrawer, drawerRef);

  if (!isDrawerOpen) return null;

  const hasAnyRows = cart.items.length > 0 || unavailableItems.length > 0;
  const belowMinimum =
    Boolean(activeVendor && cart.items.length > 0 && subtotal < activeVendor.minimumOrder);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={closeDrawer}
    >
      <aside
        ref={drawerRef}
        tabIndex={-1}
        className="w-full max-w-md bg-[#FAF9F6] h-full shadow-2xl border-l border-stone-200 flex flex-col focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 id="cart-drawer-title" className="text-lg font-semibold text-stone-900">
              Your Cart
            </h2>
            {activeVendor ? (
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  onNavigateVendor(activeVendor.slug);
                }}
                className="text-xs font-medium text-[#14532D] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
              >
                Ordering from {activeVendor.name}
              </button>
            ) : isVendorMissing ? (
              <p className="text-xs text-red-700 font-medium">Store no longer available</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-stone-600 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            aria-label="Close shopping cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!hasAnyRows ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
            <div className="w-14 h-14 rounded-xl bg-stone-100 text-stone-500 flex items-center justify-center mb-4">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="text-base font-semibold text-stone-900">Your cart is empty</h3>
            <p className="mt-1.5 text-sm text-stone-600 max-w-xs leading-relaxed">
              Explore local restaurants, bakeries, and supermarkets to add items to your order.
            </p>
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                onBrowseVendors();
              }}
              className="mt-6 h-11 px-5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              Browse Vendors
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-3">
              {/* Unavailable / Orphaned Vendor Warning */}
              {(isVendorMissing || hasUnavailableItems) && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-950 leading-relaxed">
                      <p className="font-semibold">Some items in your cart are unavailable</p>
                      <p className="mt-0.5">
                        {isVendorMissing
                          ? 'The vendor for these saved items is no longer listed. Please clear your cart to order from another store.'
                          : 'Unavailable items are excluded from your total. Remove them before proceeding to checkout.'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 pt-1">
                    {unavailableItems.map((u) => (
                      <div
                        key={u.productId}
                        className="flex items-center justify-between gap-2 bg-white/80 border border-amber-200/80 rounded-lg px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-stone-900 truncate">
                            {u.quantity}x {u.name}
                          </p>
                          <p className="text-amber-900">{u.reason}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(u.productId)}
                          className="px-2.5 py-1.5 rounded-md text-xs font-medium text-red-700 hover:bg-red-50 shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={isVendorMissing ? clearCart : removeUnavailableItems}
                      className="text-xs font-semibold text-amber-950 underline hover:text-stone-900"
                    >
                      {isVendorMissing ? 'Clear cart' : 'Remove all unavailable items'}
                    </button>
                  </div>
                </div>
              )}

              {/* Vendor Closed / Suspended Notice */}
              {isVendorClosed && activeVendor && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
                  <p>
                    {isVendorSuspended ? (
                      <>
                        <strong>{activeVendor.name}</strong> is temporarily suspended and cannot
                        accept orders right now. Clear your cart to browse active stores.
                      </>
                    ) : (
                      <>
                        <strong>{activeVendor.name}</strong> is currently closed (
                        {activeVendor.openingHours}). Checkout is paused until the store reopens.
                      </>
                    )}
                  </p>
                </div>
              )}

              {/* Live Price Update Notice */}
              {hasPriceChanges && (
                <div className="rounded-xl bg-stone-100 border border-stone-200 p-3.5 flex items-start justify-between gap-2.5 text-xs text-stone-800">
                  <div className="flex items-start gap-2">
                    <Info className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                    <p>
                      Catalog prices were updated since your last visit. Totals reflect the latest store prices.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={acknowledgePriceChanges}
                    className="font-semibold text-[#14532D] hover:underline shrink-0"
                  >
                    Got it
                  </button>
                </div>
              )}

              {/* Active Valid Cart Items */}
              {cart.items.map((item) => (
                <div
                  key={item.productId}
                  className="bg-white border border-stone-200/90 rounded-xl p-3.5 flex gap-3.5"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F2EFE8] shrink-0">
                    <ProductVisual
                      image={item.image}
                      illustrationType={item.illustrationType}
                      alt={item.name}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-stone-900 leading-snug line-clamp-1">
                        {item.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="w-9 h-9 -mr-1.5 -mt-1.5 rounded-lg flex items-center justify-center text-stone-500 hover:text-red-700 hover:bg-red-50 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                        aria-label={`Remove ${item.name} from cart`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-stone-600 mt-0.5">
                      {item.unitLabel} · {formatNaira(item.price)} each
                      {item.priceChanged && item.previousPrice !== undefined && (
                        <span className="ml-1.5 text-stone-500 line-through">
                          {formatNaira(item.previousPrice)}
                        </span>
                      )}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="inline-flex items-center border border-stone-300 rounded-lg bg-stone-50">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="w-10 h-10 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-l-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                          aria-label={`Decrease quantity of ${item.name}`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold text-stone-900 tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="w-10 h-10 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-r-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                          aria-label={`Increase quantity of ${item.name}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-stone-900 tabular-nums">
                        {formatNaira(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={clearCart}
                  className="py-1.5 px-2 text-xs font-medium text-stone-600 hover:text-red-700 transition-colors rounded"
                >
                  Clear cart
                </button>
              </div>
            </div>

            <div className="bg-white border-t border-stone-200 p-5 sm:p-6 space-y-4">
              {belowMinimum && activeVendor && (
                <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Minimum order for {activeVendor.name} is{' '}
                  <span className="font-semibold tabular-nums">
                    {formatNaira(activeVendor.minimumOrder)}
                  </span>{' '}
                  (add {formatNaira(activeVendor.minimumOrder - subtotal)} more).
                </div>
              )}

              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-stone-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-stone-900">{formatNaira(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-stone-600">
                  <span>Delivery fee</span>
                  <span className="tabular-nums font-medium text-stone-900">
                    {cart.items.length === 0
                      ? '—'
                      : deliveryFee === 0
                        ? 'Free'
                        : formatNaira(deliveryFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-base font-semibold text-stone-900">
                  <span>Total</span>
                  <span className="tabular-nums">{formatNaira(total)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={!canProceedToCheckout}
                onClick={() => {
                  closeDrawer();
                  onCheckout();
                }}
                className="w-full h-12 px-5 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors flex items-center justify-center gap-2 disabled:bg-stone-200 disabled:text-stone-600 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                <span>
                  {isVendorSuspended
                    ? 'Store Suspended'
                    : isVendorClosed
                      ? 'Store Currently Closed'
                      : hasUnavailableItems
                        ? 'Remove Unavailable Items First'
                        : 'Proceed to Checkout'}
                </span>
                {canProceedToCheckout && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
