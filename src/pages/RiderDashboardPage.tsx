import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  DollarSign,
  LogOut,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Power,
  ShieldAlert,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import { OrderLifecycleTracker, OrderStatusBadge } from '@/src/components/OrderStatusBadge';
import { SimulatedDeliveryMap } from '@/src/components/SimulatedDeliveryMap';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute, Order, OrderStatus } from '@/src/types/marketplace';
import { formatNaira } from '@/src/utils/formatters';

interface RiderDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

type RiderTab = 'requests' | 'active' | 'history';

const ACTIVE_RIDER_STATUSES = new Set<OrderStatus>([
  'Accepted',
  'Arrived at Pickup',
  'Picked Up',
  'On the Way',
]);

export function RiderDashboardPage({ onNavigate }: RiderDashboardPageProps) {
  const { currentUser, logout } = useAuth();
  const {
    orders,
    riderApplications,
    setRiderAvailability,
    respondToAssignedOrderByRider,
    updateDeliveryStatusByRider,
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<RiderTab>('requests');
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const riderProfile = useMemo(() => {
    if (!currentUser) return null;
    return riderApplications.find((r) => r.accountId === currentUser.id) ?? null;
  }, [riderApplications, currentUser]);

  // Strict Rider Restriction: only surface deliveries explicitly assigned to this rider account
  const myAssignedRequests = useMemo(
    () =>
      orders.filter(
        (o) =>
          currentUser &&
          o.assignedRiderId === currentUser.id &&
          o.status === 'Assigned'
      ),
    [orders, currentUser]
  );

  const myActiveDeliveries = useMemo(
    () =>
      orders.filter(
        (o) =>
          currentUser &&
          o.assignedRiderId === currentUser.id &&
          ACTIVE_RIDER_STATUSES.has(o.status)
      ),
    [orders, currentUser]
  );

  const myCompletedDeliveries = useMemo(
    () =>
      orders.filter(
        (o) =>
          currentUser &&
          o.assignedRiderId === currentUser.id &&
          o.status === 'Delivered'
      ),
    [orders, currentUser]
  );

  const earningsSummary = useMemo(() => {
    const totalEarnings = myCompletedDeliveries.reduce((sum, o) => sum + o.deliveryFee, 0);
    const pendingActiveFees = myActiveDeliveries.reduce((sum, o) => sum + o.deliveryFee, 0);
    const avgPerDelivery =
      myCompletedDeliveries.length > 0
        ? Math.round(totalEarnings / myCompletedDeliveries.length)
        : 0;
    return {
      totalEarnings,
      pendingActiveFees,
      avgPerDelivery,
      completedCount: myCompletedDeliveries.length,
    };
  }, [myActiveDeliveries, myCompletedDeliveries]);

  if (!currentUser || currentUser.role !== 'rider' || currentUser.status !== 'approved') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-amber-700 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          Approved Rider Access Required
        </h1>
        <p className="text-sm text-stone-600">
          Only verified and administrator-approved delivery riders may access assigned delivery
          requests and route controls.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                currentUser?.role === 'rider' ? { page: 'application-status' } : { page: 'login' }
              )
            }
            className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold"
          >
            {currentUser?.role === 'rider' ? 'View Application Status' : 'Rider Sign In'}
          </button>
        </div>
      </div>
    );
  }

  const isAvailable = riderProfile ? riderProfile.isAvailable : true;

  const handleToggleAvailability = () => {
    const next = !isAvailable;
    const res = setRiderAvailability(next);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: next
          ? 'You are now Online and eligible to receive new delivery assignments from Admin.'
          : 'You are now Offline and hidden from new rider assignments.',
      });
    } else {
      setFeedback({ type: 'error', text: res.error ?? 'Could not update availability.' });
    }
  };

  const handleAssignmentDecision = (order: Order, decision: 'accept' | 'reject') => {
    const res = respondToAssignedOrderByRider(order.id, decision, rejectNotes[order.id]);
    if (res.ok) {
      if (decision === 'accept') {
        setFeedback({
          type: 'success',
          text: `Accepted delivery request ${order.id}. Head to ${order.vendor.name} for pickup.`,
        });
        setActiveTab('active');
      } else {
        setFeedback({
          type: 'success',
          text: `Declined assignment ${order.id}. Order returned to Ready for Pickup for reassignment.`,
        });
      }
    } else {
      setFeedback({ type: 'error', text: res.error ?? 'Unable to process decision.' });
    }
  };

  const handleDeliveryStep = (
    order: Order,
    next: 'Arrived at Pickup' | 'Picked Up' | 'On the Way' | 'Delivered'
  ) => {
    const res = updateDeliveryStatusByRider(order.id, next);
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: `Order ${order.id} updated to "${next}".`,
      });
      if (next === 'Delivered') {
        setActiveTab('history');
      }
    } else {
      setFeedback({ type: 'error', text: res.error ?? 'Unable to update delivery status.' });
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'login' });
  };

  const displayedOrders =
    activeTab === 'requests'
      ? myAssignedRequests
      : activeTab === 'active'
        ? myActiveDeliveries
        : myCompletedDeliveries;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      {/* Rider Profile & Availability Header */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {riderProfile?.profilePicture ? (
              <img
                src={riderProfile.profilePicture}
                alt={currentUser.fullName}
                className="w-16 h-16 rounded-full object-cover border-2 border-[#14532D] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-[#14532D] text-white flex items-center justify-center shrink-0">
                <Bike className="w-7 h-7" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                  Verified Rider Dispatch
                </p>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${
                    isAvailable
                      ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
                      : 'bg-stone-100 border-stone-300 text-stone-700'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isAvailable ? 'bg-[#15803D]' : 'bg-stone-500'
                    }`}
                  />
                  {isAvailable ? 'Online · Available' : 'Offline · Unavailable'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mt-0.5">
                {currentUser.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                {riderProfile
                  ? `${riderProfile.vehicleType.toUpperCase()} · Reg ${riderProfile.plateNumber} · Zone: ${riderProfile.area}`
                  : currentUser.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleAvailability}
              aria-pressed={isAvailable}
              className={`h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border transition-colors ${
                isAvailable
                  ? 'bg-[#14532D] text-white border-[#14532D] hover:bg-[#114224]'
                  : 'bg-stone-900 text-white border-stone-900 hover:bg-stone-800'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              {isAvailable ? 'Go Offline' : 'Go Online (Available)'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        {/* Profile Quick Facts */}
        {riderProfile && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-stone-100 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
              <p className="text-stone-500">Contact</p>
              <p className="font-semibold text-stone-900 mt-0.5">{riderProfile.phone}</p>
              <p className="text-stone-600 truncate">{riderProfile.email}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
              <p className="text-stone-500">Base Address</p>
              <p className="font-semibold text-stone-900 mt-0.5 truncate">
                {riderProfile.address || riderProfile.area}
              </p>
              <p className="text-stone-600">Zone: {riderProfile.area}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
              <p className="text-stone-500">Availability Schedule</p>
              <p className="font-semibold text-stone-900 mt-0.5">
                {riderProfile.availabilityHours}
              </p>
              <p className="text-stone-600">ID: {riderProfile.id}</p>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9F6] border border-stone-200">
              <p className="text-stone-500">Emergency Contact</p>
              <p className="font-semibold text-stone-900 mt-0.5">
                {riderProfile.emergencyContact}
              </p>
              <p className="text-stone-600">Scoped Rider Access Active</p>
            </div>
          </div>
        )}
      </div>

      {/* Stats + Demonstration Earnings Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Assigned Requests</p>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums mt-1">
            {myAssignedRequests.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">Awaiting your accept / reject</p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Active Deliveries</p>
          <p className="text-2xl font-semibold text-[#14532D] tabular-nums mt-1">
            {myActiveDeliveries.length}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            In transit ({formatNaira(earningsSummary.pendingActiveFees)} fees)
          </p>
        </div>
        <div className="bg-white rounded-xl border border-stone-200 p-4">
          <p className="text-xs text-stone-500">Completed Deliveries</p>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums mt-1">
            {earningsSummary.completedCount}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Avg fee {formatNaira(earningsSummary.avgPerDelivery)} / trip
          </p>
        </div>
        <div className="bg-[#14532D] text-white rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-emerald-100">Demo Earnings Summary</p>
            <DollarSign className="w-4 h-4 text-emerald-200" />
          </div>
          <p className="text-2xl font-semibold tabular-nums mt-1">
            {formatNaira(earningsSummary.totalEarnings)}
          </p>
          <p className="text-[11px] text-emerald-200 mt-1">
            Simulated from delivery fees (no payment integration)
          </p>
        </div>
      </div>

      {/* Rider Scope Guard Notice */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 flex items-start gap-3 text-xs text-stone-600">
        <ShieldAlert className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Rider access is strictly scoped to orders assigned to your account by an administrator.
          Riders cannot edit product prices, customer orders, or vendor store profiles.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center gap-2.5 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#14532D]'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'requests', label: `Delivery Requests (${myAssignedRequests.length})` },
            { id: 'active', label: `Active Delivery (${myActiveDeliveries.length})` },
            { id: 'history', label: `Delivery History (${myCompletedDeliveries.length})` },
          ] as { id: RiderTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`h-10 px-4 rounded-xl text-xs font-semibold transition-colors border ${
              activeTab === tab.id
                ? 'bg-[#14532D] text-white border-[#14532D]'
                : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {displayedOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 py-14 px-6 text-center space-y-2">
          <ClipboardList className="w-9 h-9 text-stone-400 mx-auto" />
          <h2 className="font-display text-xl font-semibold text-stone-900">
            {activeTab === 'requests'
              ? 'No pending delivery assignments'
              : activeTab === 'active'
                ? 'No active deliveries in progress'
                : 'No completed deliveries yet'}
          </h2>
          <p className="text-sm text-stone-600 max-w-md mx-auto">
            {activeTab === 'requests'
              ? isAvailable
                ? 'When a vendor marks an order Ready for Pickup and an administrator assigns it to you, it will appear here to accept or reject.'
                : 'Switch your availability toggle to Online above so administrators can assign Ready for Pickup orders to you.'
              : activeTab === 'active'
                ? 'Accept an assigned delivery request to unlock route tracking and status controls.'
                : 'Completed deliveries and your simulated delivery fee earnings appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {displayedOrders.map((order) => {
            const vendorPickupAddress = order.vendor.businessAddress
              ? `${order.vendor.businessAddress}, ${order.vendor.area}`
              : order.vendor.area;

            return (
              <article
                key={order.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-5 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-stone-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 tabular-nums">
                        {order.id}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-stone-900 mt-1">
                      {order.vendor.name} → {order.customer.fullName}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5 inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      Updated {new Date(order.updatedAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <p className="text-xs text-stone-500">Order Total / Simulated Rider Fee</p>
                    <p className="text-lg font-semibold text-stone-900 tabular-nums">
                      {formatNaira(order.total)}{' '}
                      <span className="text-xs font-semibold text-[#14532D]">
                        (Fee {formatNaira(order.deliveryFee)})
                      </span>
                    </p>
                  </div>
                </div>

                {/* Delivery Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                    <p className="font-semibold text-stone-500 uppercase tracking-wider inline-flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#14532D]" />
                      Vendor Pickup Address
                    </p>
                    <p className="text-sm font-semibold text-stone-900">{order.vendor.name}</p>
                    <p className="text-stone-700 leading-relaxed">{vendorPickupAddress}</p>
                    {order.vendor.phone && (
                      <p className="text-stone-600 inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {order.vendor.phone}
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                    <p className="font-semibold text-stone-500 uppercase tracking-wider inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
                      Customer Drop-off &amp; Instructions
                    </p>
                    <p className="text-sm font-semibold text-stone-900">{order.customer.fullName}</p>
                    <a
                      href={`tel:${order.customer.phone.replace(/\s+/g, '')}`}
                      className="text-[#14532D] font-semibold inline-flex items-center gap-1 hover:underline"
                    >
                      <Phone className="w-3 h-3" />
                      {order.customer.phone}
                    </a>
                    <p className="text-stone-700 leading-relaxed">{order.deliveryAddress}</p>
                    <p className="text-stone-600 pt-0.5">
                      <strong>Instructions:</strong>{' '}
                      {order.customer.deliveryInstructions?.trim() || 'No special delivery instructions.'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-1.5">
                    <p className="font-semibold text-stone-500 uppercase tracking-wider">
                      Order Summary (Read-Only)
                    </p>
                    <ul className="space-y-1 text-stone-700">
                      {order.items.map((item) => (
                        <li key={item.productId} className="flex justify-between gap-2">
                          <span>
                            <strong className="tabular-nums">{item.quantity}x</strong> {item.name} (
                            {item.unitLabel})
                          </span>
                          <span className="tabular-nums font-medium">
                            {formatNaira(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2 border-t border-stone-200 flex justify-between font-semibold text-stone-900">
                      <span>Delivery Fee</span>
                      <span className="tabular-nums text-[#14532D]">
                        {formatNaira(order.deliveryFee)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Order Progress Bar */}
                <OrderLifecycleTracker
                  status={order.status}
                  hasAssignedRider={Boolean(order.assignedRiderId)}
                />

                {/* Simulated Delivery Route Map on Active & Assigned orders */}
                {(ACTIVE_RIDER_STATUSES.has(order.status) || order.status === 'Assigned') && (
                  <SimulatedDeliveryMap
                    order={order}
                    allowSimulatedNudge={order.status === 'On the Way'}
                  />
                )}

                {/* Workflow Actions */}
                {order.status === 'Assigned' && (
                  <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <input
                      type="text"
                      value={rejectNotes[order.id] ?? ''}
                      onChange={(e) =>
                        setRejectNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      placeholder="Optional note or decline reason..."
                      aria-label={`Note for order ${order.id}`}
                      className="flex-1 h-10 px-3 rounded-xl border border-stone-300 text-xs bg-white focus:outline-none focus:border-[#14532D]"
                    />
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAssignmentDecision(order, 'reject')}
                        className="h-10 px-4 rounded-xl border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Request
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAssignmentDecision(order, 'accept')}
                        className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Accept Delivery
                      </button>
                    </div>
                  </div>
                )}

                {order.status === 'Accepted' && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeliveryStep(order, 'Arrived at Pickup')}
                      className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                    >
                      <Store className="w-4 h-4" />
                      Mark Arrived at Pickup
                    </button>
                  </div>
                )}

                {order.status === 'Arrived at Pickup' && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeliveryStep(order, 'Picked Up')}
                      className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                    >
                      <PackageCheck className="w-4 h-4" />
                      Mark Picked Up
                    </button>
                  </div>
                )}

                {order.status === 'Picked Up' && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeliveryStep(order, 'On the Way')}
                      className="h-10 px-5 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                    >
                      <Navigation className="w-4 h-4" />
                      Mark On the Way
                    </button>
                  </div>
                )}

                {order.status === 'On the Way' && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeliveryStep(order, 'Delivered')}
                      className="h-10 px-5 rounded-xl bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 inline-flex items-center gap-1.5"
                    >
                      <Truck className="w-4 h-4" />
                      Confirm Delivered
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
