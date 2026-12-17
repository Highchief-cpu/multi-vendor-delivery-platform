import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { PRODUCTS as SEED_PRODUCTS } from '@/src/data/products';
import {
  CartItem,
  CartState,
  Product,
  UnavailableCartItem,
  Vendor,
} from '@/src/types/marketplace';

const CART_STORAGE_KEY = 'markethub_cart_v1';

interface StoredCartEntry {
  productId: string;
  quantity: number;
  lastSeenPrice?: number;
  fallbackName?: string;
}

interface StoredCartPayload {
  vendorId: string | null;
  items: StoredCartEntry[];
}

interface PendingVendorConflict {
  product: Product;
  vendor: Vendor;
  quantity: number;
}

export interface CartFeedback {
  id: number;
  message: string;
  actionLabel?: string;
}

interface CartContextValue {
  cart: CartState;
  activeVendor: Vendor | null;
  unavailableItems: UnavailableCartItem[];
  hasUnavailableItems: boolean;
  hasPriceChanges: boolean;
  isVendorMissing: boolean;
  isVendorClosed: boolean;
  isVendorSuspended: boolean;
  canProceedToCheckout: boolean;
  subtotal: number;
  deliveryFee: number;
  total: number;
  totalItemsCount: number;
  isDrawerOpen: boolean;
  pendingConflict: PendingVendorConflict | null;
  feedback: CartFeedback | null;
  announcement: string;
  dismissFeedback: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, vendor: Vendor, quantity?: number) => boolean;
  resolveConflictWithNewVendor: () => void;
  dismissConflict: () => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  removeUnavailableItems: () => void;
  acknowledgePriceChanges: () => void;
  clearCart: () => void;
}

const EMPTY_STORED_CART: StoredCartPayload = {
  vendorId: null,
  items: [],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampQuantity(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const floored = Math.floor(raw);
  if (floored <= 0) return null;
  return Math.min(99, floored);
}

function readInitialStoredCart(): StoredCartPayload {
  if (typeof window === 'undefined') return EMPTY_STORED_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_STORED_CART;
    const parsed: unknown = JSON.parse(raw);

    if (!isPlainObject(parsed) || !Array.isArray(parsed.items)) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return EMPTY_STORED_CART;
    }

    const vendorId =
      typeof parsed.vendorId === 'string' && parsed.vendorId.trim().length > 0
        ? parsed.vendorId.trim()
        : null;

    const dedupedMap = new Map<string, StoredCartEntry>();

    for (const rawItem of parsed.items) {
      if (!isPlainObject(rawItem)) continue;
      const productId =
        typeof rawItem.productId === 'string' ? rawItem.productId.trim() : '';
      if (!productId) continue;

      const qty = clampQuantity(rawItem.quantity);
      if (qty === null) continue;

      // Support migrating legacy stored items that had `price` or `name`
      const rawLastPrice =
        typeof rawItem.lastSeenPrice === 'number' && Number.isFinite(rawItem.lastSeenPrice)
          ? rawItem.lastSeenPrice
          : typeof rawItem.price === 'number' && Number.isFinite(rawItem.price)
            ? rawItem.price
            : undefined;

      const rawFallbackName =
        typeof rawItem.fallbackName === 'string' && rawItem.fallbackName.trim()
          ? rawItem.fallbackName.trim()
          : typeof rawItem.name === 'string' && rawItem.name.trim()
            ? rawItem.name.trim()
            : undefined;

      const existing = dedupedMap.get(productId);
      if (existing) {
        existing.quantity = Math.min(99, existing.quantity + qty);
      } else {
        dedupedMap.set(productId, {
          productId,
          quantity: qty,
          lastSeenPrice: rawLastPrice,
          fallbackName: rawFallbackName,
        });
      }
    }

    const normalizedItems = Array.from(dedupedMap.values());
    if (normalizedItems.length === 0) {
      return EMPTY_STORED_CART;
    }

    // If vendorId was missing in malformed storage, infer from first matching product safely
    let resolvedVendorId = vendorId;
    if (!resolvedVendorId) {
      for (const entry of normalizedItems) {
        const matched = SEED_PRODUCTS.find((p) => p.id === entry.productId);
        if (matched) {
          resolvedVendorId = matched.vendorId;
          break;
        }
      }
    }

    if (!resolvedVendorId) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return EMPTY_STORED_CART;
    }

    return {
      vendorId: resolvedVendorId,
      items: normalizedItems,
    };
  } catch {
    try {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    return EMPTY_STORED_CART;
  }
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [storedCart, setStoredCart] = useState<StoredCartPayload>(readInitialStoredCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [pendingConflict, setPendingConflict] = useState<PendingVendorConflict | null>(null);
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const feedbackTimerRef = useRef<number | null>(null);

  const pushFeedback = useCallback((message: string, actionLabel?: string) => {
    setAnnouncement(message);
    setFeedback({ id: Date.now(), message, actionLabel });
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 3800);
  }, []);

  const dismissFeedback = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setFeedback(null);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedCart));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [storedCart]);

  const { vendors, products } = useMarketplace();
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const vendorMap = useMemo(() => new Map(vendors.map((v) => [v.id, v])), [vendors]);

  const activeVendor = useMemo(() => {
    if (!storedCart.vendorId) return null;
    return vendorMap.get(storedCart.vendorId) ?? null;
  }, [storedCart.vendorId, vendorMap]);

  // Hydrate live product data on every render/load so stale prices, deleted items, and unavailable items are always handled accurately
  const { validItems, unavailableItems } = useMemo(() => {
    const valid: CartItem[] = [];
    const unavailable: UnavailableCartItem[] = [];

    for (const entry of storedCart.items) {
      const liveProduct = productMap.get(entry.productId);

      if (!activeVendor) {
        unavailable.push({
          productId: entry.productId,
          name: liveProduct?.name ?? entry.fallbackName ?? 'Removed product',
          quantity: entry.quantity,
          reason: 'This store is no longer available.',
        });
        continue;
      }

      if (!liveProduct) {
        unavailable.push({
          productId: entry.productId,
          name: entry.fallbackName ?? 'Removed product',
          quantity: entry.quantity,
          reason: 'Product is no longer in the store catalog.',
        });
        continue;
      }

      if (liveProduct.vendorId !== activeVendor.id) {
        unavailable.push({
          productId: entry.productId,
          name: liveProduct.name,
          quantity: entry.quantity,
          reason: `Belongs to a different vendor than ${activeVendor.name}.`,
        });
        continue;
      }

      if (!liveProduct.available) {
        unavailable.push({
          productId: entry.productId,
          name: liveProduct.name,
          quantity: entry.quantity,
          reason: 'Currently out of stock.',
        });
        continue;
      }

      const livePrice = Number.isFinite(liveProduct.price) ? Math.max(0, liveProduct.price) : 0;
      const priceChanged =
        entry.lastSeenPrice !== undefined &&
        Number.isFinite(entry.lastSeenPrice) &&
        entry.lastSeenPrice !== livePrice;

      valid.push({
        productId: liveProduct.id,
        vendorId: activeVendor.id,
        vendorName: activeVendor.name,
        name: liveProduct.name,
        price: livePrice,
        quantity: entry.quantity,
        unitLabel: liveProduct.unitLabel,
        image: liveProduct.image,
        illustrationType: liveProduct.illustrationType,
        priceChanged,
        previousPrice: priceChanged ? entry.lastSeenPrice : undefined,
      });
    }

    return { validItems: valid, unavailableItems: unavailable };
  }, [storedCart.items, activeVendor, productMap]);

  const cart = useMemo<CartState>(
    () => ({
      vendorId: activeVendor?.id ?? storedCart.vendorId,
      vendorName: activeVendor?.name ?? null,
      items: validItems,
    }),
    [activeVendor, storedCart.vendorId, validItems]
  );

  const subtotal = useMemo(
    () =>
      validItems.reduce((sum, item) => {
        const line = item.price * item.quantity;
        return Number.isFinite(line) ? sum + line : sum;
      }, 0),
    [validItems]
  );

  const deliveryFee = useMemo(() => {
    if (validItems.length === 0 || !activeVendor) return 0;
    return Number.isFinite(activeVendor.deliveryFee) ? Math.max(0, activeVendor.deliveryFee) : 0;
  }, [validItems.length, activeVendor]);

  const total = subtotal + deliveryFee;

  const totalItemsCount = useMemo(
    () => validItems.reduce((sum, item) => sum + item.quantity, 0),
    [validItems]
  );

  const hasUnavailableItems = unavailableItems.length > 0;
  const hasPriceChanges = useMemo(() => validItems.some((item) => item.priceChanged), [validItems]);
  const isVendorMissing = Boolean(storedCart.vendorId && !activeVendor);
  const isVendorSuspended = Boolean(activeVendor?.isSuspended);
  const isVendorClosed = Boolean(activeVendor && (!activeVendor.isOpen || activeVendor.isSuspended));

  const canProceedToCheckout = Boolean(
    activeVendor &&
      activeVendor.isOpen &&
      !activeVendor.isSuspended &&
      validItems.length > 0 &&
      !hasUnavailableItems &&
      subtotal >= activeVendor.minimumOrder
  );

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const commitItem = useCallback(
    (product: Product, vendor: Vendor, quantity: number, replace = false) => {
      const safeQty = Math.max(1, Math.min(99, Math.floor(quantity)));
      setStoredCart((prev) => {
        const baseItems = replace || prev.vendorId !== vendor.id ? [] : prev.items;
        const existingIndex = baseItems.findIndex((i) => i.productId === product.id);
        let nextItems: StoredCartEntry[];

        if (existingIndex >= 0) {
          nextItems = baseItems.map((item, idx) =>
            idx === existingIndex
              ? {
                  ...item,
                  quantity: Math.min(99, item.quantity + safeQty),
                  lastSeenPrice: product.price,
                  fallbackName: product.name,
                }
              : item
          );
        } else {
          nextItems = [
            ...baseItems,
            {
              productId: product.id,
              quantity: safeQty,
              lastSeenPrice: product.price,
              fallbackName: product.name,
            },
          ];
        }

        return {
          vendorId: vendor.id,
          items: nextItems,
        };
      });
      pushFeedback(`Added ${safeQty}x ${product.name} to cart`, 'View cart');
    },
    [pushFeedback]
  );

  const addItem = useCallback(
    (product: Product, vendor: Vendor, quantity = 1): boolean => {
      if (!vendor.isOpen || vendor.isSuspended || !product.available) {
        return false;
      }

      if (storedCart.vendorId && storedCart.vendorId !== vendor.id && storedCart.items.length > 0) {
        setPendingConflict({ product, vendor, quantity });
        return false;
      }

      commitItem(product, vendor, quantity, false);
      return true;
    },
    [storedCart.vendorId, storedCart.items.length, commitItem]
  );

  const resolveConflictWithNewVendor = useCallback(() => {
    if (!pendingConflict) return;
    commitItem(pendingConflict.product, pendingConflict.vendor, pendingConflict.quantity, true);
    setPendingConflict(null);
    setIsDrawerOpen(true);
  }, [pendingConflict, commitItem]);

  const dismissConflict = useCallback(() => {
    setPendingConflict(null);
  }, []);

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      const targetName = productMap.get(productId)?.name ?? 'Item';
      setStoredCart((prev) => {
        if (quantity <= 0) {
          const filtered = prev.items.filter((item) => item.productId !== productId);
          return filtered.length === 0 ? EMPTY_STORED_CART : { ...prev, items: filtered };
        }

        const safeQty = Math.max(1, Math.min(99, Math.floor(quantity)));
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  quantity: safeQty,
                  lastSeenPrice: productMap.get(productId)?.price ?? item.lastSeenPrice,
                }
              : item
          ),
        };
      });
      if (quantity <= 0) {
        pushFeedback(`Removed ${targetName} from cart`);
      } else {
        setAnnouncement(`Updated ${targetName} quantity to ${Math.max(1, Math.min(99, Math.floor(quantity)))}`);
      }
    },
    [productMap, pushFeedback]
  );

  const removeItem = useCallback(
    (productId: string) => {
      const targetName = productMap.get(productId)?.name ?? 'Item';
      setStoredCart((prev) => {
        const filtered = prev.items.filter((item) => item.productId !== productId);
        return filtered.length === 0 ? EMPTY_STORED_CART : { ...prev, items: filtered };
      });
      pushFeedback(`Removed ${targetName} from cart`);
    },
    [productMap, pushFeedback]
  );

  const removeUnavailableItems = useCallback(() => {
    const unavailableIds = new Set(unavailableItems.map((u) => u.productId));
    setStoredCart((prev) => {
      const remaining = prev.items.filter((i) => !unavailableIds.has(i.productId));
      return remaining.length === 0 ? EMPTY_STORED_CART : { ...prev, items: remaining };
    });
    pushFeedback('Removed unavailable items from your cart');
  }, [unavailableItems, pushFeedback]);

  const acknowledgePriceChanges = useCallback(() => {
    setStoredCart((prev) => ({
      ...prev,
      items: prev.items.map((entry) => {
        const live = productMap.get(entry.productId);
        return live ? { ...entry, lastSeenPrice: live.price } : entry;
      }),
    }));
  }, [productMap]);

  const clearCart = useCallback(() => {
    setStoredCart(EMPTY_STORED_CART);
    setAnnouncement('Shopping cart cleared');
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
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
      totalItemsCount,
      isDrawerOpen,
      pendingConflict,
      feedback,
      announcement,
      dismissFeedback,
      openDrawer,
      closeDrawer,
      addItem,
      resolveConflictWithNewVendor,
      dismissConflict,
      updateQuantity,
      removeItem,
      removeUnavailableItems,
      acknowledgePriceChanges,
      clearCart,
    }),
    [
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
      totalItemsCount,
      isDrawerOpen,
      pendingConflict,
      feedback,
      announcement,
      dismissFeedback,
      openDrawer,
      closeDrawer,
      addItem,
      resolveConflictWithNewVendor,
      dismissConflict,
      updateQuantity,
      removeItem,
      removeUnavailableItems,
      acknowledgePriceChanges,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
