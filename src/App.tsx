import { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from '@/src/components/CartDrawer';
import { CartFeedbackToast } from '@/src/components/CartFeedbackToast';
import { Footer } from '@/src/components/Footer';
import { LocationModal } from '@/src/components/LocationModal';
import { MobileCartBar } from '@/src/components/MobileCartBar';
import { Navbar } from '@/src/components/Navbar';
import { ProductModal } from '@/src/components/ProductModal';
import { VendorConflictModal } from '@/src/components/VendorConflictModal';
import { AuthProvider, useAuth } from '@/src/context/AuthContext';
import { CartProvider, useCart } from '@/src/context/CartContext';
import { MarketplaceProvider } from '@/src/context/MarketplaceContext';
import { PreferencesProvider } from '@/src/context/PreferencesContext';
import { AdminApplicationsPage } from '@/src/pages/AdminApplicationsPage';
import { AdminLoginPage } from '@/src/pages/AdminLoginPage';
import { ApplicationStatusPage } from '@/src/pages/ApplicationStatusPage';
import { BecomeRiderPage } from '@/src/pages/BecomeRiderPage';
import { BecomeVendorPage } from '@/src/pages/BecomeVendorPage';
import { CheckoutPage } from '@/src/pages/CheckoutPage';
import { CustomerDashboardPage } from '@/src/pages/CustomerDashboardPage';
import { ForgotPasswordPage } from '@/src/pages/ForgotPasswordPage';
import { HomePage } from '@/src/pages/HomePage';
import { LoginPage } from '@/src/pages/LoginPage';
import { MyOrdersPage } from '@/src/pages/MyOrdersPage';
import { RegisterPage } from '@/src/pages/RegisterPage';
import { ResetPasswordPage } from '@/src/pages/ResetPasswordPage';
import { RestrictedAccessPage } from '@/src/pages/RestrictedAccessPage';
import { RiderDashboardPage } from '@/src/pages/RiderDashboardPage';
import { VendorPortalPage } from '@/src/pages/VendorPortalPage';
import { VendorStorefrontPage } from '@/src/pages/VendorStorefrontPage';
import { VendorsPage } from '@/src/pages/VendorsPage';
import { VerifyEmailPage } from '@/src/pages/VerifyEmailPage';
import { AppRoute, CategoryId, Product, Vendor } from '@/src/types/marketplace';

// Dynamic category slugs created by Admin are validated safely at render time

export function parseHashRoute(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = rawHash.split('?');
  const params = new URLSearchParams(queryPart ?? '');

  if (!pathPart || pathPart === 'home') return { page: 'home' };
  if (pathPart === 'checkout') return { page: 'checkout' };
  if (pathPart === 'my-orders') return { page: 'my-orders' };
  if (pathPart === 'become-vendor') return { page: 'become-vendor' };
  if (pathPart === 'become-rider') return { page: 'become-rider' };
  if (pathPart === 'vendor-portal') return { page: 'vendor-portal' };
  if (pathPart === 'admin') return { page: 'admin' };
  if (pathPart === 'admin-login') return { page: 'admin-login' };
  if (pathPart === 'login') return { page: 'login' };
  if (pathPart === 'register/customer') return { page: 'register-customer' };
  if (pathPart === 'register/vendor') return { page: 'register-vendor' };
  if (pathPart === 'register/rider') return { page: 'register-rider' };
  if (pathPart === 'forgot-password') return { page: 'forgot-password' };
  if (pathPart === 'reset-password') {
    return {
      page: 'reset-password',
      email: params.get('email') ?? undefined,
      token: params.get('token') ?? undefined,
    };
  }
  if (pathPart === 'verify-email') {
    return {
      page: 'verify-email',
      email: params.get('email') ?? undefined,
    };
  }
  if (pathPart === 'account') return { page: 'account' };
  if (pathPart === 'rider-dashboard') return { page: 'rider-dashboard' };
  if (pathPart === 'application-status') return { page: 'application-status' };
  if (pathPart === 'restricted') return { page: 'restricted' };

  if (pathPart.startsWith('vendor/')) {
    const slug = decodeURIComponent(pathPart.slice('vendor/'.length));
    return { page: 'vendor', slug };
  }
  if (pathPart === 'vendors') {
    const rawCat = (params.get('category') ?? 'all').trim();
    const cat = (/^[a-z0-9-]+$/i.test(rawCat) ? rawCat : 'all') as CategoryId | 'all';
    const rawFilter = params.get('filter');
    const filter = rawFilter === 'offers' || rawFilter === 'recent' ? rawFilter : undefined;
    const query = params.get('q') ?? undefined;
    return {
      page: 'vendors',
      category: cat,
      filter,
      query,
    };
  }
  return { page: 'home' };
}

export function buildHashFromRoute(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/home';
    case 'checkout':
      return '#/checkout';
    case 'my-orders':
      return '#/my-orders';
    case 'become-vendor':
      return '#/become-vendor';
    case 'become-rider':
      return '#/become-rider';
    case 'vendor-portal':
      return '#/vendor-portal';
    case 'admin':
      return '#/admin';
    case 'admin-login':
      return '#/admin-login';
    case 'login':
      return '#/login';
    case 'register-customer':
      return '#/register/customer';
    case 'register-vendor':
      return '#/register/vendor';
    case 'register-rider':
      return '#/register/rider';
    case 'forgot-password':
      return '#/forgot-password';
    case 'reset-password': {
      const p = new URLSearchParams();
      if (route.email) p.set('email', route.email);
      if (route.token) p.set('token', route.token);
      const qs = p.toString();
      return qs ? `#/reset-password?${qs}` : '#/reset-password';
    }
    case 'verify-email': {
      const p = new URLSearchParams();
      if (route.email) p.set('email', route.email);
      const qs = p.toString();
      return qs ? `#/verify-email?${qs}` : '#/verify-email';
    }
    case 'account':
      return '#/account';
    case 'rider-dashboard':
      return '#/rider-dashboard';
    case 'application-status':
      return '#/application-status';
    case 'restricted':
      return '#/restricted';
    case 'vendor':
      return `#/vendor/${encodeURIComponent(route.slug)}`;
    case 'vendors': {
      const params = new URLSearchParams();
      if (route.category && route.category !== 'all') params.set('category', route.category);
      if (route.filter) params.set('filter', route.filter);
      if (route.query) params.set('q', route.query);
      const qs = params.toString();
      return qs ? `#/vendors?${qs}` : '#/vendors';
    }
  }
}

const PROTECTED_PAGES = new Set<AppRoute['page']>([
  'account',
  'vendor-portal',
  'rider-dashboard',
  'application-status',
  'admin',
  'restricted',
]);

function MarketplaceShell() {
  const { currentUser, getRedirectRouteForUser } = useAuth();
  const { totalItemsCount } = useCart();
  const [route, setRoute] = useState<AppRoute>(parseHashRoute);
  const [searchQuery, setSearchQuery] = useState<string>(
    route.page === 'vendors' && route.query ? route.query : ''
  );
  const [inspectedProduct, setInspectedProduct] = useState<{
    product: Product;
    vendor: Vendor;
  } | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setRoute(next);
      if (next.page === 'vendors') {
        setSearchQuery(next.query ?? '');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const nextHash = buildHashFromRoute(nextRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(nextRoute);
    if (nextRoute.page === 'vendors' && nextRoute.query !== undefined) {
      setSearchQuery(nextRoute.query);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Enforce protected routes & role/status redirection
  useEffect(() => {
    if (currentUser?.status === 'suspended') {
      if (PROTECTED_PAGES.has(route.page) && route.page !== 'restricted') {
        navigate({ page: 'restricted' });
      }
      if (
        route.page === 'checkout' ||
        route.page === 'become-vendor' ||
        route.page === 'become-rider'
      ) {
        navigate({ page: 'restricted' });
      }
      return;
    }

    if (route.page === 'restricted') {
      if (!currentUser) {
        navigate({ page: 'login' });
      } else {
        navigate(getRedirectRouteForUser(currentUser));
      }
      return;
    }

    if (route.page === 'account') {
      if (!currentUser) {
        navigate({ page: 'login' });
      } else if (currentUser.role !== 'customer') {
        navigate(getRedirectRouteForUser(currentUser));
      }
      return;
    }

    if (route.page === 'vendor-portal') {
      if (!currentUser) {
        navigate({ page: 'login' });
      } else if (
        currentUser.role !== 'vendor' ||
        currentUser.status !== 'approved' ||
        !currentUser.approvedVendorId
      ) {
        navigate(getRedirectRouteForUser(currentUser));
      }
      return;
    }

    if (route.page === 'rider-dashboard') {
      if (!currentUser) {
        navigate({ page: 'login' });
      } else if (currentUser.role !== 'rider' || currentUser.status !== 'approved') {
        navigate(getRedirectRouteForUser(currentUser));
      }
      return;
    }

    if (route.page === 'application-status') {
      if (!currentUser) {
        navigate({ page: 'login' });
      } else if (currentUser.role !== 'vendor' && currentUser.role !== 'rider') {
        navigate(getRedirectRouteForUser(currentUser));
      }
      return;
    }

    if (route.page === 'admin') {
      if (!currentUser || currentUser.role !== 'admin') {
        navigate({ page: 'admin-login' });
      }
    }
  }, [currentUser, getRedirectRouteForUser, navigate, route.page]);

  const handleSearchSubmit = useCallback(
    (q: string) => {
      navigate({ page: 'vendors', category: 'all', query: q.trim() || undefined });
    },
    [navigate]
  );

  const handleSearchChange = useCallback(
    (q: string) => {
      setSearchQuery(q);
      if (route.page === 'vendors') {
        const updatedRoute: AppRoute = {
          ...route,
          query: q.trim() || undefined,
        };
        setRoute(updatedRoute);
        const nextHash = buildHashFromRoute(updatedRoute);
        if (window.location.hash !== nextHash) {
          window.history.replaceState(null, '', nextHash);
        }
      }
    },
    [route]
  );

  const hideMobileCartBar =
    route.page === 'checkout' ||
    route.page === 'become-vendor' ||
    route.page === 'become-rider' ||
    route.page === 'vendor-portal' ||
    route.page === 'admin' ||
    route.page === 'admin-login' ||
    route.page === 'login' ||
    route.page === 'register-customer' ||
    route.page === 'register-vendor' ||
    route.page === 'register-rider' ||
    route.page === 'forgot-password' ||
    route.page === 'reset-password' ||
    route.page === 'verify-email' ||
    route.page === 'account' ||
    route.page === 'rider-dashboard' ||
    route.page === 'application-status' ||
    route.page === 'restricted';

  const showMobileCartBar = totalItemsCount > 0 && !hideMobileCartBar;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F9F8F5] text-[#18181B] ${
        showMobileCartBar ? 'pb-16 md:pb-0' : ''
      }`}
    >
      <Navbar
        currentRoute={route}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchSubmit={handleSearchSubmit}
        onNavigate={navigate}
      />

      <main className="flex-1">
        {route.page === 'home' && (
          <HomePage
            onNavigate={navigate}
            onInspectProduct={(product, vendor) => setInspectedProduct({ product, vendor })}
          />
        )}

        {route.page === 'vendors' && (
          <VendorsPage
            initialCategory={route.category ?? 'all'}
            initialFilter={route.filter}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            onNavigate={navigate}
            onInspectProduct={(product, vendor) => setInspectedProduct({ product, vendor })}
          />
        )}

        {route.page === 'vendor' && (
          <VendorStorefrontPage
            key={route.slug}
            slug={route.slug}
            onNavigate={navigate}
            onInspectProduct={(product, vendor) => setInspectedProduct({ product, vendor })}
          />
        )}

        {route.page === 'checkout' && <CheckoutPage onNavigate={navigate} />}

        {route.page === 'my-orders' && <MyOrdersPage onNavigate={navigate} />}

        {route.page === 'become-vendor' && <BecomeVendorPage onNavigate={navigate} />}

        {route.page === 'become-rider' && <BecomeRiderPage onNavigate={navigate} />}

        {route.page === 'vendor-portal' && <VendorPortalPage onNavigate={navigate} />}

        {route.page === 'admin' && <AdminApplicationsPage onNavigate={navigate} />}

        {route.page === 'admin-login' && <AdminLoginPage onNavigate={navigate} />}

        {route.page === 'login' && <LoginPage onNavigate={navigate} />}

        {route.page === 'register-customer' && (
          <RegisterPage role="customer" onNavigate={navigate} />
        )}

        {route.page === 'register-vendor' && <RegisterPage role="vendor" onNavigate={navigate} />}

        {route.page === 'register-rider' && <RegisterPage role="rider" onNavigate={navigate} />}

        {route.page === 'forgot-password' && <ForgotPasswordPage onNavigate={navigate} />}

        {route.page === 'reset-password' && (
          <ResetPasswordPage
            initialEmail={route.email}
            initialToken={route.token}
            onNavigate={navigate}
          />
        )}

        {route.page === 'verify-email' && (
          <VerifyEmailPage initialEmail={route.email} onNavigate={navigate} />
        )}

        {route.page === 'account' && <CustomerDashboardPage onNavigate={navigate} />}

        {route.page === 'rider-dashboard' && <RiderDashboardPage onNavigate={navigate} />}

        {route.page === 'application-status' && <ApplicationStatusPage onNavigate={navigate} />}

        {route.page === 'restricted' && <RestrictedAccessPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />

      <MobileCartBar hidden={hideMobileCartBar} />

      <CartFeedbackToast />

      <CartDrawer
        onCheckout={() => navigate({ page: 'checkout' })}
        onBrowseVendors={() => navigate({ page: 'vendors', category: 'all' })}
        onNavigateVendor={(slug) => navigate({ page: 'vendor', slug })}
      />

      <ProductModal
        product={inspectedProduct?.product ?? null}
        vendor={inspectedProduct?.vendor ?? null}
        onClose={() => setInspectedProduct(null)}
        onNavigateVendor={(slug) => navigate({ page: 'vendor', slug })}
      />

      <LocationModal />

      <VendorConflictModal onGoToCheckout={() => navigate({ page: 'checkout' })} />
    </div>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <MarketplaceProvider>
          <CartProvider>
            <MarketplaceShell />
          </CartProvider>
        </MarketplaceProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}
