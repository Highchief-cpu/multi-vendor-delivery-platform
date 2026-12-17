import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useMarketplace } from '@/src/context/MarketplaceContext';
import { AppRoute } from '@/src/types/marketplace';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { activeCategories } = useMarketplace();
  return (
    <footer className="bg-stone-900 text-stone-300 border-t border-stone-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-[#15803D] text-white flex items-center justify-center font-display text-sm font-semibold">
                M
              </span>
              <span className="font-display text-xl font-semibold text-white">
                {MARKETPLACE_CONFIG.brandName}
              </span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed">
              {MARKETPLACE_CONFIG.tagline}
            </p>
            <p className="text-xs text-stone-500">
              Support: {MARKETPLACE_CONFIG.supportEmail}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Marketplace</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'home' })}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'vendors', category: 'all' })}
                  className="hover:text-white transition-colors"
                >
                  Browse All Vendors
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'vendors', category: 'all', filter: 'offers' })}
                  className="hover:text-white transition-colors"
                >
                  Special Offers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'vendors', category: 'all', filter: 'recent' })}
                  className="hover:text-white transition-colors"
                >
                  Recently Added Stores
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'my-orders' })}
                  className="hover:text-white transition-colors"
                >
                  My Orders
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm">
              {activeCategories.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'vendors', category: category.id })}
                    className="hover:text-white transition-colors"
                  >
                    {category.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Accounts &amp; Partners</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'login' })}
                  className="hover:text-white transition-colors"
                >
                  Customer / Partner Sign In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'become-vendor' })}
                  className="text-emerald-400 hover:text-emerald-300 font-medium transition-colors"
                >
                  Become a Vendor
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'become-rider' })}
                  className="hover:text-white transition-colors"
                >
                  Become a Delivery Rider
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'vendor-portal' })}
                  className="hover:text-white transition-colors"
                >
                  Vendor Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'rider-dashboard' })}
                  className="hover:text-white transition-colors"
                >
                  Rider Dispatch
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin-login' })}
                  className="text-stone-400 hover:text-white transition-colors text-xs"
                >
                  Administrator Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-stone-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} {MARKETPLACE_CONFIG.brandName}. Local Multi-Vendor Marketplace.</p>
          <p>Demonstration build using browser localStorage. Placeholder WhatsApp numbers used.</p>
        </div>
      </div>
    </footer>
  );
}
