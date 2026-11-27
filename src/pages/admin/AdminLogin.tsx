import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { applyDocumentLanguage } from '../../i18n';

export default function AdminLogin() {
  const {
    authenticated,
    hasConfiguredAdmin,
    usesEnvPasscode,
    recoveryMode,
    login,
    claimAdmin,
    resetPassword,
    changePassword,
    clearRecoveryMode,
  } = useAuth();
  const { siteSettings } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/admin';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    applyDocumentLanguage('en', true);
    document.title = `Owner Admin Login — ${siteSettings.showroom_name}`;
  }, [siteSettings.showroom_name]);

  useEffect(() => {
    if (authenticated && !recoveryMode) {
      navigate(from, { replace: true });
    }
  }, [authenticated, recoveryMode, from, navigate]);

  const isFirstRunClaim = !hasConfiguredAdmin && !usesEnvPasscode;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (recoveryMode) {
      if (password.length < 6) {
        setError('Choose a password with at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await changePassword(password);
        clearRecoveryMode();
        navigate('/admin', { replace: true });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to update password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (forgotMode) {
      if (!email.trim()) {
        setError('Enter your owner email address.');
        return;
      }
      setSubmitting(true);
      try {
        await resetPassword(email.trim());
        setForgotSent(true);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (isFirstRunClaim) {
      if (password.length < 6) {
        setError('Choose a password with at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await claimAdmin(email.trim(), password);
        navigate(from, { replace: true });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to claim owner account.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password, rememberMe);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Invalid login credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0C] flex items-center justify-center p-4">
      <div className="w-full max-w-md p-7 rounded-2xl bg-[#141416] border border-[#2A2A2E] space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1A1A1D] border border-[#C9A24B]/40 flex items-center justify-center text-[#C9A24B]">
            <span className="material-symbols-outlined text-2xl" aria-hidden="true">directions_car</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#F5F2EA]">
            {recoveryMode
              ? 'Set New Owner Password'
              : isFirstRunClaim
                ? 'Initialize Owner Admin'
                : forgotMode
                  ? 'Reset Owner Password'
                  : 'Owner Admin Sign In'}
          </h1>
          <p className="text-xs text-[#9A978F]">
            {recoveryMode
              ? 'Enter your new showroom owner password below.'
              : isFirstRunClaim
                ? 'First-run setup: create the single showroom owner credentials to lock and manage your panel.'
                : `${siteSettings.showroom_name} · Private Showroom Console`}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-[#E5534B]/15 border border-[#E5534B]/40 text-xs text-[#F5F2EA]">
            {error}
          </div>
        )}

        {forgotSent ? (
          <div className="p-4 rounded-xl bg-[#3DBE7A]/15 border border-[#3DBE7A]/40 text-xs text-[#3DBE7A] space-y-3">
            <p>
              If this showroom uses Supabase Auth, a password reset email has been dispatched to {email}. Otherwise update <code className="text-[#F5F2EA]">ADMIN_PASSCODE</code> in Settings &gt; Secrets.
            </p>
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setForgotSent(false);
              }}
              className="text-xs font-semibold text-[#C9A24B] hover:underline"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!recoveryMode && (
              <div>
                <label htmlFor="adm-email" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                  Owner Email *
                </label>
                <input
                  id="adm-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@elitemotors.pk"
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
            )}

            {(!forgotMode || recoveryMode) && (
              <div>
                <label htmlFor="adm-pass" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                  {recoveryMode ? 'New Password *' : 'Password *'}
                </label>
                <div className="relative">
                  <input
                    id="adm-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 px-3 pe-11 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 end-0 px-3 text-[#9A978F] hover:text-[#F5F2EA]"
                  >
                    <span className="material-symbols-outlined text-lg" aria-hidden="true">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {(isFirstRunClaim || recoveryMode) && (
              <div>
                <label htmlFor="adm-pass2" className="block text-xs font-semibold text-[#9A978F] mb-1.5">
                  Confirm Password *
                </label>
                <input
                  id="adm-pass2"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#0B0B0C] border border-[#2A2A2E] text-sm text-[#F5F2EA]"
                />
              </div>
            )}

            {!forgotMode && !isFirstRunClaim && !recoveryMode && (
              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-[#9A978F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#2A2A2E] bg-[#0B0B0C] text-[#C9A24B]"
                  />
                  <span>Remember session</span>
                </label>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-[#C9A24B] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-[#C9A24B] text-[#0B0B0C] text-sm font-semibold hover:bg-[#E6C77A] disabled:opacity-50"
            >
              {submitting
                ? 'Authenticating...'
                : recoveryMode
                  ? 'Save New Password'
                  : isFirstRunClaim
                    ? 'Claim Owner Admin Access'
                    : forgotMode
                      ? 'Send Reset Instructions'
                      : 'Sign In'}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-[#2A2A2E] text-center">
          <Link to="/" className="text-xs text-[#9A978F] hover:text-[#C9A24B]">
            ← Return to Public Showroom
          </Link>
        </div>
      </div>
    </div>
  );
}
