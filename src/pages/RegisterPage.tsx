import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bike,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { MARKETPLACE_CONFIG } from '@/src/config/marketplace';
import { useAuth, validatePasswordStrength } from '@/src/context/AuthContext';
import { AppRoute, UserRole } from '@/src/types/marketplace';
import { isValidPhoneNumber } from '@/src/utils/formatters';

type PublicRole = Exclude<UserRole, 'admin'>;

interface RegisterPageProps {
  role: PublicRole;
  onNavigate: (route: AppRoute) => void;
}

const ROLE_COPY: Record<
  PublicRole,
  {
    badge: string;
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    nextStepNote: string;
  }
> = {
  customer: {
    badge: 'Customer Registration',
    title: 'Create your shopper account',
    subtitle: 'Save delivery addresses, track orders in real time, and bookmark your favourite stores.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Chinedu Okafor',
    nextStepNote: 'Instant access to your Customer Dashboard after registration.',
  },
  vendor: {
    badge: 'Vendor Partner Registration',
    title: 'Create your store owner account',
    subtitle: 'Step 1 of 2: Register your owner credentials before submitting your business application.',
    nameLabel: "Owner's Full Name",
    namePlaceholder: 'e.g. Adaobi Nwosu',
    nextStepNote:
      'Registration creates a pending vendor account. You will submit your business profile next for admin review.',
  },
  rider: {
    badge: 'Delivery Rider Registration',
    title: 'Register as a delivery rider',
    subtitle: 'Step 1 of 2: Create your rider account, then submit vehicle and ID verification details.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Ibrahim Musa',
    nextStepNote:
      'Rider accounts remain pending until verified and approved by a platform administrator.',
  },
};

export function RegisterPage({ role, onNavigate }: RegisterPageProps) {
  const { authMode, registerAccount } = useAuth();
  const copy = ROLE_COPY[role];

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdInfo, setCreatedInfo] = useState<{
    email: string;
    demoVerificationCode?: string;
    redirectRoute: AppRoute;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter a full name with at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isValidPhoneNumber(phone)) {
      setError('Please enter a valid phone number (e.g. 0803 123 4567).');
      return;
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      setError(strengthError);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please confirm your password.');
      return;
    }

    setSubmitting(true);
    const result = await registerAccount({
      role,
      fullName,
      email,
      phone,
      password,
    });
    setSubmitting(false);

    if (!result.ok || !result.user) {
      setError(result.error ?? 'Could not complete registration.');
      return;
    }

    const targetRoute = result.redirectRoute ?? { page: 'home' };
    if (result.requiresEmailVerification) {
      setCreatedInfo({
        email: result.user.email,
        demoVerificationCode: result.demoVerificationCode,
        redirectRoute: targetRoute,
      });
    } else {
      onNavigate(targetRoute);
    }
  };

  if (createdInfo) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#14532D]">
            <CheckCircle2 className="w-4 h-4" />
            Account Created
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">
              Verify your email or continue onboarding
            </h1>
            <p className="mt-2 text-sm text-stone-600 leading-relaxed">
              We registered <strong>{createdInfo.email}</strong>.{' '}
              {createdInfo.demoVerificationCode
                ? 'Verify your email with the simulated 6-digit code below, or proceed directly to the next step.'
                : 'Check your inbox for a verification email to confirm your address.'}
            </p>
          </div>

          {createdInfo.demoVerificationCode && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D]">
                Simulated Verification Code (Demo Mode)
              </p>
              <p className="text-2xl font-mono font-bold tracking-widest text-stone-900 tabular-nums">
                {createdInfo.demoVerificationCode}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'verify-email', email: createdInfo.email })}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
            >
              Verify Email Address
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(createdInfo.redirectRoute)}
              className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-sm font-semibold hover:bg-stone-50 transition-colors"
            >
              Continue to Next Step
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs space-y-6">
        {/* Role Switcher */}
        <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-stone-100 border border-stone-200">
          {(
            [
              { id: 'customer', label: 'Customer', route: { page: 'register-customer' }, icon: ShoppingBag },
              { id: 'vendor', label: 'Vendor', route: { page: 'register-vendor' }, icon: Store },
              { id: 'rider', label: 'Rider', route: { page: 'register-rider' }, icon: Bike },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setError(null);
                  onNavigate(item.route);
                }}
                className={`h-10 px-3 rounded-lg text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-white text-[#14532D] shadow-xs border border-stone-200'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
            {copy.badge}
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900 tracking-tight">
            {copy.title}
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">{copy.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-stone-800 mb-1.5">
                {copy.nameLabel} <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-stone-800 mb-1.5">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0803 123 4567"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-stone-800 mb-1.5">
              Email Address <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-stone-800 mb-1.5">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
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
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-stone-800 mb-1.5">
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full h-11 pl-10 pr-11 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-stone-500 hover:bg-stone-100"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs text-stone-500">{copy.nextStepNote}</p>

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
            <span>
              {submitting
                ? 'Creating account...'
                : `Create ${role === 'customer' ? 'Customer' : role === 'vendor' ? 'Vendor' : 'Rider'} Account`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-600">
          <span>
            Already registered with {MARKETPLACE_CONFIG.brandName}?{' '}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'login' })}
              className="font-semibold text-[#14532D] hover:underline"
            >
              Sign in here
            </button>
          </span>
          <span className="inline-flex items-center gap-1 text-stone-500">
            <ShieldAlert className="w-3.5 h-3.5" />
            {authMode === 'supabase' ? 'Supabase Auth' : 'Demo Auth Mode (localStorage)'}
          </span>
        </div>
      </div>
    </div>
  );
}
