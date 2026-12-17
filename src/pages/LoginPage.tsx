import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldAlert,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth } from '@/src/context/AuthContext';
import { AppRoute } from '@/src/types/marketplace';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LoginPage({ onNavigate }: LoginPageProps) {
  const { authMode, currentUser, loginWithPassword, getRedirectRouteForUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      onNavigate(getRedirectRouteForUser(currentUser));
    }
  }, [currentUser, getRedirectRouteForUser, onNavigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await loginWithPassword({
      email,
      password,
      rememberMe,
      expectedRole: 'public',
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Unable to sign in. Please verify your details.');
      return;
    }

    if (result.redirectRoute) {
      onNavigate(result.redirectRoute);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sign-In Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
              {MARKETPLACE_CONFIG.brandName} Account
            </p>
            <h1 className="font-display text-3xl font-semibold text-stone-900 tracking-tight">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-stone-600">
              Sign in as a customer, vendor partner, or delivery rider.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="login-password" className="block text-sm font-medium text-stone-800">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'forgot-password' })}
                  className="text-xs font-semibold text-[#14532D] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#14532D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-stone-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#14532D] focus:ring-[#14532D]"
                />
                <span>Remember me on this browser</span>
              </label>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs sm:text-sm text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-200 flex items-start gap-2.5 text-xs text-stone-600 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" />
            <p>
              {authMode === 'supabase'
                ? 'Connected to configured Supabase Auth service.'
                : 'Demonstration mode active: passwords are salted and hashed with PBKDF2-SHA256 in browser storage. Simulated local auth is for demonstration only and is not suitable for real users or production.'}
            </p>
          </div>
        </div>

        {/* Right: Registration Role Links */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200/90 p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                New to {MARKETPLACE_CONFIG.brandName}?
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-stone-600">
                Create an account tailored to how you use the marketplace.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'register-customer' })}
                className="w-full text-left p-4 rounded-xl border border-stone-200 bg-[#FAF9F6] hover:border-[#14532D] hover:bg-white transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#14532D]/10 text-[#14532D] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">Customer Account</p>
                    <p className="text-xs text-stone-600 mt-0.5">
                      Save addresses, track orders, and bookmark favourites.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'register-vendor' })}
                className="w-full text-left p-4 rounded-xl border border-stone-200 bg-[#FAF9F6] hover:border-[#14532D] hover:bg-white transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-stone-200/80 text-stone-800 flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">Vendor Partner</p>
                    <p className="text-xs text-stone-600 mt-0.5">
                      Create an owner account, submit your store application, and manage orders once approved.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-500 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate({ page: 'register-rider' })}
                className="w-full text-left p-4 rounded-xl border border-stone-200 bg-[#FAF9F6] hover:border-[#14532D] hover:bg-white transition-all flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 rounded-lg bg-stone-200/80 text-stone-800 flex items-center justify-center shrink-0">
                    <Bike className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">Delivery Rider</p>
                    <p className="text-xs text-stone-600 mt-0.5">
                      Register as a dispatch rider, apply for verification, and deliver local orders.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-500 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
