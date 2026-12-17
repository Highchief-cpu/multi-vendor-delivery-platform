import { useMemo } from 'react';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock,
  LogOut,
  Store,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute } from '@/src/types/marketplace';

interface ApplicationStatusPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function ApplicationStatusPage({ onNavigate }: ApplicationStatusPageProps) {
  const { currentUser, logout } = useAuth();
  const { applications, riderApplications } = useMarketplace();

  const vendorApp = useMemo(() => {
    if (!currentUser || currentUser.role !== 'vendor') return null;
    return (
      applications.find(
        (a) =>
          (currentUser.vendorApplicationId && a.id === currentUser.vendorApplicationId) ||
          a.ownerAccountId === currentUser.id
      ) ?? null
    );
  }, [applications, currentUser]);

  const riderApp = useMemo(() => {
    if (!currentUser || currentUser.role !== 'rider') return null;
    return (
      riderApplications.find(
        (r) =>
          (currentUser.riderApplicationId && r.id === currentUser.riderApplicationId) ||
          r.accountId === currentUser.id
      ) ?? null
    );
  }, [riderApplications, currentUser]);

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'login' });
  };

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Clock className="w-10 h-10 text-stone-400 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900">Sign in required</h1>
        <p className="text-sm text-stone-600">
          Sign in to view your vendor or rider application status.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'login' })}
          className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  if (currentUser.status === 'suspended') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          Account Suspended
        </h1>
        <p className="text-sm text-stone-600">
          Your account has been suspended by a platform administrator.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'restricted' })}
          className="h-11 px-5 rounded-xl bg-stone-900 text-white text-sm font-semibold"
        >
          View Account Notice
        </button>
      </div>
    );
  }

  // Vendor Application Status View
  if (currentUser.role === 'vendor') {
    if (currentUser.status === 'approved' && currentUser.approvedVendorId) {
      return (
        <div className="max-w-xl mx-auto px-4 py-14">
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-5">
            <CheckCircle2 className="w-10 h-10 text-[#14532D] mx-auto" />
            <h1 className="font-display text-3xl font-semibold text-stone-900">
              Your Vendor Store Is Approved
            </h1>
            <p className="text-sm text-stone-600">
              Your storefront is live on MarketHub and your Vendor Dashboard is unlocked.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'vendor-portal' })}
              className="min-h-[44px] px-6 rounded-xl bg-[#14532D] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              Open Vendor Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    if (!vendorApp) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-14">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              <Store className="w-4 h-4" />
              Vendor Onboarding · Step 2 of 2
            </div>
            <h1 className="font-display text-3xl font-semibold text-stone-900">
              Submit your business application
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Your vendor owner account (<strong>{currentUser.email}</strong>) is registered. Complete
              your store details, opening hours, and WhatsApp order number so an administrator can
              review and approve your storefront.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'become-vendor' })}
                className="min-h-[44px] px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] inline-flex items-center gap-2"
              >
                Complete Business Application
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      );
    }

    const isRejected = vendorApp.status === 'rejected' || currentUser.status === 'rejected';
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Vendor Application · {vendorApp.id}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                {vendorApp.businessName}
              </h1>
              <p className="text-xs text-stone-500 mt-1">
                Submitted {new Date(vendorApp.submittedAt).toLocaleString()}
              </p>
            </div>

            {isRejected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-semibold shrink-0">
                <XCircle className="w-4 h-4" />
                Rejected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold shrink-0">
                <Clock className="w-4 h-4" />
                Pending Approval
              </span>
            )}
          </div>

          <div
            className={`p-4 rounded-xl border text-sm leading-relaxed ${
              isRejected
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <p className="font-semibold">
              {isRejected ? 'Application Requires Revision' : 'Under Administrator Review'}
            </p>
            <p className="mt-1 text-xs">
              {isRejected
                ? vendorApp.reviewNote ||
                  'Your application was not approved yet. Review your business details and submit an updated application.'
                : 'Vendor Dashboard access unlocks automatically once an administrator approves your store application.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-2.5">
              {isRejected && (
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'become-vendor' })}
                  className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
                >
                  Submit Updated Application
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50"
              >
                Browse Marketplace
              </button>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-semibold hover:bg-stone-50 inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Rider Application Status View
  if (currentUser.role === 'rider') {
    if (currentUser.status === 'approved') {
      return (
        <div className="max-w-xl mx-auto px-4 py-14">
          <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-5">
            <CheckCircle2 className="w-10 h-10 text-[#14532D] mx-auto" />
            <h1 className="font-display text-3xl font-semibold text-stone-900">
              Rider Account Approved
            </h1>
            <p className="text-sm text-stone-600">
              Your verification is complete. Open the Rider Dashboard to toggle availability and
              manage assigned deliveries.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'rider-dashboard' })}
              className="min-h-[44px] px-6 rounded-xl bg-[#14532D] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              Open Rider Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      );
    }

    if (!riderApp) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-14">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              <Bike className="w-4 h-4" />
              Rider Onboarding · Step 2 of 2
            </div>
            <h1 className="font-display text-3xl font-semibold text-stone-900">
              Complete your Rider Application
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Your rider account (<strong>{currentUser.email}</strong>) is created. Submit your
              profile picture, residential address, vehicle registration, and emergency contact on
              the Become a Rider form for administrator verification.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'become-rider' })}
                className="min-h-[44px] px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] inline-flex items-center gap-2"
              >
                Open Become a Rider Form
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] px-4 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      );
    }

    const isRejected = riderApp.status === 'rejected' || currentUser.status === 'rejected';
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-5">
            <div className="flex items-start gap-3.5">
              {riderApp.profilePicture && (
                <img
                  src={riderApp.profilePicture}
                  alt={riderApp.fullName}
                  className="w-14 h-14 rounded-full object-cover border border-stone-200 shrink-0"
                />
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Rider Application · {riderApp.id}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mt-1">
                  {riderApp.fullName}
                </h1>
                <p className="text-xs text-stone-500 mt-1">
                  {riderApp.vehicleType.toUpperCase()} ({riderApp.plateNumber}) · {riderApp.area}
                </p>
                {riderApp.address && (
                  <p className="text-xs text-stone-500">{riderApp.address}</p>
                )}
              </div>
            </div>

            {isRejected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-semibold shrink-0">
                <XCircle className="w-4 h-4" />
                Rejected
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold shrink-0">
                <Clock className="w-4 h-4" />
                Pending Verification
              </span>
            )}
          </div>

          <div
            className={`p-4 rounded-xl border text-sm leading-relaxed ${
              isRejected
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <p className="font-semibold">
              {isRejected ? 'Verification Rejected' : 'Awaiting Administrator Approval'}
            </p>
            <p className="mt-1 text-xs">
              {isRejected
                ? riderApp.reviewNote ||
                  'Your rider application requires updated verification details before dispatch access is granted.'
                : 'Delivery operations remain locked until an administrator verifies and approves your rider profile.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {isRejected ? (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'become-rider' })}
                className="h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] inline-flex items-center gap-1.5"
              >
                Update &amp; Reapply
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'home' })}
                className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50"
              >
                Return to Marketplace
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="font-display text-2xl font-semibold text-stone-900">Account Active</h1>
      <button
        type="button"
        onClick={() => onNavigate({ page: 'home' })}
        className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold"
      >
        Go to Marketplace
      </button>
    </div>
  );
}
