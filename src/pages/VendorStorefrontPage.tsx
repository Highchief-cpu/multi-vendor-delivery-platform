import { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Heart, MapPin, MessageCircle, Search, Star } from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { ProductVisual } from '@/src/components/ProductVisual';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute, Product, Vendor } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface VendorStorefrontPageProps {
  slug: string;
  onNavigate: (route: AppRoute) => void;
  onInspectProduct: (product: Product, vendor: Vendor) => void;
}

type StoreProductSort = 'featured' | 'price-asc' | 'price-desc';

export function VendorStorefrontPage({
  slug,
  onNavigate,
  onInspectProduct,
}: VendorStorefrontPageProps) {
  const { vendors, products } = useMarketplace();
  const { currentUser, toggleFavoriteVendor } = useAuth();
  const vendor = useMemo(() => vendors.find((v) => v.slug === slug), [vendors, slug]);
  const canFavorite = currentUser?.role === 'customer' && currentUser.status !== 'suspended';
  const isFavorited = Boolean(
    vendor && canFavorite && currentUser?.favoriteVendorIds?.includes(vendor.id)
  );
  const vendorProducts = useMemo(
    () => (vendor ? products.filter((p) => p.vendorId === vendor.id) : []),
    [vendor, products]
  );

  const productCategories = useMemo(() => {
    const unique = Array.from(new Set(vendorProducts.map((p) => p.category)));
    return ['All Items', ...unique];
  }, [vendorProducts]);

  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [menuSearch, setMenuSearch] = useState('');
  const [sortBy, setSortBy] = useState<StoreProductSort>('featured');

  const filteredProducts = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const list = vendorProducts.filter((p) => {
      if (selectedCategory !== 'All Items' && p.category !== selectedCategory) return false;
      if (q && !`${p.name} ${p.description} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return (b.popular ? 1 : 0) - (a.popular ? 1 : 0);
    });
  }, [vendorProducts, selectedCategory, menuSearch, sortBy]);

  if (!vendor) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-stone-900">Vendor not found</h1>
        <p className="mt-2 text-sm text-stone-600">
          This store may have been moved or is unavailable.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
          className="mt-6 h-11 px-5 rounded-lg bg-[#14532D] text-white text-sm font-medium"
        >
          Back to Vendors
        </button>
      </div>
    );
  }

  return (
    <div className="pb-12">
      {/* Storefront Header Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-4 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to all vendors</span>
        </button>

        <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden">
          <div className="relative h-52 sm:h-72 w-full bg-[#F2EFE8]">
            <ProductVisual
              image={vendor.coverImage}
              illustrationType={vendor.coverIllustration ?? 'produce-crate'}
              alt={`${vendor.name} storefront banner`}
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl text-white font-display text-xl font-semibold flex items-center justify-center shrink-0 border-2 border-white shadow-sm -mt-12 relative z-10"
                  style={{ backgroundColor: vendor.accentColor }}
                >
                  {vendor.logoInitials}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                    <span className="font-medium text-stone-800">{vendor.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className={vendor.isSuspended ? 'text-red-700 font-semibold' : vendor.isOpen ? 'text-[#14532D] font-semibold' : 'text-red-700 font-semibold'}>
                      {vendor.isSuspended
                        ? 'Temporarily Suspended'
                        : vendor.isOpen
                          ? 'Open Now'
                          : 'Currently Closed'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{vendor.openingHours}</span>
                  </div>

                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                    {vendor.name}
                  </h1>

                  <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-2xl leading-relaxed">
                    {vendor.description}
                  </p>
                  {vendor.businessAddress && (
                    <p className="mt-1.5 text-xs text-stone-600">
                      Address: {vendor.businessAddress}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-3 text-xs bg-[#FAF9F6] border border-stone-200/80 rounded-xl p-4 shrink-0 tabular-nums">
                <div>
                  <span className="text-stone-600 block">Delivery Time</span>
                  <span className="mt-0.5 font-semibold text-stone-900 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-stone-500" />
                    {vendor.deliveryTimeEstimate}
                  </span>
                </div>
                <div>
                  <span className="text-stone-600 block">Delivery Fee</span>
                  <span className="mt-0.5 font-semibold text-stone-900 block">
                    {vendor.deliveryFee === 0 ? 'Free' : formatNaira(vendor.deliveryFee)}
                  </span>
                </div>
                <div>
                  <span className="text-stone-600 block">Minimum Order</span>
                  <span className="mt-0.5 font-semibold text-stone-900 block">
                    {formatNaira(vendor.minimumOrder)}
                  </span>
                </div>
                <div>
                  <span className="text-stone-600 block">Rating &amp; Area</span>
                  <span className="mt-0.5 font-semibold text-stone-900 inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {vendor.ratingText} · <MapPin className="w-3 h-3 text-stone-500" /> {vendor.area}
                  </span>
                </div>
              </div>
            </div>

            {vendor.specialOfferText && !vendor.isSuspended && (
              <div className="mt-5 px-4 py-2.5 rounded-lg bg-[#14532D]/6 border border-[#14532D]/20 text-xs sm:text-sm font-medium text-[#14532D]">
                Store Promotion: {vendor.specialOfferText}
              </div>
            )}

            {vendor.isSuspended ? (
              <div className="mt-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 font-medium">
                This store is temporarily suspended by platform administration and is not accepting orders right now.
              </div>
            ) : !vendor.isOpen ? (
              <div className="mt-5 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950">
                {vendor.name} is currently closed and not accepting new orders right now. Opening hours: {vendor.openingHours}.
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-[#14532D]" />
                <span>Orders from this store are sent directly to {vendor.name} via WhatsApp for confirmation.</span>
              </div>
              {canFavorite && (
                <button
                  type="button"
                  onClick={() => toggleFavoriteVendor(vendor.id)}
                  className={`h-9 px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    isFavorited
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFavorited ? 'fill-red-600 text-red-600' : ''}`} />
                  {isFavorited ? 'Saved in Favourites' : 'Save Store'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Menu Filters & Product Listings */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {productCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`h-10 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                  selectedCategory === cat
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder={`Search ${vendor.name}...`}
                aria-label={`Search products in ${vendor.name}`}
                className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <select
              aria-label="Sort store products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as StoreProductSort)}
              className="h-10 px-3 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800 focus:outline-none focus:border-[#14532D]"
            >
              <option value="featured">Sort: Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
            <p className="text-sm text-stone-700 font-medium">
              No products match your search in {vendor.name}.
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Try clearing your filter or browsing all items from this store.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All Items');
                setMenuSearch('');
                setSortBy('featured');
              }}
              className="mt-4 h-10 px-4 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800"
            >
              Show all items
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                vendor={vendor}
                onInspectProduct={onInspectProduct}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
