import React, { useMemo } from 'react';
import {
  ArrowRight,
  Ban,
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  AuthAccount,
  CategoryInfo,
  Order,
  RiderApplication,
  Vendor,
  VendorApplication,
} from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

export type AdminSectionKey =
  | 'overview'
  | 'vendors'
  | 'riders'
  | 'orders'
  | 'customers'
  | 'promotions'
  | 'accounts';

interface AdminOverviewSectionProps {
  accounts: AuthAccount[];
  vendors: Vendor[];
  categories: CategoryInfo[];
  applications: VendorApplication[];
  riderApplications: RiderApplication[];
  orders: Order[];
  onSelectSection: (section: AdminSectionKey) => void;
}

export function AdminOverviewSection({
  accounts,
  vendors,
  categories,
  applications,
  riderApplications,
  orders,
  onSelectSection,
}: AdminOverviewSectionProps) {
  const metrics = useMemo(() => {
    const totalCustomers = accounts.filter((a) => a.role === 'customer').length;
    const totalVendors = vendors.length;
    const suspendedVendors = vendors.filter((v) => v.isSuspended).length;

    const riderAccountIds = new Set(
      accounts.filter((a) => a.role === 'rider').map((a) => a.id)
    );
    riderApplications.forEach((r) => riderAccountIds.add(r.accountId));
    const totalRiders = riderAccountIds.size;

    const totalOrders = orders.length;
    const pendingVendorApps = applications.filter((a) => a.status === 'pending').length;
    const pendingRiderApps = riderApplications.filter((r) => r.status === 'pending').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length;
    const rejectedOrders = orders.filter((o) => o.status === 'Rejected').length;
    const readyForDispatch = orders.filter((o) => o.status === 'Ready for Pickup').length;

    // Platform revenue calculated exclusively from real recorded non-cancelled, non-rejected orders
    const validRevenueOrders = orders.filter(
      (o) => o.status !== 'Cancelled' && o.status !== 'Rejected'
    );
    const demoPlatformRevenue = validRevenueOrders.reduce((sum, o) => sum + o.total, 0);
    const deliveredRevenue = orders
      .filter((o) => o.status === 'Delivered')
      .reduce((sum, o) => sum + o.total, 0);

    const activeOrdersCount = totalOrders - completedOrders - cancelledOrders - rejectedOrders;

    return {
      totalCustomers,
      totalVendors,
      suspendedVendors,
      totalRiders,
      totalOrders,
      pendingVendorApps,
      pendingRiderApps,
      completedOrders,
      cancelledOrders,
      rejectedOrders,
      activeOrdersCount,
      readyForDispatch,
      demoPlatformRevenue,
      deliveredRevenue,
    };
  }, [accounts, applications, orders, riderApplications, vendors]);

  // SVG Donut Breakdown of Order Lifecycle from Real Orders
  const orderDistribution = useMemo(() => {
    const groups = [
      {
        label: 'Completed (Delivered)',
        count: metrics.completedOrders,
        color: '#14532D',
      },
      {
        label: 'Active / In Progress',
        count: metrics.activeOrdersCount,
        color: '#D97706',
      },
      {
        label: 'Cancelled',
        count: metrics.cancelledOrders,
        color: '#57534E',
      },
      {
        label: 'Rejected',
        count: metrics.rejectedOrders,
        color: '#B91C1C',
      },
    ];

    const total = metrics.totalOrders;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulativeFraction = 0;

    const segments = groups.map((g) => {
      const fraction = total > 0 ? g.count / total : 0;
      const dashLength = fraction * circumference;
      const dashOffset = -cumulativeFraction * circumference;
      cumulativeFraction += fraction;
      return {
        ...g,
        percentage: total > 0 ? Math.round((g.count / total) * 100) : 0,
        dashArray: `${dashLength} ${circumference}`,
        dashOffset,
      };
    });

    return { total, radius, circumference, segments };
  }, [metrics]);

  // Category Revenue Breakdown from Real Orders & Vendors
  const categoryBreakdown = useMemo(() => {
    const vendorMap = new Map(vendors.map((v) => [v.id, v]));
    const totals = new Map<string, { name: string; revenue: number; orderCount: number }>();

    for (const cat of categories) {
      totals.set(cat.id, { name: cat.name, revenue: 0, orderCount: 0 });
    }

    for (const order of orders) {
      if (order.status === 'Cancelled' || order.status === 'Rejected') continue;
      const vendor = vendorMap.get(order.vendorId);
      const catId = vendor?.categoryId ?? 'other';
      const catName =
        categories.find((c) => c.id === catId)?.name ?? vendor?.categoryLabel ?? 'Other';
      const existing = totals.get(catId) ?? { name: catName, revenue: 0, orderCount: 0 };
      existing.revenue += order.total;
      existing.orderCount += 1;
      totals.set(catId, existing);
    }

    const rows = Array.from(totals.entries())
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.revenue - a.revenue || b.orderCount - a.orderCount);
    const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));
    return { rows, maxRevenue };
  }, [categories, orders, vendors]);

  // Top Stores by Real Orders
  const topVendors = useMemo(() => {
    const counts = new Map<string, { name: string; orderCount: number; revenue: number }>();
    for (const order of orders) {
      if (order.status === 'Cancelled' || order.status === 'Rejected') continue;
      const existing = counts.get(order.vendorId) ?? {
        name: order.vendor.name,
        orderCount: 0,
        revenue: 0,
      };
      existing.orderCount += 1;
      existing.revenue += order.total;
      counts.set(order.vendorId, existing);
    }
    return Array.from(counts.entries())
      .map(([id, stats]) => ({ id, ...stats }))
      .sort((a, b) => b.revenue - a.revenue || b.orderCount - a.orderCount)
      .slice(0, 5);
  }, [orders]);

  return (
    <div className="space-y-6">
      {/* Actionable Attention Strip */}
      {(metrics.pendingVendorApps > 0 ||
        metrics.pendingRiderApps > 0 ||
        metrics.readyForDispatch > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-amber-950">
            <Clock className="w-4 h-4 text-amber-800 shrink-0" />
            <span>
              Pending queue:{' '}
              <strong className="tabular-nums">{metrics.pendingVendorApps}</strong> vendor apps ·{' '}
              <strong className="tabular-nums">{metrics.pendingRiderApps}</strong> rider apps ·{' '}
              <strong className="tabular-nums">{metrics.readyForDispatch}</strong> orders ready for
              dispatch
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {metrics.pendingVendorApps > 0 && (
              <button
                type="button"
                onClick={() => onSelectSection('vendors')}
                className="h-8 px-3 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:bg-amber-950 inline-flex items-center gap-1"
              >
                Review Vendors
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {metrics.pendingRiderApps > 0 && (
              <button
                type="button"
                onClick={() => onSelectSection('riders')}
                className="h-8 px-3 rounded-lg bg-white border border-amber-300 text-amber-950 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
              >
                Review Riders
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {metrics.readyForDispatch > 0 && (
              <button
                type="button"
                onClick={() => onSelectSection('orders')}
                className="h-8 px-3 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1"
              >
                Assign Riders
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 9 KPI Overview Cards computed strictly from real application state */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Total Customers</p>
            <p className="mt-1 font-display text-3xl font-semibold text-stone-900 tabular-nums">
              {metrics.totalCustomers}
            </p>
            <p className="mt-1 text-xs text-stone-500">Registered customer accounts</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Total Vendors</p>
            <p className="mt-1 font-display text-3xl font-semibold text-stone-900 tabular-nums">
              {metrics.totalVendors}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              {metrics.totalVendors - metrics.suspendedVendors} active · {metrics.suspendedVendors}{' '}
              suspended
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Total Riders</p>
            <p className="mt-1 font-display text-3xl font-semibold text-stone-900 tabular-nums">
              {metrics.totalRiders}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              {riderApplications.filter((r) => r.status === 'approved' && r.isAvailable).length}{' '}
              approved &amp; online
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Total Orders</p>
            <p className="mt-1 font-display text-3xl font-semibold text-stone-900 tabular-nums">
              {metrics.totalOrders}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              {metrics.activeOrdersCount} currently active
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Pending Vendor Applications</p>
            <p className="mt-1 font-display text-3xl font-semibold text-amber-800 tabular-nums">
              {metrics.pendingVendorApps}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              Out of {applications.length} total submissions
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Pending Rider Applications</p>
            <p className="mt-1 font-display text-3xl font-semibold text-amber-800 tabular-nums">
              {metrics.pendingRiderApps}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              Out of {riderApplications.length} rider submissions
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Completed Orders</p>
            <p className="mt-1 font-display text-3xl font-semibold text-[#14532D] tabular-nums">
              {metrics.completedOrders}
            </p>
            <p className="mt-1 text-xs text-stone-500">Marked as Delivered</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-stone-500">Cancelled Orders</p>
            <p className="mt-1 font-display text-3xl font-semibold text-stone-900 tabular-nums">
              {metrics.cancelledOrders}
            </p>
            <p className="mt-1 text-xs text-stone-500 tabular-nums">
              +{metrics.rejectedOrders} rejected by stores
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
            <Ban className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#14532D] text-white rounded-2xl border border-[#14532D] p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-100">
              Demonstration Platform Revenue
            </p>
            <p className="mt-1 font-display text-3xl font-semibold text-white tabular-nums">
              {formatNaira(metrics.demoPlatformRevenue)}
            </p>
            <p className="mt-1 text-xs text-emerald-200 tabular-nums">
              Delivered: {formatNaira(metrics.deliveredRevenue)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Data Visualization Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order Status Distribution SVG Donut + Breakdown */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Order Lifecycle Distribution
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Live status split across {orderDistribution.total} recorded orders
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="66"
                  cy="66"
                  r={orderDistribution.radius}
                  fill="none"
                  stroke="#E7E5E4"
                  strokeWidth="16"
                />
                {orderDistribution.total > 0 &&
                  orderDistribution.segments.map((seg) =>
                    seg.count > 0 ? (
                      <circle
                        key={seg.label}
                        cx="66"
                        cy="66"
                        r={orderDistribution.radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="16"
                        strokeDasharray={seg.dashArray}
                        strokeDashoffset={seg.dashOffset}
                      />
                    ) : null
                  )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-semibold text-stone-900 tabular-nums">
                  {orderDistribution.total}
                </span>
                <span className="text-[11px] text-stone-500">Orders</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {orderDistribution.segments.map((seg) => (
                <div key={seg.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2 font-medium text-stone-700">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.label}
                    </span>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {seg.count} ({seg.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${seg.percentage}%`,
                        backgroundColor: seg.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Revenue by Category Horizontal Bar Chart */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Revenue by Category
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Calculated from non-cancelled customer orders per store category
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectSection('orders')}
              className="text-xs font-semibold text-[#14532D] hover:underline shrink-0"
            >
              Inspect Orders →
            </button>
          </div>

          <div className="space-y-3">
            {categoryBreakdown.rows.map((row) => {
              const barPct =
                row.revenue > 0
                  ? Math.max(6, Math.round((row.revenue / categoryBreakdown.maxRevenue) * 100))
                  : 0;
              return (
                <div key={row.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-800">
                      {row.name}{' '}
                      <span className="text-stone-500 font-normal tabular-nums">
                        ({row.orderCount} {row.orderCount === 1 ? 'order' : 'orders'})
                      </span>
                    </span>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {formatNaira(row.revenue)}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#14532D] transition-all"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {topVendors.length > 0 && (
            <div className="pt-4 border-t border-stone-100">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2.5">
                Top Stores by Recorded Volume
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {topVendors.map((v) => (
                  <div
                    key={v.id}
                    className="px-3 py-2 rounded-xl bg-[#FAF9F6] border border-stone-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-stone-900 truncate">{v.name}</span>
                    <span className="font-semibold text-[#14532D] tabular-nums shrink-0">
                      {formatNaira(v.revenue)} ({v.orderCount})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
