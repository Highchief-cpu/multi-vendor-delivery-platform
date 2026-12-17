import React, { useEffect, useRef, useState } from 'react';
import { LogOut, MapPin, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { useCart } from '@/src/context/CartContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { usePreferences } from '@/src/context/PreferencesContext';
import { AppRoute } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface NavbarProps {
  currentRoute: AppRoute;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({
  currentRoute,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
}: NavbarProps) {
  const { currentUser, logout, getRedirectRouteForUser } = useAuth();
  const { totalItemsCount, subtotal, openDrawer } = useCart();
  const { customerOrders } = useMarketplace();
  const { selectedLocation, customStreetAddress, openLocationModal } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen && !mobileSearchOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen, mobileSearchOpen]);

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  };

  const locationSummary = customStreetAddress
    ? `${customStreetAddress}, ${selectedLocation.area}`
    : selectedLocation.area;

  const accountDashboardLabel = currentUser
    ? currentUser.status === 'suspended'
      ? 'Suspended'
      : currentUser.role === 'admin'
        ? 'Admin'
        : currentUser.role === 'vendor'
          ? currentUser.status === 'approved'
            ? 'Store Portal'
            : 'App Status'
          : currentUser.role === 'rider'
            ? currentUser.status === 'approved'
              ? 'Rider Dispatch'
              : 'App Status'
            : 'My Account'
    : 'Sign In';

  const handleAccountClick = () => {
    setMobileMenuOpen(false);
    if (!currentUser) {
      onNavigate({ page: 'login' });
      return;
    }
    onNavigate(getRedirectRouteForUser(currentUser));
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    onNavigate({ page: 'home' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Wordmark + Location Selector */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              onNavigate({ page: 'home' });
              setMobileMenuOpen(false);
              setMobileSearchOpen(false);
            }}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] rounded-md"
          >
            <span className="w-7 h-7 rounded-md bg-[#14532D] text-white flex items-center justify-center font-display text-sm font-semibold">
              M
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-stone-900">
              {MARKETPLACE_CONFIG.brandName}
            </span>
          </button>

          <button
            type="button"
            onClick={openLocationModal}
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-stone-700 hover:text-stone-900 py-2 px-2 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            aria-label={`Change delivery location, currently ${locationSummary}`}
          >
            <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
            <span className="truncate max-w-[120px]">{locationSummary}</span>
          </button>
        </div>

        {/* Center: Search + Primary Nav Links */}
        <div className="hidden md:flex items-center gap-4 flex-1 max-w-2xl justify-center">
          <form onSubmit={handleFormSubmit} className="relative flex-1 max-w-[200px] lg:max-w-[240px]">
            <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search stores or dishes..."
              aria-label="Search stores or dishes"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D] transition-colors"
            />
          </form>

          <nav
            className="flex items-center gap-3 lg:gap-4 text-sm font-medium text-stone-700"
            aria-label="Main navigation"
          >
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-900 py-1.5 rounded ${
                currentRoute.page === 'home'
                  ? 'text-stone-900 underline underline-offset-4 decoration-[#14532D] decoration-2'
                  : ''
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-900 py-1.5 rounded ${
                currentRoute.page === 'vendors' && currentRoute.filter !== 'offers'
                  ? 'text-stone-900 underline underline-offset-4 decoration-[#14532D] decoration-2'
                  : ''
              }`}
            >
              Vendors
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendors', category: 'all', filter: 'offers' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-900 py-1.5 rounded ${
                currentRoute.page === 'vendors' && currentRoute.filter === 'offers'
                  ? 'text-stone-900 underline underline-offset-4 decoration-[#14532D] decoration-2'
                  : ''
              }`}
            >
              Offers
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'my-orders' })}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-900 py-1.5 inline-flex items-center gap-1.5 rounded ${
                currentRoute.page === 'my-orders'
                  ? 'text-stone-900 underline underline-offset-4 decoration-[#14532D] decoration-2'
                  : ''
              }`}
            >
              <span>My Orders</span>
              {customerOrders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-stone-200/80 text-stone-800 text-[11px] font-semibold tabular-nums leading-none">
                  {customerOrders.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'become-vendor' })}
              className={`hidden xl:inline-flex whitespace-nowrap shrink-0 transition-colors hover:text-[#14532D] py-1.5 rounded ${
                currentRoute.page === 'become-vendor'
                  ? 'text-[#14532D] underline underline-offset-4 decoration-[#14532D] decoration-2 font-semibold'
                  : ''
              }`}
            >
              Become a Vendor
            </button>
          </nav>
        </div>

        {/* Right: Account / Sign In + Cart + Mobile Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {currentUser ? (
            <div className="hidden md:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAccountClick}
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-[#14532D]" />
                <span>{accountDashboardLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
                className="hidden lg:inline-flex items-center justify-center w-10 h-10 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className={`hidden md:inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                currentRoute.page === 'login'
                  ? 'border-[#14532D] bg-[#14532D]/8 text-[#14532D]'
                  : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileSearchOpen((prev) => !prev);
              setMobileMenuOpen(false);
            }}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            aria-label={mobileSearchOpen ? 'Close search bar' : 'Open search bar'}
            aria-expanded={mobileSearchOpen}
          >
            <Search className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center gap-2 h-11 md:h-10 px-3.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#114224] transition-colors whitespace-nowrap shrink-0"
            aria-label={`Open shopping cart with ${totalItemsCount} items`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              {totalItemsCount > 0 ? `${totalItemsCount} · ${formatNaira(subtotal)}` : 'Cart'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen((prev) => !prev);
              setMobileSearchOpen(false);
            }}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF9F6] px-4 py-3">
          <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={mobileSearchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search vendors, dishes, or groceries..."
                aria-label="Search vendors or products"
                className="w-full h-11 pl-9 pr-3 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-500 focus:outline-none focus:border-[#14532D]"
              />
            </div>
            <button
              type="submit"
              className="h-11 px-4 rounded-lg bg-stone-900 text-white text-sm font-medium shrink-0"
            >
              Go
            </button>
          </form>
        </div>
      )}

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF9F6] px-4 py-4 space-y-3">
          <button
            type="button"
            onClick={() => {
              openLocationModal();
              setMobileMenuOpen(false);
            }}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-white border border-stone-200 text-sm text-stone-800"
          >
            <span className="flex items-center gap-2 min-w-0">
              <MapPin className="w-4 h-4 text-[#14532D] shrink-0" />
              <span className="truncate">Deliver to: {locationSummary}</span>
            </span>
            <span className="text-xs font-semibold text-[#14532D] shrink-0">Change</span>
          </button>

          <nav className="flex flex-col gap-1 pt-1" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'home' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'vendors', category: 'all' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              All Vendors
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'vendors', category: 'all', filter: 'offers' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              Special Offers
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'my-orders' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100 flex items-center justify-between"
            >
              <span>My Orders</span>
              {customerOrders.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-800 text-xs font-semibold tabular-nums">
                  {customerOrders.length}
                </span>
              )}
            </button>
            <div className="my-1 border-t border-stone-200" />
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'become-vendor' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-semibold text-[#14532D] hover:bg-stone-100"
            >
              Become a Vendor
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigate({ page: 'become-rider' });
                setMobileMenuOpen(false);
              }}
              className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
            >
              Become a Rider
            </button>
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={handleAccountClick}
                  className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-semibold text-stone-900 bg-white border border-stone-200"
                >
                  {accountDashboardLabel} ({currentUser.fullName})
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ page: 'login' });
                    setMobileMenuOpen(false);
                  }}
                  className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-semibold text-stone-900 bg-white border border-stone-200"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ page: 'register-customer' });
                    setMobileMenuOpen(false);
                  }}
                  className="text-left min-h-[44px] px-3 py-2.5 rounded-lg text-sm font-medium text-stone-800 hover:bg-stone-100"
                >
                  Create Account
                </button>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
