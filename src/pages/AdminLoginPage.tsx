import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth, validatePasswordStrength } from '@/src/context/AuthContext';
import { AppRoute } from '@/src/types/marketplace';

interface AdminLoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const {
    authMode,
    currentUser,
    hasDemoAdminAccount,
    loginWithPassword,
    initializeDemoAdmin,
  } = useAuth();

  const [email, setEmail] = useState(hasDemoAdminAccount ? '' : 'admin@markethub.demo');
  const [fullName, setFullName] = useState('Platform Administrator');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser?.role === 'admin' && currentUser.status !== 'suspended') {
      onNavigate({ page: 'admin' });
    }
  }, [currentUser, onNavigate]);

  const isFirstRunSetup = authMode === 'demo' && !hasDemoAdminAccount;

  const handleSetupAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const pwdError = validatePasswordStrength(password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passphrase confirmation does not match.');
      return;
    }

    setSubmitting(true);
    const result = await initializeDemoAdmin({ fullName, email, password });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Failed to initialize administrator account.');
      return;
    }

    onNavigate({ page: 'admin' });
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await loginWithPassword({
      email,
      password,
      rememberMe,
      expectedRole: 'admin',
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Invalid administrator credentials.');
      return;
    }

    onNavigate({ page: 'admin' });
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'home' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Marketplace
      </button>

      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
              Restricted Operations Console
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
              {isFirstRunSetup ? 'Initialize Demo Administrator' : 'Administrator Login'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-600">
              {isFirstRunSetup
                ? 'No administrator account exists in this browser yet. Create a salted demonstration admin passphrase to unlock approvals and account management.'
                : 'Sign in with administrator credentials to review vendor and rider applications and manage platform accounts.'}
            </p>
          </div>
        </div>

        {isFirstRunSetup ? (
          <form onSubmit={handleSetupAdmin} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-setup-name" className="block text-sm font-medium text-stone-800 mb-1.5">
                Administrator Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-setup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-setup-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-setup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-setup-pwd" className="block text-sm font-medium text-stone-800 mb-1.5">
                Administrator Passphrase
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-setup-pwd"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars (letter + number)"
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:bg-stone-100"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="admin-setup-confirm" className="block text-sm font-medium text-stone-800 mb-1.5">
                Confirm Passphrase
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-setup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat passphrase"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Initializing...' : 'Initialize Admin & Enter Console'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminSignIn} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-login-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@markethub.demo"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="admin-login-pwd" className="block text-sm font-medium text-stone-800">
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
                  id="admin-login-pwd"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:bg-stone-100"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-stone-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-stone-300 text-[#14532D] focus:ring-[#14532D]"
              />
              <span>Remember administrator session on this browser</span>
            </label>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In as Administrator'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-stone-200 flex items-start gap-2.5 text-xs text-stone-600 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-stone-600 shrink-0 mt-0.5" />
          <p>
            Public administrator signup is disabled.{' '}
            {authMode === 'demo'
              ? 'Demo mode stores only salted PBKDF2-SHA256 hashes locally for demonstration testing.'
              : 'Administrator privileges require a verified admin role in Supabase Auth.'}
          </p>
        </div>
      </div>
    </div>
  );
}
