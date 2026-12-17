import { LogOut, ShieldBan } from 'lucide-react';
import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { AppRoute } from '@/src/types/marketplace';

interface RestrictedAccessPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function RestrictedAccessPage({ onNavigate }: RestrictedAccessPageProps) {
  const { currentUser, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate({ page: 'home' });
  };

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
      <div className="bg-white rounded-2xl border border-red-200 p-8 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
          <ShieldBan className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
            Account Restricted
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900">
            Your account has been suspended
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            {currentUser
              ? `Access for ${currentUser.email} (${currentUser.role}) is currently suspended by a platform administrator.`
              : 'This account has been suspended by a platform administrator.'}{' '}
            Please contact {MARKETPLACE_CONFIG.supportEmail} for account review.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleLogout}
            className="h-11 px-5 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 inline-flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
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
