import React, { useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Search,
  ShieldBan,
  ShieldCheck,
  Store,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import {
  AppRoute,
  AuthAccount,
  CategoryInfo,
  Order,
  Product,
  RiderApplication,
  RiderApplicationStatus,
  Vendor,
  VendorApplication,
  VendorApplicationStatus,
} from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';
import { TERMINAL_ORDER_STATUSES } from '@/src/utils/orders';
import { formatDisplayWhatsAppNumber } from '@/src/utils/whatsapp';

interface AdminVendorsSectionProps {
  vendors: Vendor[];
  products: Product[];
  orders: Order[];
  categories: CategoryInfo[];
  applications: VendorApplication[];
  onApproveApplication: (app: VendorApplication, note?: string) => void;
  onRejectApplication: (app: VendorApplication, note?: string) => void;
  onToggleVendorSuspension: (vendor: Vendor) => void;
  onNavigate: (route: AppRoute) => void;
}

export function AdminVendorsSection({
  vendors,
  products,
  orders,
  categories,
  applications,
  onApproveApplication,
  onRejectApplication,
  onToggleVendorSuspension,
  onNavigate,
}: AdminVendorsSectionProps) {
  const [subTab, setSubTab] = useState<'directory' | 'applications'>(
    applications.some((a) => a.status === 'pending') ? 'applications' : 'directory'
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [appFilter, setAppFilter] = useState<'all' | VendorApplicationStatus>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);

  const productCountByVendor = useMemo(() => {
    const map = new Map<string, number>();
    products.forEach((p) => map.set(p.vendorId, (map.get(p.vendorId) ?? 0) + 1));
    return map;
  }, [products]);

  const orderCountByVendor = useMemo(() => {
    const map = new Map<string, number>();
    orders.forEach((o) => map.set(o.vendorId, (map.get(o.vendorId) ?? 0) + 1));
    return map;
  }, [orders]);

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (categoryFilter !== 'all' && v.categoryId !== categoryFilter) return false;
      if (statusFilter === 'active' && v.isSuspended) return false;
      if (statusFilter === 'suspended' && !v.isSuspended) return false;
      if (q) {
        const hay = `${v.name} ${v.area} ${v.categoryLabel} ${v.ownerName ?? ''} ${v.email ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, search, statusFilter, vendors]);

  const filteredApps = useMemo(
    () => (appFilter === 'all' ? applications : applications.filter((a) => a.status === appFilter)),
    [appFilter, applications]
  );

  const selectedVendor = useMemo(
    () => (selectedVendorId ? vendors.find((v) => v.id === selectedVendorId) ?? null : null),
    [selectedVendorId, vendors]
  );

  const selectedVendorProducts = useMemo(
    () => (selectedVendor ? products.filter((p) => p.vendorId === selectedVendor.id) : []),
    [products, selectedVendor]
  );

  const selectedVendorOrders = useMemo(
    () => (selectedVendor ? orders.filter((o) => o.vendorId === selectedVendor.id) : []),
    [orders, selectedVendor]
  );

  const pendingCount = applications.filter((a) => a.status === 'pending').length;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-stone-200/70">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors ${
              subTab === 'directory'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            All Vendors ({vendors.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('applications')}
            className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              subTab === 'applications'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            <span>Vendor Applications ({applications.length})</span>
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                {pendingCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === 'directory' ? (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendors by store name, area, owner..."
                aria-label="Search vendors"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#14532D]"
              />
            </div>

            <select
              aria-label="Filter vendors by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-medium bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter vendors by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
              className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-medium bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          </div>

          {/* Vendors Table */}
          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-4">Store</th>
                    <th className="py-3 px-4">Category &amp; Area</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Products</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredVendors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-stone-500">
                        No vendors match your search criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredVendors.map((vendor) => {
                      const isSelected = selectedVendorId === vendor.id;
                      return (
                        <tr
                          key={vendor.id}
                          className={`hover:bg-[#FAF9F6] transition-colors ${
                            isSelected ? 'bg-emerald-50/50' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <div
                                className="w-9 h-9 rounded-lg text-white font-display text-xs font-semibold flex items-center justify-center shrink-0"
                                style={{ backgroundColor: vendor.accentColor }}
                              >
                                {vendor.logoInitials}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-stone-900 truncate">
                                  {vendor.name}
                                </p>
                                <p className="text-xs text-stone-500 truncate">
                                  {vendor.isOpen ? 'Store Open' : 'Store Closed'} ·{' '}
                                  {vendor.openingHours}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-stone-800 text-xs">
                              {vendor.categoryLabel}
                            </p>
                            <p className="text-xs text-stone-500">{vendor.area}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                                vendor.isSuspended
                                  ? 'bg-red-50 border-red-200 text-red-800'
                                  : 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                              }`}
                            >
                              {vendor.isSuspended ? 'Suspended' : 'Active'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-800">
                            {productCountByVendor.get(vendor.id) ?? 0}
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-800">
                            {orderCountByVendor.get(vendor.id) ?? 0}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedVendorId(isSelected ? null : vendor.id)
                                }
                                className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50"
                              >
                                {isSelected ? 'Close Panel' : 'Inspect'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleVendorSuspension(vendor)}
                                className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 ${
                                  vendor.isSuspended
                                    ? 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
                                    : 'bg-white border-red-300 text-red-700 hover:bg-red-50'
                                }`}
                              >
                                {vendor.isSuspended ? (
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
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vendor Detail Panel */}
          {selectedVendor && (
            <section
              aria-label="Vendor inspection panel"
              className="bg-white rounded-2xl border border-stone-200 p-6 space-y-6 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl font-semibold text-stone-900">
                      {selectedVendor.name}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded border text-xs font-semibold ${
                        selectedVendor.isSuspended
                          ? 'bg-red-50 border-red-200 text-red-800'
                          : 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                      }`}
                    >
                      {selectedVendor.isSuspended ? 'Suspended' : 'Active Listing'}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 mt-1">
                    {selectedVendor.categoryLabel} · {selectedVendor.area} · WhatsApp{' '}
                    {formatDisplayWhatsAppNumber(selectedVendor.whatsappNumber)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'vendor', slug: selectedVendor.slug })}
                    className="h-9 px-3.5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Storefront
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedVendorId(null)}
                    aria-label="Close vendor detail panel"
                    className="w-9 h-9 rounded-xl border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Vendor Products */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#14532D]" />
                    Store Products ({selectedVendorProducts.length})
                  </h4>
                  {selectedVendorProducts.length === 0 ? (
                    <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      This vendor has not added any products yet.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
                      {selectedVendorProducts.map((p) => (
                        <div
                          key={p.id}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 truncate">{p.name}</p>
                            <p className="text-stone-500">
                              {p.category} · {p.unitLabel}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-semibold text-stone-900 tabular-nums">
                              {formatNaira(p.price)}
                            </p>
                            <p className={p.available ? 'text-[#14532D]' : 'text-red-700'}>
                              {p.available ? 'In stock' : 'Unavailable'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Vendor Order History */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-stone-900">
                    Vendor Order History ({selectedVendorOrders.length})
                  </h4>
                  {selectedVendorOrders.length === 0 ? (
                    <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      No orders have been placed with {selectedVendor.name} yet.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
                      {selectedVendorOrders.map((o) => (
                        <div
                          key={o.id}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-stone-900 tabular-nums">
                                {o.id}
                              </span>
                              <OrderStatusBadge status={o.status} />
                            </div>
                            <p className="text-stone-600 truncate">
                              {o.customer.fullName} · {new Date(o.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                            {formatNaira(o.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `All (${applications.length})` },
                {
                  id: 'pending',
                  label: `Pending (${applications.filter((a) => a.status === 'pending').length})`,
                },
                {
                  id: 'approved',
                  label: `Approved (${applications.filter((a) => a.status === 'approved').length})`,
                },
                {
                  id: 'rejected',
                  label: `Rejected (${applications.filter((a) => a.status === 'rejected').length})`,
                },
              ] as { id: 'all' | VendorApplicationStatus; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppFilter(tab.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold border ${
                  appFilter === tab.id
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredApps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 py-14 px-6 text-center space-y-2">
              <Store className="w-9 h-9 text-stone-400 mx-auto" />
              <h2 className="font-display text-xl font-semibold text-stone-900">
                No vendor applications in this view
              </h2>
              <p className="text-sm text-stone-600 max-w-md mx-auto">
                New merchant business applications submitted by registered Vendor accounts appear here
                for review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApps.map((app) => {
                const categoryName =
                  categories.find((c) => c.id === app.categoryId)?.name ?? app.categoryId;
                const liveVendor = app.approvedVendorId
                  ? vendors.find((v) => v.id === app.approvedVendorId)
                  : undefined;

                return (
                  <article
                    key={app.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-stone-100 pb-4">
                      <div className="flex items-start gap-4 min-w-0">
                        {app.logoOrCoverImage ? (
                          <img
                            src={app.logoOrCoverImage}
                            alt={app.businessName}
                            className="w-16 h-16 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
                            <Store className="w-6 h-6" />
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-xl font-semibold text-stone-900">
                              {app.businessName}
                            </h2>
                            {app.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                                <Clock className="w-3.5 h-3.5" />
                                Pending
                              </span>
                            )}
                            {app.status === 'approved' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#14532D] text-xs font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approved
                              </span>
                            )}
                            {app.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-semibold">
                                <XCircle className="w-3.5 h-3.5" />
                                Rejected
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-stone-500">
                            {app.id} · {categoryName} · Submitted{' '}
                            {new Date(app.submittedAt).toLocaleString()}
                          </p>
                          <p className="text-sm text-stone-700 leading-relaxed pt-1">
                            {app.description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs text-stone-700">
                      <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
                        <User className="w-4 h-4 text-stone-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-stone-500">Owner</p>
                          <p className="font-semibold text-stone-900 truncate">{app.ownerName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
                        <Mail className="w-4 h-4 text-stone-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-stone-500">Email &amp; Phone</p>
                          <p className="font-semibold text-stone-900 truncate">{app.email}</p>
                          <p className="text-stone-600 truncate inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {app.phone}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
                        <MessageSquare className="w-4 h-4 text-[#14532D] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-stone-500">WhatsApp Orders</p>
                          <p className="font-semibold text-stone-900 tabular-nums truncate">
                            {formatDisplayWhatsAppNumber(app.whatsappNumber)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-[#FAF9F6] border border-stone-200 rounded-xl p-3">
                        <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-stone-500">Location &amp; Hours</p>
                          <p className="font-semibold text-stone-900 truncate">
                            {app.businessAddress}, {app.area}
                          </p>
                          <p className="text-stone-600 truncate">
                            {app.openingHours} · Fee {formatNaira(app.deliveryFee)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
                      <input
                        type="text"
                        value={notesById[app.id] ?? app.reviewNote ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Optional admin review note..."
                        aria-label={`Review note for ${app.businessName}`}
                        className="flex-1 h-10 px-3 rounded-xl border border-stone-300 text-xs bg-white focus:outline-none focus:border-[#14532D]"
                      />
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {app.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => onApproveApplication(app, notesById[app.id])}
                            className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve &amp; Publish
                          </button>
                        )}
                        {app.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => onRejectApplication(app, notesById[app.id])}
                            className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        )}
                        {app.status === 'approved' && liveVendor && (
                          <button
                            type="button"
                            onClick={() => onNavigate({ page: 'vendor', slug: liveVendor.slug })}
                            className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Storefront
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface AdminRidersSectionProps {
  accounts: AuthAccount[];
  riderApplications: RiderApplication[];
  orders: Order[];
  onApproveRider: (app: RiderApplication, note?: string) => void;
  onRejectRider: (app: RiderApplication, note?: string) => void;
  onToggleRiderActive: (riderAccountId: string, currentlyActive: boolean) => void;
}

export function AdminRidersSection({
  accounts,
  riderApplications,
  orders,
  onApproveRider,
  onRejectRider,
  onToggleRiderActive,
}: AdminRidersSectionProps) {
  const [subTab, setSubTab] = useState<'fleet' | 'applications'>(
    riderApplications.some((r) => r.status === 'pending') ? 'applications' : 'fleet'
  );
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState<'all' | RiderApplicationStatus>('all');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [selectedRiderAccountId, setSelectedRiderAccountId] = useState<string | null>(null);

  const accountById = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  const filteredFleet = useMemo(() => {
    const q = search.trim().toLowerCase();
    return riderApplications.filter((r) => {
      if (!q) return true;
      return `${r.fullName} ${r.email} ${r.area} ${r.plateNumber} ${r.vehicleType}`
        .toLowerCase()
        .includes(q);
    });
  }, [riderApplications, search]);

  const filteredApps = useMemo(
    () =>
      appFilter === 'all'
        ? riderApplications
        : riderApplications.filter((r) => r.status === appFilter),
    [appFilter, riderApplications]
  );

  const selectedRider = useMemo(
    () =>
      selectedRiderAccountId
        ? riderApplications.find((r) => r.accountId === selectedRiderAccountId) ?? null
        : null,
    [riderApplications, selectedRiderAccountId]
  );

  const selectedRiderAssigned = useMemo(() => {
    if (!selectedRider) return [];
    return orders.filter(
      (o) =>
        o.assignedRiderId === selectedRider.accountId && !TERMINAL_ORDER_STATUSES.has(o.status)
    );
  }, [orders, selectedRider]);

  const selectedRiderCompleted = useMemo(() => {
    if (!selectedRider) return [];
    return orders.filter(
      (o) => o.assignedRiderId === selectedRider.accountId && o.status === 'Delivered'
    );
  }, [orders, selectedRider]);

  const pendingCount = riderApplications.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-5">
      <div className="inline-flex p-1 rounded-xl bg-stone-200/70">
        <button
          type="button"
          onClick={() => setSubTab('fleet')}
          className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors ${
            subTab === 'fleet'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          Rider Profiles ({riderApplications.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('applications')}
          className={`h-9 px-4 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            subTab === 'applications'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-700 hover:text-stone-900'
          }`}
        >
          <span>Rider Applications ({riderApplications.length})</span>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {subTab === 'fleet' ? (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search riders by name, plate, vehicle, area..."
                aria-label="Search riders"
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#14532D]"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-4">Rider</th>
                    <th className="py-3 px-4">Vehicle &amp; Zone</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right">Assigned</th>
                    <th className="py-3 px-4 text-right">Completed</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredFleet.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-stone-500">
                        No rider profiles found.
                      </td>
                    </tr>
                  ) : (
                    filteredFleet.map((rider) => {
                      const acc = accountById.get(rider.accountId);
                      const isAccountActive = acc ? acc.status === 'approved' : rider.status === 'approved';
                      const assignedCount = orders.filter(
                        (o) =>
                          o.assignedRiderId === rider.accountId &&
                          !TERMINAL_ORDER_STATUSES.has(o.status)
                      ).length;
                      const completedCount = orders.filter(
                        (o) => o.assignedRiderId === rider.accountId && o.status === 'Delivered'
                      ).length;
                      const isSelected = selectedRiderAccountId === rider.accountId;

                      return (
                        <tr
                          key={rider.id}
                          className={`hover:bg-[#FAF9F6] ${isSelected ? 'bg-emerald-50/50' : ''}`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {rider.profilePicture ? (
                                <img
                                  src={rider.profilePicture}
                                  alt={rider.fullName}
                                  className="w-9 h-9 rounded-full object-cover border border-stone-200 shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
                                  <User className="w-4 h-4" />
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-stone-900">{rider.fullName}</p>
                                <p className="text-xs text-stone-500">{rider.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <p className="font-semibold text-stone-800 uppercase">
                              {rider.vehicleType} · {rider.plateNumber}
                            </p>
                            <p className="text-stone-500">{rider.area}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                  acc?.status === 'suspended'
                                    ? 'bg-red-50 border-red-200 text-red-800'
                                    : rider.status === 'approved'
                                      ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                                      : rider.status === 'rejected'
                                        ? 'bg-red-50 border-red-200 text-red-800'
                                        : 'bg-amber-50 border-amber-200 text-amber-900'
                                }`}
                              >
                                {acc?.status === 'suspended' ? 'Deactivated' : rider.status}
                              </span>
                              {rider.status === 'approved' && acc?.status !== 'suspended' && (
                                <span className="text-[11px] text-stone-600">
                                  · {rider.isAvailable ? 'Online' : 'Offline'}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-900">
                            {assignedCount}
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-900">
                            {completedCount}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedRiderAccountId(isSelected ? null : rider.accountId)
                                }
                                className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50"
                              >
                                {isSelected ? 'Close Panel' : 'Profile'}
                              </button>
                              {rider.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleRiderActive(rider.accountId, isAccountActive)
                                  }
                                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold ${
                                    isAccountActive
                                      ? 'bg-white border-red-300 text-red-700 hover:bg-red-50'
                                      : 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
                                  }`}
                                >
                                  {isAccountActive ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedRider && (
            <section
              aria-label="Rider profile and deliveries panel"
              className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
                <div className="flex items-center gap-3.5">
                  {selectedRider.profilePicture ? (
                    <img
                      src={selectedRider.profilePicture}
                      alt={selectedRider.fullName}
                      className="w-12 h-12 rounded-full object-cover border border-stone-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                  <div>
                    <h3 className="font-display text-2xl font-semibold text-stone-900">
                      {selectedRider.fullName}
                    </h3>
                    <p className="text-xs text-stone-600">
                      {selectedRider.vehicleType.toUpperCase()} ({selectedRider.plateNumber}) ·
                      Zone: {selectedRider.area} · {selectedRider.availabilityHours}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRiderAccountId(null)}
                  aria-label="Close rider detail panel"
                  className="w-9 h-9 rounded-xl border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200">
                  <p className="text-stone-500">Contact &amp; Address</p>
                  <p className="font-semibold text-stone-900 mt-0.5">{selectedRider.email}</p>
                  <p className="text-stone-700">{selectedRider.phone}</p>
                  <p className="text-stone-600 mt-0.5">{selectedRider.address}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200">
                  <p className="text-stone-500">Emergency Contact</p>
                  <p className="font-semibold text-stone-900 mt-0.5">
                    {selectedRider.emergencyContact}
                  </p>
                  <p className="text-stone-600">
                    ID Ref: {selectedRider.governmentIdRef || 'Not supplied'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-stone-200">
                  <p className="text-stone-500">Delivery Totals</p>
                  <p className="font-semibold text-stone-900 mt-0.5 tabular-nums">
                    {selectedRiderAssigned.length} assigned · {selectedRiderCompleted.length}{' '}
                    completed
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h4 className="text-sm font-semibold text-stone-900">
                    Assigned Active Deliveries ({selectedRiderAssigned.length})
                  </h4>
                  {selectedRiderAssigned.length === 0 ? (
                    <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      No active deliveries currently assigned to {selectedRider.fullName}.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl">
                      {selectedRiderAssigned.map((o) => (
                        <div key={o.id} className="p-3 text-xs flex justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-stone-900">{o.id}</span>
                              <OrderStatusBadge status={o.status} />
                            </div>
                            <p className="text-stone-600 mt-0.5">
                              {o.vendor.name} → {o.deliveryAddress}
                            </p>
                          </div>
                          <span className="font-semibold tabular-nums">{formatNaira(o.total)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-sm font-semibold text-stone-900">
                    Completed Deliveries ({selectedRiderCompleted.length})
                  </h4>
                  {selectedRiderCompleted.length === 0 ? (
                    <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      No completed deliveries recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl">
                      {selectedRiderCompleted.map((o) => (
                        <div key={o.id} className="p-3 text-xs flex justify-between gap-3">
                          <div>
                            <span className="font-semibold text-stone-900">{o.id}</span>
                            <p className="text-stone-600">
                              {o.vendor.name} → {o.customer.fullName}
                            </p>
                          </div>
                          <span className="font-semibold text-[#14532D] tabular-nums">
                            {formatNaira(o.total)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `All (${riderApplications.length})` },
                {
                  id: 'pending',
                  label: `Pending (${riderApplications.filter((a) => a.status === 'pending').length})`,
                },
                {
                  id: 'approved',
                  label: `Approved (${riderApplications.filter((a) => a.status === 'approved').length})`,
                },
                {
                  id: 'rejected',
                  label: `Rejected (${riderApplications.filter((a) => a.status === 'rejected').length})`,
                },
              ] as { id: 'all' | RiderApplicationStatus; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppFilter(tab.id)}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold border ${
                  appFilter === tab.id
                    ? 'bg-[#14532D] text-white border-[#14532D]'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filteredApps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 py-14 px-6 text-center space-y-2">
              <Bike className="w-9 h-9 text-stone-400 mx-auto" />
              <h2 className="font-display text-xl font-semibold text-stone-900">
                No rider applications in this view
              </h2>
              <p className="text-sm text-stone-600 max-w-md mx-auto">
                Riders who register and submit verification documents appear here for approval.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredApps.map((app) => (
                <article
                  key={app.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
                    <div className="flex items-start gap-3.5">
                      {app.profilePicture ? (
                        <img
                          src={app.profilePicture}
                          alt={app.fullName}
                          className="w-12 h-12 rounded-full object-cover border border-stone-200 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
                          <User className="w-5 h-5" />
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-semibold text-stone-900">
                            {app.fullName}
                          </h2>
                          <span
                            className={`px-2.5 py-0.5 rounded-md border text-xs font-semibold ${
                              app.status === 'approved'
                                ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                                : app.status === 'rejected'
                                  ? 'bg-red-50 border-red-200 text-red-800'
                                  : 'bg-amber-50 border-amber-200 text-amber-900'
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {app.id} · {app.vehicleType.toUpperCase()} ({app.plateNumber}) · Zone:{' '}
                          {app.area}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      <p className="text-stone-500">Contact &amp; Address</p>
                      <p className="font-semibold text-stone-900">{app.email}</p>
                      <p className="text-stone-600">{app.phone}</p>
                      {app.address && <p className="text-stone-600 mt-0.5">{app.address}</p>}
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      <p className="text-stone-500">Verification &amp; Emergency</p>
                      <p className="font-semibold text-stone-900">
                        ID: {app.governmentIdRef || 'Not supplied'}
                      </p>
                      <p className="text-stone-600">Emergency: {app.emergencyContact}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
                      <p className="text-stone-500">Schedule &amp; Zone</p>
                      <p className="font-semibold text-stone-900">{app.availabilityHours}</p>
                      <p className="text-stone-600">Zone: {app.area}</p>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
                    <input
                      type="text"
                      value={notesById[app.id] ?? app.reviewNote ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      placeholder="Optional rider verification note..."
                      className="flex-1 h-10 px-3 rounded-xl border border-stone-300 text-xs bg-white focus:outline-none focus:border-[#14532D]"
                    />
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {app.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => onApproveRider(app, notesById[app.id])}
                          className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve Rider
                        </button>
                      )}
                      {app.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => onRejectRider(app, notesById[app.id])}
                          className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface AdminCustomersSectionProps {
  accounts: AuthAccount[];
  orders: Order[];
  onToggleSuspend: (accountId: string, currentlySuspended: boolean, role: AuthAccount['role']) => void;
}

export function AdminCustomersSection({
  accounts,
  orders,
  onToggleSuspend,
}: AdminCustomersSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const customers = useMemo(
    () => accounts.filter((a) => a.role === 'customer'),
    [accounts]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter === 'active' && c.status === 'suspended') return false;
      if (statusFilter === 'suspended' && c.status !== 'suspended') return false;
      if (q) {
        const hay = `${c.fullName} ${c.email} ${c.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, search, statusFilter]);

  const getCustomerOrders = (customer: AuthAccount) =>
    orders.filter((o) => o.customerAccountId === customer.id);

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) ?? null : null,
    [customers, selectedCustomerId]
  );

  const selectedCustomerOrders = useMemo(
    () => (selectedCustomer ? getCustomerOrders(selectedCustomer) : []),
    [orders, selectedCustomer]
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            aria-label="Search customers"
            className="w-full h-10 pl-9 pr-3 text-sm bg-[#FAF9F6] border border-stone-300 rounded-xl focus:outline-none focus:bg-white focus:border-[#14532D]"
          />
        </div>
        <select
          aria-label="Filter customers by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
          className="h-10 px-3 rounded-xl border border-stone-300 text-xs font-medium bg-white text-stone-800 focus:outline-none focus:border-[#14532D]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Customers</option>
          <option value="suspended">Suspended Only</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Total Spent</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-stone-500">
                    {customers.length === 0
                      ? 'No customer accounts registered yet.'
                      : 'No customers match your search.'}
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => {
                  const custOrders = getCustomerOrders(customer);
                  const spent = custOrders
                    .filter((o) => o.status !== 'Cancelled' && o.status !== 'Rejected')
                    .reduce((sum, o) => sum + o.total, 0);
                  const isSuspended = customer.status === 'suspended';
                  const isSelected = selectedCustomerId === customer.id;

                  return (
                    <tr
                      key={customer.id}
                      className={`hover:bg-[#FAF9F6] ${isSelected ? 'bg-emerald-50/50' : ''}`}
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-stone-900">{customer.fullName}</p>
                        <p className="text-xs text-stone-500">{customer.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-stone-700">
                        {customer.phone || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            isSuspended
                              ? 'bg-red-50 border-red-200 text-red-800'
                              : 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                          }`}
                        >
                          {customer.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-900">
                        {custOrders.length}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-xs font-semibold text-stone-900">
                        {formatNaira(spent)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCustomerId(isSelected ? null : customer.id)
                            }
                            className="h-8 px-2.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-800 hover:bg-stone-50"
                          >
                            {isSelected ? 'Close' : 'Order History'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleSuspend(customer.id, isSuspended, customer.role)
                            }
                            className={`h-8 px-2.5 rounded-lg border text-xs font-semibold ${
                              isSuspended
                                ? 'bg-emerald-50 border-emerald-300 text-[#14532D] hover:bg-emerald-100'
                                : 'bg-white border-red-300 text-red-700 hover:bg-red-50'
                            }`}
                          >
                            {isSuspended ? 'Reactivate' : 'Suspend'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <section
          aria-label="Customer order history panel"
          className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-stone-900">
                  {selectedCustomer.fullName}
                </h3>
                <p className="text-xs text-stone-600">
                  {selectedCustomer.email} · Joined{' '}
                  {new Date(selectedCustomer.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCustomerId(null)}
              aria-label="Close customer detail panel"
              className="w-9 h-9 rounded-xl border border-stone-200 flex items-center justify-center text-stone-600 hover:bg-stone-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-stone-900">Saved Addresses</h4>
              {!selectedCustomer.savedAddresses || selectedCustomer.savedAddresses.length === 0 ? (
                <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                  No saved addresses on file.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedCustomer.savedAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200 text-xs"
                    >
                      <p className="font-semibold text-stone-900">
                        {addr.label} {addr.isDefault ? '· Default' : ''}
                      </p>
                      <p className="text-stone-600">
                        {addr.streetAddress}, {addr.area}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <h4 className="text-sm font-semibold text-stone-900">
                Customer Order History ({selectedCustomerOrders.length})
              </h4>
              {selectedCustomerOrders.length === 0 ? (
                <p className="text-xs text-stone-500 p-4 rounded-xl bg-[#FAF9F6] border border-stone-200">
                  No orders linked to this customer account yet.
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 border border-stone-200 rounded-xl">
                  {selectedCustomerOrders.map((o) => (
                    <div
                      key={o.id}
                      className="p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-stone-900 tabular-nums">{o.id}</span>
                          <OrderStatusBadge status={o.status} />
                        </div>
                        <p className="text-stone-600">
                          {o.vendor.name} · {new Date(o.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                        {formatNaira(o.total)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
