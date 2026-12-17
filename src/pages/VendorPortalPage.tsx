import { ArrowRight, Clock, Lock, ShieldBan, Store, UserPlus } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { VendorDashboardPage } from '@/src/pages/VendorDashboardPage';
import { AppRoute } from '@/src/types/marketplace';

interface VendorPortalPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function VendorPortalPage({ onNavigate }: VendorPortalPageProps) {
  const { currentUser } = useAuth();
  const { activeSessionVendor } = useMarketplace();

  if (currentUser?.status === 'suspended') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <ShieldBan className="w-10 h-10 text-red-700 mx-auto" />
        <h1 className="font-display text-2xl font-semibold text-stone-900">
          Vendor Account Suspended
        </h1>
        <p className="text-sm text-stone-600">
          Your vendor access is currently suspended by an administrator.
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

  if (
    currentUser?.role === 'vendor' &&
    currentUser.status === 'approved' &&
    activeSessionVendor
  ) {
    return <VendorDashboardPage vendor={activeSessionVendor} onNavigate={onNavigate} />;
  }

  if (currentUser?.role === 'vendor') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Clock className="w-10 h-10 text-amber-700 mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-stone-900">
          Vendor Approval Required
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          {currentUser.vendorApplicationId
            ? 'Your vendor business application is currently under review or requires updates. The Vendor Dashboard unlocks automatically once approved by an administrator.'
            : 'Complete your business application so an administrator can review and approve your store before accessing the Vendor Dashboard.'}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() =>
              onNavigate(
                currentUser.vendorApplicationId
                  ? { page: 'application-status' }
                  : { page: 'become-vendor' }
              )
            }
            className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] inline-flex items-center gap-2"
          >
            {currentUser.vendorApplicationId
              ? 'Check Application Status'
              : 'Submit Business Application'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
      <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center space-y-5 shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-[#14532D]/10 text-[#14532D] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
            Protected Vendor Workspace
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900">
            Vendor Partner Sign-In Required
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
            {currentUser
              ? `You are currently signed in as a ${currentUser.role}. Sign in with an approved vendor account to manage a storefront, products, and incoming store orders.`
              : 'Sign in with an approved vendor partner account to manage your storefront, products, and incoming orders.'}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'login' })}
            className="h-11 px-5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] inline-flex items-center gap-2"
          >
            <Store className="w-4 h-4" />
            Vendor Sign In
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'register-vendor' })}
            className="h-11 px-5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 inline-flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            Register Vendor Account
          </button>
        </div>
      </div>
    </div>
  );
}
