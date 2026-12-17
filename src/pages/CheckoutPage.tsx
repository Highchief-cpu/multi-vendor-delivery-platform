import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { usePreferences } from '@/src/context/PreferencesContext';
import { AppRoute, CustomerOrderDetails, PromotionCode } from '@/src/types/marketplace';
import { formatNaira, isValidPhoneNumber } from '@/src/utils/formatters';
import { generateWhatsAppMessageFromOrder } from '@/src/utils/orders';
import {
  buildWhatsAppClickToChatUrl,
  formatDisplayWhatsAppNumber,
  isValidWhatsAppNumber,
} from '@/src/utils/whatsapp';

interface CheckoutPageProps {
  onNavigate: (route: AppRoute) => void;
}

interface FormErrors {
  fullName?: string;
  phone?: string;
  deliveryAddress?: string;
}

export function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const {
    cart,
    activeVendor,
    unavailableItems,
    hasUnavailableItems,
    hasPriceChanges,
    isVendorMissing,
    isVendorClosed,
    isVendorSuspended,
    subtotal,
    deliveryFee,
    updateQuantity,
    removeItem,
    removeUnavailableItems,
    acknowledgePriceChanges,
    clearCart,
  } = useCart();
  const { currentUser } = useAuth();
  const { orders, placeOrder, validatePromoCode } = useMarketplace();
  const { selectedLocation, customStreetAddress, savedCustomerDetails, saveCustomerDetails } =
    usePreferences();

  const defaultAccountAddress = useMemo(() => {
    const list = currentUser?.savedAddresses ?? [];
    if (list.length === 0) return '';
    const chosen = list.find((a) => a.isDefault) ?? list[0];
    return `${chosen.streetAddress}, ${chosen.area}`;
  }, [currentUser?.savedAddresses]);

  const savedLocationAddress = customStreetAddress
    ? `${customStreetAddress}, ${selectedLocation.label}`
    : selectedLocation.label;

  const defaultAddress =
    defaultAccountAddress ||
    savedCustomerDetails.deliveryAddress ||
    (customStreetAddress ? `${customStreetAddress}, ${selectedLocation.label}` : '');

  const [fullName, setFullName] = useState(
    savedCustomerDetails.fullName || currentUser?.fullName || ''
  );
  const [phone, setPhone] = useState(savedCustomerDetails.phone || currentUser?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(defaultAddress);
  const [deliveryInstructions, setDeliveryInstructions] = useState(
    savedCustomerDetails.deliveryInstructions ?? ''
  );
  const [errors, setErrors] = useState<FormErrors>({});

  // Independent persisted order ID once checkout is submitted
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Promo code state
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromotionCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  const livePromoResult = useMemo(() => {
    if (!appliedPromo) return null;
    return validatePromoCode(appliedPromo.code, subtotal);
  }, [appliedPromo, subtotal, validatePromoCode]);

  const discountAmount = livePromoResult?.valid ? livePromoResult.discountAmount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount + deliveryFee);

  const placedOrder = useMemo(
    () => (placedOrderId ? orders.find((o) => o.id === placedOrderId) ?? null : null),
    [orders, placedOrderId]
  );

  const placedWhatsAppData = useMemo(() => {
    if (!placedOrder) return null;
    const message = generateWhatsAppMessageFromOrder(placedOrder);
    const whatsappUrl = buildWhatsAppClickToChatUrl(placedOrder.vendor.whatsappNumber, message);
    return {
      message,
      whatsappUrl,
      displayNumber: formatDisplayWhatsAppNumber(placedOrder.vendor.whatsappNumber),
    };
  }, [placedOrder]);

  const minimumNotMet = useMemo(() => {
    if (!activeVendor || cart.items.length === 0) return false;
    return subtotal < activeVendor.minimumOrder;
  }, [activeVendor, cart.items.length, subtotal]);

  const vendorWhatsAppValid = useMemo(() => {
    if (!activeVendor) return false;
    return isValidWhatsAppNumber(activeVendor.whatsappNumber);
  }, [activeVendor]);

  const checkoutBlocked =
    !activeVendor ||
    isVendorMissing ||
    isVendorClosed ||
    hasUnavailableItems ||
    minimumNotMet ||
    cart.items.length === 0 ||
    !vendorWhatsAppValid;

  const handleCopyMessage = async () => {
    if (!placedWhatsAppData) return;
    try {
      await navigator.clipboard.writeText(placedWhatsAppData.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  // Render Saved Order Confirmation Screen independently of cart state once placed
  if (placedOrder && placedWhatsAppData) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Confirmation & Optional WhatsApp Dispatch */}
          <div className="lg:col-span-7 bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-stone-200">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Order Saved · {placedOrder.id}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                  Your order has been placed
                </h1>
                <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
                  We&apos;ve recorded your order with{' '}
                  <strong className="text-stone-900">{placedOrder.vendor.name}</strong> and cleared
                  your cart. Track live status updates anytime in My Orders.
                </p>
              </div>
              <OrderStatusBadge status={placedOrder.status} />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Order Progress
              </p>
              <OrderLifecycleTracker status={placedOrder.status} />
            </div>

            {/* Optional WhatsApp Communication */}
            <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 sm:p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-stone-900">
                    Optional: Message Vendor on WhatsApp
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                    Your order is already saved in MarketHub. You can also send a pre-filled
                    WhatsApp message directly to {placedOrder.vendor.name} (
                    {placedWhatsAppData.displayNumber}) for faster coordination.
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-stone-700">
                    WhatsApp Message Preview
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline py-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy text'}</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-800 whitespace-pre-wrap font-sans leading-relaxed overflow-x-auto">
                  {placedWhatsAppData.message}
                </pre>
              </div>

              {placedWhatsAppData.whatsappUrl ? (
                <a
                  href={placedWhatsAppData.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open WhatsApp Chat (Optional)</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Order saved, but WhatsApp link is unavailable due to vendor phone formatting.
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'my-orders' })}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 transition-colors inline-flex items-center justify-center gap-2"
              >
                <ClipboardList className="w-4 h-4" />
                View in My Orders
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          </div>

          {/* Right: Saved Order Receipt Snapshot */}
          <aside className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 space-y-4">
            <div className="pb-4 border-b border-stone-100">
              <p className="text-xs text-stone-500 uppercase tracking-wider font-semibold">
                Saved Order Receipt
              </p>
              <h2 className="mt-0.5 text-lg font-semibold text-stone-900">
                {placedOrder.vendor.name}
              </h2>
              <p className="text-xs text-stone-600 mt-1 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0 mt-0.5" />
                <span>{placedOrder.deliveryAddress}</span>
              </p>
            </div>

            <ul className="divide-y divide-stone-100">
              {placedOrder.items.map((item) => (
                <li key={item.productId} className="py-3 flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900">
                      <span className="tabular-nums font-semibold">{item.quantity}x</span>{' '}
                      {item.name}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                      {formatNaira(item.unitPrice)} each · {item.unitLabel}
                    </p>
                  </div>
                  <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                    {formatNaira(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-4 border-t border-stone-200 space-y-2 text-sm">
              <div className="flex items-center justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-stone-900">
                  {formatNaira(placedOrder.subtotal)}
                </span>
              </div>
              {placedOrder.discountAmount && placedOrder.discountAmount > 0 && (
                <div className="flex items-center justify-between text-[#14532D]">
                  <span>Promo ({placedOrder.promoCode})</span>
                  <span className="tabular-nums font-semibold">
                    -{formatNaira(placedOrder.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-stone-600">
                <span>Delivery fee</span>
                <span className="tabular-nums font-medium text-stone-900">
                  {placedOrder.deliveryFee === 0 ? 'Free' : formatNaira(placedOrder.deliveryFee)}
                </span>
              </div>
              <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-base font-semibold text-stone-900">
                <span>Total</span>
                <span className="tabular-nums text-lg">{formatNaira(placedOrder.total)}</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if ((cart.items.length === 0 && unavailableItems.length === 0) || isVendorMissing || !activeVendor) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="w-14 h-14 rounded-xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          {isVendorMissing ? 'Store no longer available' : 'Your cart is currently empty'}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          {isVendorMissing
            ? 'The store associated with your saved cart is no longer available. Clear your cart to browse active vendors.'
            : 'Add products from a vendor before proceeding to checkout.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isVendorMissing && (
            <button
              type="button"
              onClick={clearCart}
              className="h-11 px-5 rounded-lg border border-stone-300 text-stone-800 text-sm font-medium hover:bg-stone-100"
            >
              Clear Cart
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
            className="h-11 px-5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224]"
          >
            Browse Vendors
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'my-orders' })}
            className="h-11 px-5 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm font-medium hover:bg-stone-50"
          >
            View My Orders
          </button>
        </div>
      </div>
    );
  }

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidPhoneNumber(phone)) {
      nextErrors.phone =
        'Enter a valid Nigerian or international phone number (e.g. 0803 123 4567 or +234 803 123 4567).';
    }
    if (deliveryAddress.trim().length < 6) {
      nextErrors.deliveryAddress = 'Please enter a complete street address and landmark for delivery.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkoutBlocked || !activeVendor) return;
    if (!validate()) return;

    const details: CustomerOrderDetails = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      deliveryInstructions: deliveryInstructions.trim(),
    };
    saveCustomerDetails(details);

    // Create and persist independent Order record BEFORE clearing cart or offering WhatsApp
    const createdOrder = placeOrder({
      vendor: activeVendor,
      customer: details,
      items: cart.items,
      subtotal,
      deliveryFee,
      total: finalTotal,
      promoCode: livePromoResult?.valid ? appliedPromo?.code : undefined,
    });

    setPlacedOrderId(createdOrder.id);
    clearCart();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyPromo = () => {
    setPromoError(null);
    const res = validatePromoCode(promoInput, subtotal);
    if (!res.valid || !res.promo) {
      setAppliedPromo(null);
      setPromoError(res.error ?? 'Invalid promo code.');
      return;
    }
    setAppliedPromo(res.promo);
    setPromoInput(res.promo.code);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'vendor', slug: activeVendor.slug })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {activeVendor.name}</span>
      </button>

      {/* Global Order Blockers */}
      {(isVendorClosed || hasUnavailableItems || !vendorWhatsAppValid || hasPriceChanges) && (
        <div className="mb-6 space-y-3">
          {isVendorClosed && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block">
                  {isVendorSuspended
                    ? `${activeVendor.name} is temporarily suspended`
                    : `${activeVendor.name} is currently closed`}
                </strong>
                <span>
                  {isVendorSuspended
                    ? 'Platform administration has suspended ordering for this store right now. Clear your cart to browse active stores.'
                    : `This vendor is not accepting orders right now (${activeVendor.openingHours}). You can return when they reopen or clear your cart to choose an open store.`}
                </span>
              </div>
            </div>
          )}

          {hasUnavailableItems && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5 text-sm text-amber-950">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold block">
                      Unavailable products in your cart
                    </strong>
                    <span className="text-xs sm:text-sm">
                      Please remove unavailable items before placing your order.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeUnavailableItems}
                  className="text-xs font-semibold underline hover:text-stone-900 shrink-0"
                >
                  Remove all
                </button>
              </div>
              <ul className="space-y-1.5">
                {unavailableItems.map((u) => (
                  <li
                    key={u.productId}
                    className="flex items-center justify-between gap-2 bg-white/85 border border-amber-200 rounded-lg px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{u.quantity}x {u.name}</strong> — {u.reason}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(u.productId)}
                      className="text-red-700 font-medium hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hasPriceChanges && (
            <div className="p-3.5 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-between gap-3 text-xs sm:text-sm text-stone-800">
              <span>
                One or more item prices were updated to match the latest store menu.
              </span>
              <button
                type="button"
                onClick={acknowledgePriceChanges}
                className="font-semibold text-[#14532D] hover:underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {!vendorWhatsAppValid && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-900">
              <AlertTriangle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              <span>
                This vendor&apos;s WhatsApp contact number appears invalid and cannot receive orders right now.
              </span>
            </div>
          )}
        </div>
      )}

      {/* Mobile Order Summary Overview */}
      <div className="lg:hidden mb-6 bg-white border border-stone-200/90 rounded-xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-stone-600">Ordering from {activeVendor.name}</p>
          <p className="text-sm font-semibold text-stone-900 tabular-nums mt-0.5">
            {cart.items.reduce((sum, item) => sum + item.quantity, 0)}{' '}
            {cart.items.reduce((sum, item) => sum + item.quantity, 0) === 1 ? 'item' : 'items'} · Total{' '}
            {formatNaira(finalTotal)}
          </p>
        </div>
        <span className="text-xs font-medium text-stone-600 shrink-0 tabular-nums">
          Delivery {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Checkout Details Form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Checkout Details
            </h1>
            <p className="mt-1.5 text-sm text-stone-600">
              Complete your delivery details below to place your order with{' '}
              <strong className="text-stone-900">{activeVendor.name}</strong>. You can also send it
              via WhatsApp right after placing.
            </p>

            <form onSubmit={handlePlaceOrder} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="checkout-name" className="block text-sm font-medium text-stone-800 mb-1.5">
                  Full Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? 'checkout-name-error' : undefined}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }}
                  placeholder="e.g. Chinedu Okafor"
                  className={`w-full h-11 px-3.5 text-sm bg-white border rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none ${
                    errors.fullName
                      ? 'border-red-600 focus:border-red-700'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
                {errors.fullName && (
                  <p id="checkout-name-error" role="alert" className="mt-1.5 text-xs text-red-700 font-medium">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-sm font-medium text-stone-800 mb-1.5">
                  Phone Number (WhatsApp reachable) <span className="text-red-700">*</span>
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'checkout-phone-error' : undefined}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="e.g. 0803 123 4567"
                  className={`w-full h-11 px-3.5 text-sm bg-white border rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none ${
                    errors.phone
                      ? 'border-red-600 focus:border-red-700'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
                {errors.phone && (
                  <p id="checkout-phone-error" role="alert" className="mt-1.5 text-xs text-red-700 font-medium">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="checkout-address" className="block text-sm font-medium text-stone-800">
                    Delivery Address <span className="text-red-700">*</span>
                  </label>
                  {deliveryAddress.trim() !== savedLocationAddress && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeliveryAddress(savedLocationAddress);
                        if (errors.deliveryAddress) {
                          setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                        }
                      }}
                      className="text-xs font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
                    >
                      Use saved ({selectedLocation.area})
                    </button>
                  )}
                </div>
                <textarea
                  id="checkout-address"
                  rows={3}
                  autoComplete="street-address"
                  value={deliveryAddress}
                  aria-invalid={Boolean(errors.deliveryAddress)}
                  aria-describedby={errors.deliveryAddress ? 'checkout-address-error' : undefined}
                  onChange={(e) => {
                    setDeliveryAddress(e.target.value);
                    if (errors.deliveryAddress)
                      setErrors((prev) => ({ ...prev, deliveryAddress: undefined }));
                  }}
                  placeholder={`House number, street name, landmark (${selectedLocation.label})`}
                  className={`w-full p-3.5 text-sm bg-white border rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none ${
                    errors.deliveryAddress
                      ? 'border-red-600 focus:border-red-700'
                      : 'border-stone-300 focus:border-[#14532D]'
                  }`}
                />
                {errors.deliveryAddress && (
                  <p id="checkout-address-error" role="alert" className="mt-1.5 text-xs text-red-700 font-medium">
                    {errors.deliveryAddress}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-notes" className="block text-sm font-medium text-stone-800 mb-1.5">
                  Delivery Instructions (optional)
                </label>
                <input
                  id="checkout-notes"
                  type="text"
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="e.g. Call at the gate, no onions, ring bell twice"
                  className="w-full h-11 px-3.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D]"
                />
              </div>

              {minimumNotMet && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                  Minimum order for {activeVendor.name} is{' '}
                  <strong className="tabular-nums">{formatNaira(activeVendor.minimumOrder)}</strong>.
                  Please add {formatNaira(activeVendor.minimumOrder - subtotal)} more before placing your order.
                </div>
              )}

              <button
                type="submit"
                disabled={checkoutBlocked}
                className="w-full h-12 px-6 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors flex items-center justify-center gap-2 disabled:bg-stone-200 disabled:text-stone-600 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isVendorSuspended
                    ? 'Store Temporarily Suspended'
                    : isVendorClosed
                      ? 'Store Currently Closed'
                      : hasUnavailableItems
                        ? 'Remove Unavailable Items First'
                        : `Place Order · ${formatNaira(finalTotal)}`}
                </span>
              </button>
            </form>
          </div>
        </div>

        {/* Right: Interactive Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-stone-200/90 rounded-2xl p-6 lg:sticky lg:top-24">
          <div className="pb-4 border-b border-stone-100">
            <p className="text-xs text-stone-600">Order Summary</p>
            <h2 className="mt-0.5 text-lg font-semibold text-stone-900">{activeVendor.name}</h2>
            <p className="text-xs text-stone-600 mt-0.5">
              Est. delivery {activeVendor.deliveryTimeEstimate} · {activeVendor.area}
            </p>
          </div>

          <ul className="divide-y divide-stone-100 my-4 max-h-96 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <li key={item.productId} className="py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-900">
                      <span className="tabular-nums font-semibold">{item.quantity}x</span> {item.name}
                    </p>
                    <p className="text-xs text-stone-600 mt-0.5 tabular-nums">
                      {formatNaira(item.price)} each · {item.unitLabel}
                    </p>
                  </div>
                  <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                    {formatNaira(item.price * item.quantity)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center border border-stone-200 rounded-md bg-stone-50">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="w-9 h-9 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-l-md"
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
                      className="w-9 h-9 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-r-md"
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId)}
                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-red-700 py-1 px-1.5"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Promo Code Input */}
          <div className="pt-3 border-t border-stone-100 space-y-2">
            <label htmlFor="checkout-promo-code" className="block text-xs font-semibold text-stone-700">
              Promo / Discount Code
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="checkout-promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError(null);
                  }}
                  placeholder="e.g. SAVE15"
                  className="w-full h-10 pl-8 pr-3 text-xs font-medium uppercase bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:normal-case placeholder:text-stone-400 focus:outline-none focus:border-[#14532D]"
                />
              </div>
              {appliedPromo ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoInput('');
                    setPromoError(null);
                  }}
                  aria-label="Remove promo code"
                  className="h-10 px-3 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 inline-flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="h-10 px-4 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 shrink-0"
                >
                  Apply
                </button>
              )}
            </div>
            {promoError && (
              <p role="alert" className="text-xs text-red-700 font-medium">
                {promoError}
              </p>
            )}
            {appliedPromo && livePromoResult && !livePromoResult.valid && (
              <p role="alert" className="text-xs text-amber-800 font-medium">
                {livePromoResult.error}
              </p>
            )}
            {appliedPromo && livePromoResult?.valid && (
              <p className="text-xs text-[#14532D] font-medium">
                Code <strong>{appliedPromo.code}</strong> applied ({appliedPromo.description}).
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-stone-200 space-y-2 text-sm">
            <div className="flex items-center justify-between text-stone-600">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-stone-900">{formatNaira(subtotal)}</span>
            </div>
            {discountAmount > 0 && appliedPromo && (
              <div className="flex items-center justify-between text-[#14532D]">
                <span>Promo ({appliedPromo.code})</span>
                <span className="tabular-nums font-semibold">-{formatNaira(discountAmount)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-stone-600">
              <span>Delivery fee</span>
              <span className="tabular-nums font-medium text-stone-900">
                {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-base font-semibold text-stone-900">
              <span>Total</span>
              <span className="tabular-nums text-lg">{formatNaira(finalTotal)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
