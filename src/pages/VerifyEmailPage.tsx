import React, { useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { AppRoute } from '@/src/types/marketplace';

interface VerifyEmailPageProps {
  initialEmail?: string;
  onNavigate: (route: AppRoute) => void;
}

export function VerifyEmailPage({ initialEmail = '', onNavigate }: VerifyEmailPageProps) {
  const { authMode, currentUser, verifyEmailWithCode, resendVerificationCode, getRedirectRouteForUser } =
    useAuth();

  const [email, setEmail] = useState(initialEmail || currentUser?.email || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [demoCodeHint, setDemoCodeHint] = useState<string | null>(null);
  const [verifiedRoute, setVerifiedRoute] = useState<AppRoute | null>(null);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = verifyEmailWithCode(email, code);
    if (!result.ok) {
      setError(result.error ?? 'Verification failed.');
      return;
    }

    const nextRoute =
      result.redirectRoute ??
      (currentUser ? getRedirectRouteForUser(currentUser) : { page: 'login' });
    setVerifiedRoute(nextRoute);
  };

  const handleResend = () => {
    setError(null);
    const result = resendVerificationCode(email);
    if (!result.ok) {
      setError(result.error ?? 'Unable to generate verification code.');
      return;
    }
    if (result.demoVerificationCode) {
      setDemoCodeHint(result.demoVerificationCode);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
            Email Verification
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900 tracking-tight">
            Confirm your email address
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            {authMode === 'supabase'
              ? 'Follow the verification link sent to your inbox, or enter your verification code below.'
              : 'Enter the 6-digit simulated verification code generated during registration.'}
          </p>
        </div>

        {verifiedRoute ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-[#14532D] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Your email address has been verified.</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(verifiedRoute)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleVerify} noValidate className="space-y-4">
            <div>
              <label htmlFor="verify-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="verify-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="verify-code" className="block text-sm font-medium text-stone-800 mb-1.5">
                6-Digit Verification Code
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="verify-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-stone-300 text-sm font-mono tracking-widest bg-white focus:outline-none focus:border-[#14532D]"
                />
              </div>
            </div>

            {demoCodeHint && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#14532D]">
                New Demo Verification Code: <strong className="font-mono text-sm">{demoCodeHint}</strong>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-2"
              >
                Verify Email
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResend}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Resend Code
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
