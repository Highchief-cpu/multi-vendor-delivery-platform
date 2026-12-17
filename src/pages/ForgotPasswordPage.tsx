import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useAuth } from '@/src/context/AuthContext';
import { AppRoute } from '@/src/types/marketplace';

interface ForgotPasswordPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const { authMode, requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentState, setSentState] = useState<{
    email: string;
    demoResetToken?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await requestPasswordReset(email);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Unable to initiate password recovery.');
      return;
    }

    setSentState({
      email: email.trim().toLowerCase(),
      demoResetToken: result.demoResetToken,
    });
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'login' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Sign In
      </button>

      <div className="bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#14532D] mb-1.5">
            Account Recovery
          </p>
          <h1 className="font-display text-3xl font-semibold text-stone-900 tracking-tight">
            Forgot your password?
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Enter the email address linked to your account to request a password reset.
          </p>
        </div>

        {sentState ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-sm text-[#14532D] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Reset request processed</p>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {authMode === 'supabase'
                    ? `If an account exists for ${sentState.email}, password reset instructions have been sent.`
                    : `If an account exists for ${sentState.email} in this browser, a simulated reset token has been generated.`}
                </p>
              </div>
            </div>

            {sentState.demoResetToken && (
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-stone-200 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Simulated Reset Token (Demo Mode)
                </p>
                <p className="text-xs font-mono bg-white border border-stone-200 rounded-lg px-3 py-2 text-stone-900 break-all">
                  {sentState.demoResetToken}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'reset-password',
                      email: sentState.email,
                      token: sentState.demoResetToken,
                    })
                  }
                  className="w-full h-10 px-4 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#114224] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  Open Password Reset Form
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate({ page: 'reset-password', email: sentState.email })}
              className="w-full h-10 px-4 rounded-xl border border-stone-300 bg-white text-stone-800 text-xs font-semibold hover:bg-stone-50 transition-colors"
            >
              Already have a token? Reset Password →
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-stone-800 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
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
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#114224] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>{submitting ? 'Generating reset...' : 'Send Reset Instructions'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
