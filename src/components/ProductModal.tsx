import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Store, X } from 'lucide-react';
import { ProductVisual } from '@/src/components/ProductVisual';
import { useCart } from '@/src/context/CartContext';
import { useDialogAccessibility } from '@/src/hooks/useDialogAccessibility';
import { Product, Vendor } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface ProductModalProps {
  product: Product | null;
  vendor: Vendor | null;
  onClose: () => void;
  onNavigateVendor: (slug: string) => void;
}

export function ProductModal({ product, vendor, onClose, onNavigateVendor }: ProductModalProps) {
  const { addItem, openDrawer } = useCart();
  const [quantity, setQuantity] = useState(1);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useDialogAccessibility(Boolean(product && vendor), onClose, dialogRef);

  if (!product || !vendor) return null;

  const canOrder = vendor.isOpen && !vendor.isSuspended && product.available;

  const handleAddToCart = () => {
    const added = addItem(product, vendor, quantity);
    onClose();
    if (added) {
      openDrawer();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-white border border-stone-200 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh] overflow-y-auto focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] md:aspect-auto md:h-full bg-[#F2EFE8]">
          <ProductVisual
            image={product.image}
            illustrationType={product.illustrationType}
            alt={product.name}
            priority
          />
          <button
            type="button"
            onClick={onClose}
            className="md:hidden absolute top-3 right-3 w-11 h-11 rounded-lg bg-white/95 text-stone-800 flex items-center justify-center shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            aria-label="Close product details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs font-medium text-stone-600">
                {product.category} · {product.unitLabel}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="hidden md:flex w-10 h-10 rounded-lg items-center justify-center text-stone-600 hover:bg-stone-100 hover:text-stone-900 -mt-1 -mr-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                aria-label="Close product details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2 id="product-modal-title" className="mt-1.5 text-xl font-semibold text-stone-900 leading-snug">
              {product.name}
            </h2>

            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigateVendor(vendor.slug);
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#14532D] hover:underline py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
            >
              <Store className="w-3.5 h-3.5" />
              <span>{vendor.name}</span>
              <span className="text-stone-500">·</span>
              <span className="text-stone-600">{vendor.deliveryTimeEstimate}</span>
            </button>

            <p className="mt-4 text-sm text-stone-700 leading-relaxed">
              {product.description}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-stone-100 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-2xl font-semibold text-stone-900">
                  {formatNaira(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-stone-500 line-through">
                    {formatNaira(product.originalPrice)}
                  </span>
                )}
              </div>

              <div className="inline-flex items-center border border-stone-300 rounded-lg bg-stone-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-11 h-11 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-l-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold text-stone-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(99, q + 1))}
                  className="w-11 h-11 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-r-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {(vendor.isSuspended || !vendor.isOpen) && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {vendor.isSuspended
                  ? `${vendor.name} is temporarily suspended from accepting orders.`
                  : `${vendor.name} is currently closed (${vendor.openingHours}).`}
              </p>
            )}

            <button
              type="button"
              disabled={!canOrder}
              onClick={handleAddToCart}
              className="w-full h-12 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors disabled:bg-stone-200 disabled:text-stone-600 disabled:cursor-not-allowed tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              {canOrder
                ? `Add to Cart · ${formatNaira(product.price * quantity)}`
                : vendor.isSuspended
                  ? 'Store Temporarily Suspended'
                  : vendor.isOpen
                    ? 'Currently Out of Stock'
                    : 'Store Currently Closed'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
