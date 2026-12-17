import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Search,
  ShoppingBag,
  Store,
  Tag,
  Utensils,
  Coffee,
  Croissant,
  Apple,
  Flame,
} from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { VendorCard } from '@/src/components/VendorCard';
import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { usePreferences } from '@/src/context/PreferencesContext';
import { AppRoute, CategoryId, Product, Vendor } from '@/src/types/marketplace';

interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
  onInspectProduct: (product: Product, vendor: Vendor) => void;
}

function getCategoryIcon(id: CategoryId) {
  switch (id) {
    case 'restaurants':
      return <Utensils className="w-4 h-4 text-[#14532D]" />;
    case 'fast-food':
      return <Flame className="w-4 h-4 text-[#14532D]" />;
    case 'supermarkets':
      return <ShoppingBag className="w-4 h-4 text-[#14532D]" />;
    case 'bakeries':
      return <Croissant className="w-4 h-4 text-[#14532D]" />;
    case 'drinks':
      return <Coffee className="w-4 h-4 text-[#14532D]" />;
    case 'groceries':
      return <Apple className="w-4 h-4 text-[#14532D]" />;
    default:
      return <Tag className="w-4 h-4 text-[#14532D]" />;
  }
}

export function HomePage({ onNavigate, onInspectProduct }: HomePageProps) {
  const { vendors, products, activeCategories } = useMarketplace();
  const { selectedLocation, customStreetAddress, openLocationModal } = usePreferences();
  const [showcaseTab, setShowcaseTab] = useState<'popular' | 'offers'>('popular');
  const [heroSearch, setHeroSearch] = useState('');

  const activeVendors = useMemo(() => vendors.filter((v) => !v.isSuspended), [vendors]);
  const vendorMap = useMemo(() => new Map(activeVendors.map((v) => [v.id, v])), [activeVendors]);

  const featuredVendors = useMemo(() => activeVendors.filter((v) => v.featured), [activeVendors]);
  const recentVendors = useMemo(() => activeVendors.filter((v) => v.recentlyAdded), [activeVendors]);
  const popularProducts = useMemo(
    () => products.filter((p) => p.popular && vendorMap.has(p.vendorId)).slice(0, 6),
    [products, vendorMap]
  );
  const offerProducts = useMemo(
    () => products.filter((p) => p.isSpecialOffer && vendorMap.has(p.vendorId)).slice(0, 6),
    [products, vendorMap]
  );

  const displayedProducts = showcaseTab === 'popular' ? popularProducts : offerProducts;

  const displayAddress = customStreetAddress
    ? `${customStreetAddress}, ${selectedLocation.area}`
    : selectedLocation.label;

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({
      page: 'vendors',
      category: 'all',
      query: heroSearch.trim() || undefined,
    });
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-8">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12">
        <div className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
            <button
              type="button"
              onClick={openLocationModal}
              className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-[#14532D] transition-colors mb-5 max-w-full py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded"
            >
              <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
              <span className="truncate">Delivering to {displayAddress}</span>
              <span className="text-stone-400 shrink-0">·</span>
              <span className="underline underline-offset-2 shrink-0 font-semibold text-[#14532D]">
                Change
              </span>
            </button>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-stone-900 tracking-tight leading-[1.12] text-balance">
              Local kitchens, fresh markets, delivered straight from the store.
            </h1>

            <p className="mt-4 text-base text-stone-600 leading-relaxed max-w-xl">
              Discover trusted neighbourhood restaurants, bakeries, supermarkets, and drink makers. Build your order cleanly and send it directly to the vendor on WhatsApp.
            </p>

            {/* Quick Hero Search for Mobile & Desktop */}
            <form onSubmit={handleHeroSearchSubmit} className="mt-6 flex items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search jollof, burgers, groceries..."
                  aria-label="Search marketplace"
                  className="w-full h-11 pl-10 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:bg-white focus:border-[#14532D]"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-4 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
                className="h-11 px-6 rounded-lg bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <span>Explore Vendors</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'vendors', category: 'all', filter: 'offers' })}
                className="h-11 px-5 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm font-medium hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
              >
                View Special Offers
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-stone-100 grid grid-cols-3 gap-4 text-left">
              <div>
                <p className="text-lg font-semibold text-stone-900 tabular-nums">{activeVendors.length} Stores</p>
                <p className="text-xs text-stone-600">Vetted local vendors</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-stone-900 tabular-nums">20–40 min</p>
                <p className="text-xs text-stone-600">Typical dispatch</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-stone-900">Direct</p>
                <p className="text-xs text-stone-600">WhatsApp ordering</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[360px] lg:min-h-full bg-[#F2EFE8]">
            <img
              src={MARKETPLACE_CONFIG.heroImage}
              alt="Fresh local jollof rice, sourdough bread, plantains, and chilled hibiscus drink"
              referrerPolicy="no-referrer"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Browse by Category
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Find food, daily groceries, fresh bakes, and chilled drinks nearby.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
            className="text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
          >
            All stores
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {activeCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onNavigate({ page: 'vendors', category: category.id })}
              className="group text-left bg-white border border-stone-200/90 rounded-xl p-4 hover:border-[#14532D]/40 hover:shadow-sm transition-all"
            >
              <div className="w-9 h-9 rounded-lg bg-[#14532D]/8 flex items-center justify-center mb-3 group-hover:bg-[#14532D]/12 transition-colors">
                {getCategoryIcon(category.id)}
              </div>
              <h3 className="text-sm font-semibold text-stone-900 group-hover:text-[#14532D] transition-colors">
                {category.name}
              </h3>
              <p className="mt-1 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                {category.shortDescription}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Vendors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Featured Vendors
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Highly rated local kitchens, bakeries, and markets ready for dispatch.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
          >
            <span>See all {activeVendors.length} vendors</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredVendors.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              onSelect={(slug) => onNavigate({ page: 'vendor', slug })}
            />
          ))}
        </div>
      </section>

      {/* Popular Products & Special Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              {showcaseTab === 'popular' ? 'Popular Products' : 'Special Offers'}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {showcaseTab === 'popular'
                ? 'Customer favourites ordered daily across neighbourhoods.'
                : 'Curated bundles and seasonal markdowns from participating vendors.'}
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-stone-200/70 rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowcaseTab('popular')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                showcaseTab === 'popular'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Popular Picks
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('offers')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                showcaseTab === 'offers'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              Special Offers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedProducts.map((product) => {
            const vendor = vendorMap.get(product.vendorId);
            if (!vendor) return null;
            return (
              <ProductCard
                key={product.id}
                product={product}
                vendor={vendor}
                showVendorName
                onInspectProduct={onInspectProduct}
                onNavigateVendor={(slug) => onNavigate({ page: 'vendor', slug })}
              />
            );
          })}
        </div>
      </section>

      {/* Recently Added Stores */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Recently Added Stores
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Freshly onboarded neighbourhood grocers, traditional kitchens, and drink bars.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vendors', category: 'all', filter: 'recent' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Explore new stores</span>
            <Store className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentVendors.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              onSelect={(slug) => onNavigate({ page: 'vendor', slug })}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
