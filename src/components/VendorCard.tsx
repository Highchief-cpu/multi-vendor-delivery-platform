import { Clock, Heart, Star } from 'lucide-react';
import { ProductVisual } from '@/src/components/ProductVisual';
import { useAuth } from '@/src/context/AuthContext';
import { Vendor } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface VendorCardProps {
  vendor: Vendor;
  onSelect: (slug: string) => void;
}

export function VendorCard({ vendor, onSelect }: VendorCardProps) {
  const { currentUser, toggleFavoriteVendor } = useAuth();
  const canFavorite = currentUser?.role === 'customer' && currentUser.status !== 'suspended';
  const isFavorited = Boolean(canFavorite && currentUser?.favoriteVendorIds?.includes(vendor.id));

  return (
    <article className="group relative bg-white border border-stone-200/90 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col">
      {canFavorite && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavoriteVendor(vendor.id);
          }}
          aria-label={
            isFavorited
              ? `Remove ${vendor.name} from favourites`
              : `Save ${vendor.name} to favourites`
          }
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 border border-stone-200 shadow-xs flex items-center justify-center text-stone-700 hover:text-red-600 transition-colors"
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-600 text-red-600' : ''}`} />
        </button>
      )}

      <button
        type="button"
        onClick={() => onSelect(vendor.slug)}
        className="text-left flex-1 flex flex-col focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
      >
        <div className="relative aspect-[4/3] w-full bg-[#F2EFE8] overflow-hidden">
          <ProductVisual
            image={vendor.coverImage}
            illustrationType={vendor.coverIllustration ?? 'produce-crate'}
            alt={vendor.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {!vendor.isOpen && (
            <div className="absolute inset-0 bg-stone-900/55 flex items-center justify-center">
              <span className="px-3 py-1.5 rounded-md bg-stone-900/95 text-white text-xs font-medium">
                Currently Closed
              </span>
            </div>
          )}
        </div>

        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 text-xs text-stone-600 mb-1.5">
            <span className="font-medium text-stone-700">
              {vendor.categoryLabel} · {vendor.area}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-stone-900 tabular-nums shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              {vendor.ratingText}
            </span>
          </div>

          <h3 className="text-lg font-semibold text-stone-900 group-hover:text-[#14532D] transition-colors">
            {vendor.name}
          </h3>

          <p className="mt-1.5 text-sm text-stone-600 line-clamp-2 leading-relaxed flex-1">
            {vendor.description}
          </p>

          {vendor.specialOfferText && (
            <p className="mt-3 text-xs font-semibold text-[#14532D]">
              Offer: {vendor.specialOfferText}
            </p>
          )}

          <div className="mt-4 pt-3.5 border-t border-stone-100 flex items-center justify-between text-xs text-stone-700 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-stone-500" />
              {vendor.deliveryTimeEstimate}
            </span>
            <span>
              Delivery {vendor.deliveryFee === 0 ? 'Free' : formatNaira(vendor.deliveryFee)} ·{' '}
              <span className={vendor.isOpen ? 'text-[#14532D] font-semibold' : 'text-stone-600 font-medium'}>
                {vendor.isOpen ? 'Open' : 'Closed'}
              </span>
            </span>
          </div>
        </div>
      </button>
    </article>
  );
}
