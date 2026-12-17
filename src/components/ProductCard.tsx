import { Heart, Minus, Plus } from 'lucide-react';
import { ProductVisual } from '@/src/components/ProductVisual';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { Product, Vendor } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface ProductCardProps {
  product: Product;
  vendor: Vendor;
  showVendorName?: boolean;
  onInspectProduct: (product: Product, vendor: Vendor) => void;
  onNavigateVendor?: (slug: string) => void;
}

export function ProductCard({
  product,
  vendor,
  showVendorName = false,
  onInspectProduct,
  onNavigateVendor,
}: ProductCardProps) {
  const { cart, addItem, updateQuantity } = useCart();
  const { currentUser, toggleFavoriteProduct } = useAuth();

  const existingCartItem = cart.items.find((i) => i.productId === product.id);
  const canOrder = vendor.isOpen && !vendor.isSuspended && product.available;
  const canFavorite = currentUser?.role === 'customer' && currentUser.status !== 'suspended';
  const isFavorited = Boolean(
    canFavorite && currentUser?.favoriteProductIds?.includes(product.id)
  );

  return (
    <article className="group relative bg-white border border-stone-200/90 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      {canFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavoriteProduct(product.id);
          }}
          aria-label={
            isFavorited
              ? `Remove ${product.name} from favourites`
              : `Save ${product.name} to favourites`
          }
          className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/95 border border-stone-200 shadow-xs flex items-center justify-center text-stone-700 hover:text-red-600 transition-colors"
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-600 text-red-600' : ''}`} />
        </button>
      )}
      <button
        type="button"
        onClick={() => onInspectProduct(product, vendor)}
        className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
        aria-label={`View details for ${product.name}`}
      >
        <div className="relative aspect-[4/3] w-full bg-[#F2EFE8] overflow-hidden">
          <ProductVisual
            image={product.image}
            illustrationType={product.illustrationType}
            alt={product.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {!product.available && (
            <div className="absolute inset-0 bg-stone-900/50 flex items-center justify-center">
              <span className="px-3 py-1 rounded-md bg-stone-900 text-white text-xs font-medium">
                Out of Stock
              </span>
            </div>
          )}
        </div>
      </button>

      <div className="p-4 sm:p-5 flex-1 flex flex-col">
        <div className="text-xs text-stone-600 mb-1 flex items-center gap-1.5 flex-wrap">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.unitLabel}</span>
          {product.isSpecialOffer && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#14532D] font-semibold">Special Offer</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onInspectProduct(product, vendor)}
          className="text-left font-semibold text-base text-stone-900 group-hover:text-[#14532D] transition-colors leading-snug focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
        >
          {product.name}
        </button>

        {showVendorName && (
          <button
            type="button"
            onClick={() => onNavigateVendor?.(vendor.slug)}
            className="text-left mt-1 text-xs font-medium text-stone-600 hover:text-[#14532D] transition-colors py-0.5 self-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
          >
            From {vendor.name}
          </button>
        )}

        <p className="mt-1.5 text-sm text-stone-600 line-clamp-2 leading-relaxed flex-1">
          {product.description}
        </p>

        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-base font-semibold text-stone-900">
              {formatNaira(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-xs text-stone-500 line-through">
                {formatNaira(product.originalPrice)}
              </span>
            )}
          </div>

          {existingCartItem ? (
            <div className="inline-flex items-center border border-stone-300 rounded-lg bg-stone-50">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, existingCartItem.quantity - 1)}
                className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-l-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-8 text-center text-xs font-semibold text-stone-900 tabular-nums">
                {existingCartItem.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(product.id, existingCartItem.quantity + 1)}
                className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center text-stone-700 hover:bg-stone-200/70 rounded-r-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={!canOrder}
              onClick={() => addItem(product, vendor, 1)}
              className="h-10 px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:bg-stone-100 disabled:text-stone-500 disabled:cursor-not-allowed bg-[#14532D] text-white hover:bg-[#114224] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              {vendor.isSuspended
                ? 'Suspended'
                : !vendor.isOpen
                  ? 'Closed'
                  : !product.available
                    ? 'Out of stock'
                    : 'Add to cart'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
