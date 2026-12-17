import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Edit2,
  Eye,
  EyeOff,
  Heart,
  Lock,
  LogOut,
  MailCheck,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  User,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import { ProductVisual } from '@/src/components/ProductVisual';
import { DELIVERY_LOCATIONS } from '@/src/config/marketplace';
import { useAuth, validatePasswordStrength } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { usePreferences } from '@/src/context/PreferencesContext';
import { AppRoute, SavedAddress } from '@/src/types/marketplace';
import { formatNaira, isValidPhoneNumber } from '@/src/utils/formatters';

interface CustomerDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

type AccountTab = 'overview' | 'addresses' | 'favorites' | 'security';

export function CustomerDashboardPage({ onNavigate }: CustomerDashboardPageProps) {
  const {
    currentUser,
    logout,
    updateCustomerProfile,
    changePassword,
    addSavedAddress,
    updateSavedAddress,
    deleteSavedAddress,
    setDefaultSavedAddress,
    toggleFavoriteVendor,
    toggleFavoriteProduct,
  } = useAuth();
  const { vendors, products, customerOrders } = useMarketplace();
  const { setSelectedLocation, setCustomStreetAddress } = usePreferences();

  const [activeTab, setActiveTab] = useState<AccountTab>('overview');

  // Profile form state
  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [profileNotice, setProfileNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Address form state
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState(DELIVERY_LOCATIONS[0]?.area ?? 'Lekki Phase 1');
  const [addrIsDefault, setAddrIsDefault] = useState(true);
  const [addrNotice, setAddrNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const savedAddresses = currentUser?.savedAddresses ?? [];
  const favoriteVendorIds = currentUser?.favoriteVendorIds ?? [];
  const favoriteProductIds = currentUser?.favoriteProductIds ?? [];

  const favoriteVendors = useMemo(
    () => vendors.filter((v) => favoriteVendorIds.includes(v.id)),
    [vendors, favoriteVendorIds]
  );

  const favoriteProducts = useMemo(() => {
    const vendorMap = new Map(vendors.map((v) => [v.id, v]));
    return products
      .filter((p) => favoriteProductIds.includes(p.id))
      .map((product) => ({
        product,
        vendor: vendorMap.get(product.vendorId),
      }))
      .filter((entry): entry is { product: (typeof products)[number]; vendor: (typeof vendors)[number] } =>
        Boolean(entry.vendor)
      );
  }, [products, vendors, favoriteProductIds]);

  if (!currentUser || currentUser.role !== 'customer') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-stone-400 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          Customer sign-in required
        </h1>
        <p className="text-sm text-stone-600">
          Please sign in with a customer account to manage your profile, saved addresses, orders,
          and favourites.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'login' })}
            className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'register-customer' })}
            className="h-11 px-5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold"
          >
            Create Customer Account
          </button>
        </div>
      </div>
    );
  }

  const syncDefaultAddressToPreferences = (street: string, area: string) => {
    const matched = DELIVERY_LOCATIONS.find((l) => l.area.toLowerCase() === area.toLowerCase());
    if (matched) {
      setSelectedLocation(matched);
    }
    setCustomStreetAddress(street);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    if (!isValidPhoneNumber(phone)) {
      setProfileNotice({ type: 'error', text: 'Enter a valid phone number.' });
      return;
    }
    const res = updateCustomerProfile({ fullName, phone });
    if (!res.ok) {
      setProfileNotice({ type: 'error', text: res.error ?? 'Could not update profile.' });
      return;
    }
    setProfileNotice({ type: 'success', text: 'Profile updated successfully.' });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordNotice(null);
    const pwdError = validatePasswordStrength(newPassword);
    if (pwdError) {
      setPasswordNotice({ type: 'error', text: pwdError });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordNotice({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    const res = await changePassword(currentPassword, newPassword);
    if (!res.ok) {
      setPasswordNotice({ type: 'error', text: res.error ?? 'Unable to update password.' });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordNotice({ type: 'success', text: 'Password updated successfully.' });
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    setAddrNotice(null);
    if (addrLabel.trim().length < 2 || addrStreet.trim().length < 5) {
      setAddrNotice({
        type: 'error',
        text: 'Enter an address label (e.g. Home) and complete street address.',
      });
      return;
    }

    if (editingAddressId) {
      updateSavedAddress(editingAddressId, {
        label: addrLabel,
        streetAddress: addrStreet,
        area: addrArea,
        isDefault: addrIsDefault,
      });
      if (addrIsDefault) {
        syncDefaultAddressToPreferences(addrStreet.trim(), addrArea);
      }
      setEditingAddressId(null);
      setAddrNotice({ type: 'success', text: 'Delivery address updated.' });
    } else {
      addSavedAddress({
        label: addrLabel,
        streetAddress: addrStreet,
        area: addrArea,
        isDefault: addrIsDefault || savedAddresses.length === 0,
      });
      if (addrIsDefault || savedAddresses.length === 0) {
        syncDefaultAddressToPreferences(addrStreet.trim(), addrArea);
      }
      setAddrNotice({ type: 'success', text: 'Delivery address added.' });
    }

    setAddrLabel('Home');
    setAddrStreet('');
    setAddrIsDefault(false);
  };

  const startEditAddress = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddrLabel(addr.label);
    setAddrStreet(addr.streetAddress);
    setAddrArea(addr.area);
    setAddrIsDefault(addr.isDefault);
    setAddrNotice(null);
  };

  const handleMakeDefault = (addr: SavedAddress) => {
    setDefaultSavedAddress(addr.id);
    syncDefaultAddressToPreferences(addr.streetAddress, addr.area);
    setAddrNotice({ type: 'success', text: `"${addr.label}" is now your active delivery address.` });
  };

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'home' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#14532D] text-white font-display text-lg font-semibold flex items-center justify-center shrink-0">
            {currentUser.fullName.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                Customer Dashboard
              </p>
              {currentUser.emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#14532D] text-[11px] font-semibold">
                  <MailCheck className="w-3 h-3" />
                  Email Verified
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'verify-email', email: currentUser.email })}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold hover:bg-amber-100"
                >
                  Verify Email →
                </button>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mt-0.5">
              {currentUser.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
              {currentUser.email} {currentUser.phone ? `· ${currentUser.phone}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
            className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center gap-1.5"
          >
            <Store className="w-3.5 h-3.5" />
            Browse Vendors
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Log Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'overview', label: `Orders & Tracking (${customerOrders.length})`, icon: ClipboardList },
            { id: 'addresses', label: `Saved Addresses (${savedAddresses.length})`, icon: MapPin },
            {
              id: 'favorites',
              label: `Favourites (${favoriteVendors.length + favoriteProducts.length})`,
              icon: Heart,
            },
            { id: 'security', label: 'Profile & Password', icon: User },
          ] as { id: AccountTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 px-4 rounded-xl text-xs font-semibold transition-colors border inline-flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-[#14532D] text-white border-[#14532D]'
                  : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Overview & Order Tracking */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Your Recent Orders &amp; Tracking
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'my-orders' })}
              className="text-xs font-semibold text-[#14532D] hover:underline inline-flex items-center gap-1"
            >
              Open Full My Orders View
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 py-14 px-6 text-center space-y-3">
              <ClipboardList className="w-9 h-9 text-stone-400 mx-auto" />
              <h3 className="font-display text-xl font-semibold text-stone-900">No orders yet</h3>
              <p className="text-sm text-stone-600 max-w-md mx-auto">
                Orders you place while signed in appear here automatically with live fulfillment and
                rider delivery tracking.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
                className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold"
              >
                Explore Marketplace
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {customerOrders.map((order) => (
                <article
                  key={order.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-stone-500 tabular-nums">
                          {order.id}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-stone-900 mt-0.5">
                        {order.vendor.name}
                      </h3>
                      <p className="text-xs text-stone-500">
                        {new Date(order.createdAt).toLocaleString()} · {order.deliveryAddress}
                      </p>
                      {order.assignedRiderName && (
                        <p className="text-xs text-[#14532D] font-medium mt-0.5">
                          Assigned Rider: {order.assignedRiderName}
                        </p>
                      )}
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-lg font-semibold text-stone-900 tabular-nums">
                        {formatNaira(order.total)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'my-orders' })}
                        className="mt-1 text-xs font-semibold text-[#14532D] hover:underline"
                      >
                        Manage / View Receipt →
                      </button>
                    </div>
                  </div>
                  <OrderLifecycleTracker
                    status={order.status}
                    hasAssignedRider={Boolean(order.assignedRiderId)}
                  />
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Saved Delivery Addresses */}
      {activeTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveAddress}
            className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-stone-900">
              {editingAddressId ? 'Edit Delivery Address' : 'Add Delivery Address'}
            </h2>

            <div>
              <label htmlFor="addr-label" className="block text-xs font-medium text-stone-700 mb-1">
                Address Label
              </label>
              <input
                id="addr-label"
                type="text"
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="e.g. Home, Office, Studio"
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div>
              <label htmlFor="addr-area" className="block text-xs font-medium text-stone-700 mb-1">
                Delivery Neighbourhood
              </label>
              <select
                id="addr-area"
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              >
                {DELIVERY_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.area}>
                    {loc.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="addr-street" className="block text-xs font-medium text-stone-700 mb-1">
                Street Address &amp; Landmark
              </label>
              <textarea
                id="addr-street"
                rows={3}
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="House number, street name, estate or landmark..."
                className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={addrIsDefault}
                onChange={(e) => setAddrIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-stone-300 text-[#14532D]"
              />
              <span>Set as default checkout address</span>
            </label>

            {addrNotice && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  addrNotice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {addrNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{addrNotice.text}</span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {editingAddressId ? 'Save Address Changes' : 'Add Address'}
              </button>
              {editingAddressId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddressId(null);
                    setAddrLabel('Home');
                    setAddrStreet('');
                  }}
                  className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-semibold text-stone-700"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {savedAddresses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-2">
                <MapPin className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="font-display text-lg font-semibold text-stone-900">
                  No saved addresses yet
                </p>
                <p className="text-xs text-stone-600">
                  Save home or office delivery addresses for faster checkout.
                </p>
              </div>
            ) : (
              savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`bg-white rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    addr.isDefault ? 'border-[#14532D]' : 'border-stone-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-stone-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[#14532D] text-[11px] font-semibold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-stone-700">{addr.streetAddress}</p>
                    <p className="text-xs text-stone-500">{addr.area}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleMakeDefault(addr)}
                        className="h-9 px-3 rounded-lg border border-stone-300 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditAddress(addr)}
                      aria-label={`Edit ${addr.label}`}
                      className="h-9 w-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-600 hover:bg-stone-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSavedAddress(addr.id)}
                      aria-label={`Delete ${addr.label}`}
                      className="h-9 w-9 rounded-lg border border-stone-300 flex items-center justify-center text-stone-600 hover:text-red-700 hover:border-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Favourites */}
      {activeTab === 'favorites' && (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Favourite Stores ({favoriteVendors.length})
            </h2>
            {favoriteVendors.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-600">
                Tap the heart icon on any vendor card or storefront to save your favourite local stores here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteVendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className="bg-white rounded-xl border border-stone-200 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'vendor', slug: vendor.slug })}
                      className="flex items-center gap-3 text-left min-w-0 flex-1"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <ProductVisual
                          image={vendor.coverImage}
                          illustrationType={vendor.coverIllustration ?? 'produce-crate'}
                          alt={vendor.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-stone-900 truncate">{vendor.name}</p>
                        <p className="text-xs text-stone-500 truncate inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {vendor.ratingText} · {vendor.area}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteVendor(vendor.id)}
                      aria-label={`Remove ${vendor.name} from favourites`}
                      className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <Heart className="w-4 h-4 fill-red-600" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Favourite Products ({favoriteProducts.length})
            </h2>
            {favoriteProducts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-600">
                Bookmark individual dishes and groceries to quickly reorder them later.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteProducts.map(({ product, vendor }) => (
                  <div
                    key={product.id}
                    className="bg-white rounded-xl border border-stone-200 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'vendor', slug: vendor.slug })}
                      className="flex items-center gap-3 text-left min-w-0 flex-1"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-stone-100 shrink-0">
                        <ProductVisual
                          image={product.image}
                          illustrationType={product.illustrationType}
                          alt={product.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-stone-900 truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-stone-500 truncate">
                          {vendor.name} · {formatNaira(product.price)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteProduct(product.id)}
                      aria-label={`Remove ${product.name} from favourites`}
                      className="w-9 h-9 rounded-lg border border-stone-200 flex items-center justify-center text-red-600 hover:bg-red-50 shrink-0"
                    >
                      <Heart className="w-4 h-4 fill-red-600" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 4: Profile & Password */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-stone-900">Edit Profile</h2>

            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-stone-700 mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>

            <div>
              <label htmlFor="prof-email" className="block text-xs font-medium text-stone-700 mb-1">
                Email Address
              </label>
              <input
                id="prof-email"
                type="email"
                disabled
                value={currentUser.email}
                className="w-full h-11 px-3 rounded-xl border border-stone-200 text-sm bg-stone-50 text-stone-500"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-stone-700 mb-1">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>

            {profileNotice && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  profileNotice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {profileNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{profileNotice.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224]"
            >
              Save Profile Changes
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-2xl border border-stone-200 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-stone-900">Change Password</h2>
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                className="text-xs font-medium text-stone-600 hover:text-stone-900 inline-flex items-center gap-1"
              >
                {showPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showPasswords ? 'Hide' : 'Show'}
              </button>
            </div>

            <div>
              <label htmlFor="cur-pwd" className="block text-xs font-medium text-stone-700 mb-1">
                Current Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="cur-pwd"
                  type={showPasswords ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="new-pwd" className="block text-xs font-medium text-stone-700 mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="new-pwd"
                  type={showPasswords ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 8 chars (letter + number)"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="conf-pwd" className="block text-xs font-medium text-stone-700 mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="conf-pwd"
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            {passwordNotice && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  passwordNotice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {passwordNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{passwordNotice.text}</span>
              </div>
            )}

            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
