import React, { useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Lock,
  LogOut,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Store,
  Tag,
  User,
  Users,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  AdminCustomersSection,
  AdminRidersSection,
  AdminVendorsSection,
} from '@/src/components/admin/AdminPeopleAndStores';
import {
  AdminOrdersSection,
  AdminPromosAndCategoriesSection,
} from '@/src/components/admin/AdminOrdersAndPromos';
import {
  AdminOverviewSection,
  AdminSectionKey,
} from '@/src/components/admin/AdminOverviewSection';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import {
  AppRoute,
  RiderApplication,
  UserRole,
  Vendor,
  VendorApplication,
} from '@/src/types/marketplace';

interface AdminApplicationsPageProps {
  onNavigate: (route: AppRoute) => void;
}

type RoleFilter = 'all' | UserRole;

export function AdminApplicationsPage({ onNavigate }: AdminApplicationsPageProps) {
  const { authMode, currentUser, accounts, adminUpdateAccountStatus, logout } = useAuth();
  const {
    applications,
    riderApplications,
    vendors,
    products,
    categories,
    promotions,
    orders,
    approveApplication,
    rejectApplication,
    adminToggleVendorSuspension,
    approveRiderApplication,
    rejectRiderApplication,
    adminToggleRiderActiveStatus,
    assignRiderToOrder,
    adminCancelOrder,
    createPromotion,
    togglePromotionActive,
    deletePromotion,
    createCategory,
    updateCategory,
    resetDemoStoreData,
  } = useMarketplace();

  const [section, setSection] = useState<AdminSectionKey>('overview');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [accountSearch, setAccountSearch] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    vendorSlug?: string;
    isError?: boolean;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const pendingVendorApps = useMemo(
    () => applications.filter((a) => a.status === 'pending').length,
    [applications]
  );

  const pendingRiderApps = useMemo(
    () => riderApplications.filter((r) => r.status === 'pending').length,
    [riderApplications]
  );

  const readyForDispatchCount = useMemo(
    () => orders.filter((o) => o.status === 'Ready for Pickup').length,
    [orders]
  );

  const customerCount = useMemo(
    () => accounts.filter((a) => a.role === 'customer').length,
    [accounts]
  );

  const activePromoCount = useMemo(
    () => promotions.filter((p) => p.active).length,
    [promotions]
  );

  const availableApprovedRiders = useMemo(
    () =>
      riderApplications.filter(
        (r) =>
          r.status === 'approved' &&
          r.isAvailable &&
          accounts.some((a) => a.id === r.accountId && a.role === 'rider' && a.status === 'approved')
      ),
    [accounts, riderApplications]
  );

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (q) {
        const hay = `${acc.fullName} ${acc.email} ${acc.phone} ${acc.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [accountSearch, accounts, roleFilter]);

  if (!currentUser || currentUser.role !== 'admin' || currentUser.status === 'suspended') {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-stone-900 text-white flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              Protected Administration Area
            </p>
            <h1 className="font-display text-3xl font-semibold text-stone-900">
              Administrator Sign-In Required
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              This console is restricted to verified platform administrators. Customers, vendors,
              and riders do not have access to marketplace moderation, payouts, or category tools.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin-login' })}
              className="h-11 px-5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800"
            >
              Go to Administrator Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="h-11 px-5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50"
            >
              Return to Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleApproveVendor = (app: VendorApplication, note?: string) => {
    const approvedVendor = approveApplication(app.id, note);
    if (approvedVendor) {
      setFeedbackBanner({
        message: `"${approvedVendor.name}" approved, added to live discovery, and owner account unlocked.`,
        vendorSlug: approvedVendor.slug,
      });
    }
  };

  const handleRejectVendor = (app: VendorApplication, note?: string) => {
    rejectApplication(app.id, note);
    setFeedbackBanner({
      message: `Vendor application ${app.id} ("${app.businessName}") marked as rejected.`,
    });
  };

  const handleToggleVendorSuspension = (vendor: Vendor) => {
    const nextSuspend = !vendor.isSuspended;
    const res = adminToggleVendorSuspension(vendor.id, nextSuspend);
    if (!res.ok) {
      setFeedbackBanner({ message: res.error ?? 'Could not update vendor status.', isError: true });
      return;
    }
    setFeedbackBanner({
      message: nextSuspend
        ? `"${vendor.name}" has been suspended from customer discovery and checkout.`
        : `"${vendor.name}" has been reactivated and restored to customer discovery.`,
      vendorSlug: nextSuspend ? undefined : vendor.slug,
    });
  };

  const handleApproveRider = (app: RiderApplication, note?: string) => {
    const res = approveRiderApplication(app.id, note);
    if (res.ok) {
      setFeedbackBanner({
        message: `Rider ${app.fullName} (${app.id}) approved for marketplace deliveries.`,
      });
    } else {
      setFeedbackBanner({ message: res.error ?? 'Could not approve rider.', isError: true });
    }
  };

  const handleRejectRider = (app: RiderApplication, note?: string) => {
    const res = rejectRiderApplication(app.id, note);
    if (res.ok) {
      setFeedbackBanner({
        message: `Rider application ${app.id} (${app.fullName}) rejected.`,
      });
    } else {
      setFeedbackBanner({ message: res.error ?? 'Could not reject rider.', isError: true });
    }
  };

  const handleToggleRiderActive = (riderAccountId: string, currentlyActive: boolean) => {
    const res = adminToggleRiderActiveStatus(riderAccountId, !currentlyActive);
    if (!res.ok) {
      setFeedbackBanner({ message: res.error ?? 'Could not update rider status.', isError: true });
      return;
    }
    setFeedbackBanner({
      message: currentlyActive
        ? 'Rider deactivated and taken offline from dispatch.'
        : 'Rider activated and eligible to accept deliveries.',
    });
  };

  const handleAssignRider = (orderId: string, riderAccountId: string) => {
    if (!riderAccountId) {
      setFeedbackBanner({ message: 'Select an online approved rider first.', isError: true });
      return;
    }
    const res = assignRiderToOrder(orderId, riderAccountId);
    if (res.ok) {
      const riderName =
        availableApprovedRiders.find((r) => r.accountId === riderAccountId)?.fullName ?? 'rider';
      setFeedbackBanner({
        message: `Assigned order ${orderId} to ${riderName}. Awaiting rider acceptance.`,
      });
    } else {
      setFeedbackBanner({ message: res.error ?? 'Could not assign rider.', isError: true });
    }
  };

  const handleAdminCancelOrder = (orderId: string, reason?: string) => {
    const res = adminCancelOrder(orderId, reason);
    if (res.ok) {
      setFeedbackBanner({
        message: `Order ${orderId} was cancelled by administrator.`,
      });
    } else {
      setFeedbackBanner({ message: res.error ?? 'Could not cancel order.', isError: true });
    }
  };

  const handleToggleSuspend = (accountId: string, currentlySuspended: boolean, role: UserRole) => {
    const nextStatus = currentlySuspended
      ? role === 'customer' || role === 'admin'
        ? 'active'
        : 'approved'
      : 'suspended';
    const res = adminUpdateAccountStatus(accountId, nextStatus);
    if (!res.ok) {
      setFeedbackBanner({
        message: res.error ?? 'Could not update account status.',
        isError: true,
      });
      return;
    }
    setFeedbackBanner({
      message: currentlySuspended
        ? `Account reactivated (${nextStatus}).`
        : 'Account suspended. Access is now restricted across login and protected routes.',
    });
  };

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'admin-login' });
  };

  const navItems: {
    id: AdminSectionKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    highlightBadge?: boolean;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      id: 'vendors',
      label: 'Vendors & Apps',
      icon: Store,
      badge: pendingVendorApps > 0 ? `${pendingVendorApps} pending` : vendors.length,
      highlightBadge: pendingVendorApps > 0,
    },
    {
      id: 'riders',
      label: 'Riders & Fleet',
      icon: Bike,
      badge: pendingRiderApps > 0 ? `${pendingRiderApps} pending` : riderApplications.length,
      highlightBadge: pendingRiderApps > 0,
    },
    {
      id: 'orders',
      label: 'Orders & Dispatch',
      icon: ClipboardList,
      badge: readyForDispatchCount > 0 ? `${readyForDispatchCount} ready` : orders.length,
      highlightBadge: readyForDispatchCount > 0,
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: User,
      badge: customerCount,
    },
    {
      id: 'promotions',
      label: 'Promos & Categories',
      icon: Tag,
      badge: activePromoCount > 0 ? `${activePromoCount} active` : categories.length,
    },
    {
      id: 'accounts',
      label: 'All Accounts',
      icon: Users,
      badge: accounts.length,
    },
  ];

  const activeNavMeta = navItems.find((n) => n.id === section);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
      {/* Console Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
            Platform Administration · {currentUser.email}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
            MarketHub Admin Console
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 max-w-2xl">
            Monitor real platform activity, approve vendor &amp; rider onboarding, manage orders,
            moderate accounts, and configure promo codes and categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-10 px-3.5 rounded-xl border border-stone-300 bg-stone-50 text-stone-700 text-xs font-medium hover:bg-stone-100 transition-colors inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Store Additions
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-xl px-2.5 py-1">
              <span className="text-xs font-medium text-red-900">Clear demo data?</span>
              <button
                type="button"
                onClick={() => {
                  resetDemoStoreData();
                  setConfirmReset(false);
                  setFeedbackBanner({
                    message:
                      'Reset custom vendor/rider applications, promo codes, custom categories, and overrides. Original 8 seed stores and 50 products preserved.',
                  });
                }}
                className="px-2 py-1 rounded-lg bg-red-700 text-white text-xs font-semibold"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded-lg text-xs text-stone-700 hover:bg-white"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Explicit Demonstration Authentication & Persistence Notice */}
      <div
        role="note"
        className="rounded-2xl border border-stone-300 bg-[#FAF9F6] px-4 py-3 flex items-start gap-3 text-xs text-stone-700"
      >
        <ShieldAlert className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-stone-900">Demonstration Environment Notice:</strong>{' '}
          {authMode === 'demo'
            ? 'This admin console, role selection, session state, and marketplace data use browser localStorage strictly for demonstration purposes and do not provide production server-side authentication or security.'
            : 'Marketplace state overrides and demonstration controls in this workspace persist in browser localStorage for prototype demonstration and are not a substitute for production server-side RBAC enforcement.'}
        </p>
      </div>

      {/* Desktop-First Sidebar + Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside
          aria-label="Administrator navigation"
          className="lg:col-span-3 lg:sticky lg:top-20 bg-white rounded-2xl border border-stone-200 p-2.5"
        >
          <p className="hidden lg:block px-3 pt-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Management Modules
          </p>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`shrink-0 lg:w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#14532D] text-white'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : item.highlightBadge
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              {activeNavMeta?.label ?? 'Overview'}
            </h2>
          </div>

          {feedbackBanner && (
            <div
              role="status"
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                feedbackBanner.isError
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : 'border-emerald-200 bg-emerald-50 text-[#14532D]'
              }`}
            >
              <div className="flex items-center gap-2.5 text-sm font-medium">
                {feedbackBanner.isError ? (
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{feedbackBanner.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {feedbackBanner.vendorSlug && (
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'vendor', slug: feedbackBanner.vendorSlug! })}
                    className="h-9 px-3.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Live Storefront
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setFeedbackBanner(null)}
                  aria-label="Dismiss notification"
                  className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {section === 'overview' && (
            <AdminOverviewSection
              accounts={accounts}
              vendors={vendors}
              categories={categories}
              applications={applications}
              riderApplications={riderApplications}
              orders={orders}
              onSelectSection={setSection}
            />
          )}

          {section === 'vendors' && (
            <AdminVendorsSection
              vendors={vendors}
              products={products}
              orders={orders}
              categories={categories}
              applications={applications}
              onApproveApplication={handleApproveVendor}
              onRejectApplication={handleRejectVendor}
              onToggleVendorSuspension={handleToggleVendorSuspension}
              onNavigate={onNavigate}
            />
          )}

          {section === 'riders' && (
            <AdminRidersSection
              accounts={accounts}
              riderApplications={riderApplications}
              orders={orders}
              onApproveRider={handleApproveRider}
              onRejectRider={handleRejectRider}
              onToggleRiderActive={handleToggleRiderActive}
            />
          )}

          {section === 'orders' && (
            <AdminOrdersSection
              orders={orders}
              availableApprovedRiders={availableApprovedRiders}
              onAssignRider={handleAssignRider}
              onCancelOrder={handleAdminCancelOrder}
            />
          )}

          {section === 'customers' && (
            <AdminCustomersSection
              accounts={accounts}
              orders={orders}
              onToggleSuspend={handleToggleSuspend}
            />
          )}

          {section === 'promotions' && (
            <AdminPromosAndCategoriesSection
              promotions={promotions}
              categories={categories}
              onCreatePromotion={(input) => {
                const res = createPromotion(input);
                if (res.ok && res.promotion) {
                  setFeedbackBanner({
                    message: `Promo code "${res.promotion.code}" created and ${
                      res.promotion.active ? 'activated' : 'saved as inactive'
                    }.`,
                  });
                }
                return res;
              }}
              onTogglePromotionActive={(promoId) => {
                const res = togglePromotionActive(promoId);
                if (res.ok) {
                  setFeedbackBanner({ message: 'Promotion active status updated.' });
                } else {
                  setFeedbackBanner({
                    message: res.error ?? 'Could not update promotion.',
                    isError: true,
                  });
                }
              }}
              onDeletePromotion={(promoId) => {
                const res = deletePromotion(promoId);
                if (res.ok) {
                  setFeedbackBanner({ message: 'Promotion code deleted.' });
                }
              }}
              onCreateCategory={(input) => {
                const res = createCategory(input);
                if (res.ok && res.category) {
                  setFeedbackBanner({
                    message: `Category "${res.category.name}" added to marketplace.`,
                  });
                }
                return res;
              }}
              onUpdateCategory={(categoryId, updates) => {
                const res = updateCategory(categoryId, updates);
                if (res.ok) {
                  setFeedbackBanner({ message: 'Marketplace category updated.' });
                } else {
                  setFeedbackBanner({
                    message: res.error ?? 'Could not update category.',
                    isError: true,
                  });
                }
              }}
            />
          )}

          {section === 'accounts' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={accountSearch}
                    onChange={(e) => setAccountSearch(e.target.value)}
                    placeholder="Search all accounts..."
                    aria-label="Search accounts"
                    className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#14532D]"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${accounts.length})` },
                      { id: 'customer', label: 'Customers' },
                      { id: 'vendor', label: 'Vendors' },
                      { id: 'rider', label: 'Riders' },
                      { id: 'admin', label: 'Admins' },
                    ] as { id: RoleFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRoleFilter(tab.id)}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold border ${
                        roleFilter === tab.id
                          ? 'bg-[#14532D] text-white border-[#14532D]'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-sm">
                      {filteredAccounts.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-sm text-stone-500">
                            No accounts match your filter.
                          </td>
                        </tr>
                      ) : (
                        filteredAccounts.map((acc) => {
                          const isSelf = acc.id === currentUser.id;
                          const isSuspended = acc.status === 'suspended';
                          return (
                            <tr key={acc.id} className="hover:bg-[#FAF9F6]">
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-stone-900">
                                  {acc.fullName}{' '}
                                  {isSelf && (
                                    <span className="text-[11px] font-semibold text-[#14532D]">
                                      (You)
                                    </span>
                                  )}
                                </p>
                                <p className="text-xs text-stone-500">
                                  {acc.email} {acc.phone ? `· ${acc.phone}` : ''}
                                </p>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2 py-0.5 rounded bg-stone-100 border border-stone-200 text-stone-800 text-[11px] font-semibold uppercase">
                                  {acc.role}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                    isSuspended
                                      ? 'bg-red-50 border-red-200 text-red-800'
                                      : acc.status === 'pending'
                                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                                        : 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                                  }`}
                                >
                                  {acc.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleSuspend(acc.id, isSuspended, acc.role)
                                    }
                                    className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border ${
                                      isSuspended
                                        ? 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
                                        : 'bg-white border-red-300 text-red-700 hover:bg-red-50'
                                    }`}
                                  >
                                    {isSuspended ? (
                                      <>
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        Reactivate
                                      </>
                                    ) : (
                                      <>
                                        <ShieldBan className="w-3.5 h-3.5" />
                                        Suspend
                                      </>
                                    )}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
