import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { VendorCard } from '@/src/components/VendorCard';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute, CategoryId, Product, Vendor } from '@/src/types/marketplace';

interface VendorsPageProps {
  initialCategory?: CategoryId | 'all';
  initialFilter?: 'offers' | 'recent';
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onNavigate: (route: AppRoute) => void;
  onInspectProduct: (product: Product, vendor: Vendor) => void;
}

type VendorSortOption = 'relevance' | 'featured' | 'lowest-fee' | 'rating';
type ProductSortOption = 'relevance' | 'price-asc' | 'price-desc';

const SUGGESTED_SEARCHES = ['Jollof', 'Burger', 'Croissant', 'Zobo', 'Plantain', 'Suya'];

function scoreTextMatch(query: string, primary: string, secondary: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const p = primary.toLowerCase();
  const s = secondary.toLowerCase();
  if (p === q) return 100;
  if (p.startsWith(q)) return 80;
  if (p.includes(q)) return 60;
  if (s.includes(q)) return 25;
  return 0;
}

export function VendorsPage({
  initialCategory = 'all',
  initialFilter,
  searchQuery,
  onSearchChange,
  onNavigate,
  onInspectProduct,
}: VendorsPageProps) {
  const { vendors, products, activeCategories } = useMarketplace();
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>(initialCategory);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(initialFilter === 'offers');
  const [onlyRecent, setOnlyRecent] = useState(initialFilter === 'recent');
  const [sortBy, setSortBy] = useState<VendorSortOption>(searchQuery.trim() ? 'relevance' : 'featured');
  const [productSortBy, setProductSortBy] = useState<ProductSortOption>('relevance');

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setOnlyOffers(initialFilter === 'offers');
    setOnlyRecent(initialFilter === 'recent');
  }, [initialFilter]);

  useEffect(() => {
    if (searchQuery.trim() && sortBy === 'featured') {
      setSortBy('relevance');
    }
  }, [searchQuery, sortBy]);

  const syncRouteFilters = (
    nextCategory: CategoryId | 'all',
    nextOffers: boolean,
    nextRecent: boolean,
    nextQuery: string
  ) => {
    const nextFilter = nextOffers ? 'offers' : nextRecent ? 'recent' : undefined;
    onNavigate({
      page: 'vendors',
      category: nextCategory,
      filter: nextFilter,
      query: nextQuery.trim() || undefined,
    });
  };

  const activeVendors = useMemo(() => vendors.filter((v) => !v.isSuspended), [vendors]);
  const vendorMap = useMemo(() => new Map(activeVendors.map((v) => [v.id, v])), [activeVendors]);

  const vendorProductKeywords = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      const existing = map.get(p.vendorId) ?? '';
      map.set(p.vendorId, `${existing} ${p.name} ${p.category}`.toLowerCase());
    }
    return map;
  }, [products]);

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = activeVendors.filter((vendor) => {
      if (selectedCategory !== 'all' && vendor.categoryId !== selectedCategory) {
        return false;
      }
      if (onlyOpen && !vendor.isOpen) {
        return false;
      }
      if (onlyOffers && !vendor.specialOfferText) {
        return false;
      }
      if (onlyRecent && !vendor.recentlyAdded) {
        return false;
      }
      if (q) {
        const hay = `${vendor.name} ${vendor.description} ${vendor.categoryLabel} ${vendor.area} ${
          vendorProductKeywords.get(vendor.id) ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'relevance' && q) {
        const scoreA = scoreTextMatch(
          q,
          a.name,
          `${a.categoryLabel} ${a.description} ${a.area} ${vendorProductKeywords.get(a.id) ?? ''}`
        );
        const scoreB = scoreTextMatch(
          q,
          b.name,
          `${b.categoryLabel} ${b.description} ${b.area} ${vendorProductKeywords.get(b.id) ?? ''}`
        );
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      if (sortBy === 'lowest-fee') return a.deliveryFee - b.deliveryFee;
      if (sortBy === 'rating') return Number(b.ratingText) - Number(a.ratingText);
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [activeVendors, selectedCategory, onlyOpen, onlyOffers, onlyRecent, searchQuery, sortBy, vendorProductKeywords]);

  const matchingProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && !onlyOffers) return [];

    const matched = products.filter((product) => {
      const vendor = vendorMap.get(product.vendorId);
      if (!vendor) return false;
      if (selectedCategory !== 'all' && vendor.categoryId !== selectedCategory) return false;
      if (onlyOpen && !vendor.isOpen) return false;
      if (onlyOffers && !product.isSpecialOffer) return false;
      if (onlyRecent && !vendor.recentlyAdded) return false;
      if (q) {
        const hay = `${product.name} ${product.description} ${product.category} ${vendor.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      if (productSortBy === 'price-asc') return a.price - b.price;
      if (productSortBy === 'price-desc') return b.price - a.price;
      if (q) {
        const vendorA = vendorMap.get(a.vendorId)?.name ?? '';
        const vendorB = vendorMap.get(b.vendorId)?.name ?? '';
        const scoreA = scoreTextMatch(q, a.name, `${a.category} ${a.description} ${vendorA}`);
        const scoreB = scoreTextMatch(q, b.name, `${b.category} ${b.description} ${vendorB}`);
        if (scoreB !== scoreA) return scoreB - scoreA;
      }
      return (b.popular ? 1 : 0) - (a.popular ? 1 : 0);
    });
  }, [products, searchQuery, selectedCategory, onlyOpen, onlyOffers, onlyRecent, productSortBy, vendorMap]);

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setOnlyOpen(false);
    setOnlyOffers(false);
    setOnlyRecent(false);
    setSortBy('featured');
    setProductSortBy('relevance');
    onSearchChange('');
    onNavigate({ page: 'vendors', category: 'all' });
  };

  const hasActiveFilters =
    selectedCategory !== 'all' || onlyOpen || onlyOffers || onlyRecent || searchQuery.trim().length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-stone-200 pb-6 mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900">
          {onlyOffers ? 'Special Offers & Deals' : onlyRecent ? 'Recently Added Stores' : 'Discover Vendors & Products'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-stone-600 max-w-2xl">
          Search stores, dishes, and groceries across local categories. Select any vendor to browse their full menu.
        </p>

        {/* Search and Controls */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search vendors, dishes, or groceries..."
              aria-label="Search vendors or products"
              className="w-full h-11 pl-10 pr-4 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-pressed={onlyOpen}
              onClick={() => setOnlyOpen((v) => !v)}
              className={`h-10 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                onlyOpen
                  ? 'border-[#14532D] bg-[#14532D] text-white'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Open now
            </button>
            <button
              type="button"
              aria-pressed={onlyOffers}
              onClick={() => {
                const next = !onlyOffers;
                setOnlyOffers(next);
                if (next) setOnlyRecent(false);
                syncRouteFilters(selectedCategory, next, next ? false : onlyRecent, searchQuery);
              }}
              className={`h-10 px-3.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                onlyOffers
                  ? 'border-[#14532D] bg-[#14532D] text-white'
                  : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              Has offer
            </button>

            <div className="inline-flex items-center gap-1.5 pl-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-stone-600" />
              <label htmlFor="vendor-sort" className="sr-only">
                Sort vendors
              </label>
              <select
                id="vendor-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as VendorSortOption)}
                className="h-10 px-3 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800 focus:outline-none focus:border-[#14532D]"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="featured">Sort: Recommended</option>
                <option value="lowest-fee">Sort: Lowest delivery fee</option>
                <option value="rating">Sort: Highest rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Vendor categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => {
              setSelectedCategory('all');
              syncRouteFilters('all', onlyOffers, onlyRecent, searchQuery);
            }}
            className={`h-10 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
              selectedCategory === 'all'
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            All Categories
          </button>
          {activeCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === category.id}
              onClick={() => {
                setSelectedCategory(category.id);
                syncRouteFilters(category.id, onlyOffers, onlyRecent, searchQuery);
              }}
              className={`h-10 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                selectedCategory === category.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between mb-6 text-xs text-stone-600">
        <span className="tabular-nums">
          Showing {filteredVendors.length} of {activeVendors.length} vendors
          {matchingProducts.length > 0 ? ` · ${matchingProducts.length} matching products` : ''}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="font-semibold text-[#14532D] hover:underline py-1"
          >
            Reset filters
          </button>
        )}
      </div>

      {filteredVendors.length === 0 && matchingProducts.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-8 sm:p-12 text-center space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              No matching vendors or products found
            </h2>
            <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
              {searchQuery.trim()
                ? `We couldn't find anything matching "${searchQuery.trim()}". Try a popular search below or reset your filters.`
                : 'Try switching categories or clearing your filters to view all stores.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-stone-600 mr-1">Popular searches:</span>
            {SUGGESTED_SEARCHES.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onSearchChange(term)}
                className="h-9 px-3 rounded-lg border border-stone-200 bg-[#FAF9F6] text-xs font-medium text-stone-800 hover:border-[#14532D] hover:text-[#14532D] transition-colors"
              >
                {term}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetAllFilters}
            className="h-11 px-5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224]"
          >
            Show All Vendors
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {filteredVendors.length > 0 && (
            <section aria-label="Matching vendors">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVendors.map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    vendor={vendor}
                    onSelect={(slug) => onNavigate({ page: 'vendor', slug })}
                  />
                ))}
              </div>
            </section>
          )}

          {matchingProducts.length > 0 && (
            <section aria-label="Matching products" className="pt-4 border-t border-stone-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-stone-900">
                    {searchQuery.trim()
                      ? `Products matching "${searchQuery.trim()}"`
                      : 'Discounted Products & Bundles'}
                  </h2>
                  <p className="text-sm text-stone-600 mt-0.5 tabular-nums">
                    {matchingProducts.length}{' '}
                    {matchingProducts.length === 1 ? 'item' : 'items'} available across local stores
                  </p>
                </div>

                <div className="inline-flex items-center gap-2">
                  <label htmlFor="product-sort" className="text-xs text-stone-600 whitespace-nowrap">
                    Sort items:
                  </label>
                  <select
                    id="product-sort"
                    value={productSortBy}
                    onChange={(e) => setProductSortBy(e.target.value as ProductSortOption)}
                    className="h-10 px-3 text-xs font-medium bg-white border border-stone-300 rounded-lg text-stone-800 focus:outline-none focus:border-[#14532D]"
                  >
                    <option value="relevance">Relevance</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {matchingProducts.map((product) => {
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
          )}
        </div>
      )}
    </div>
  );
}
