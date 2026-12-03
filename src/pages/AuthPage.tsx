import * as React from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Leaf, MailCheck } from 'lucide-react';
import { BRAND } from '../config/brand';
import { supabase } from '../lib/supabase';
import { authSignInSchema, authSignUpSchema } from '../schemas/onboarding';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Field, inputBaseClass } from '../components/ui/Field';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { GitHubLogo, GoogleLogo, SlackLogo } from '../components/ui/OAuthIcons';
import { InstallAppCard } from '../components/pwa/InstallAppCard';

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const { user } = useAuth();

  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [dpdpConsent, setDpdpConsent] = React.useState(false);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function switchMode(nextMode: 'signin' | 'signup') {
    setFieldErrors({});
    setFormError(null);
    setInfoMsg(null);
    setConfirmationEmail(null);
    setSearchParams({ mode: nextMode });
  }

  async function handleOAuth(provider: 'google' | 'github' | 'slack_oidc') {
    setFormError(null);
    setInfoMsg(null);
    if (!supabase) {
      setFormError('Authentication service is unavailable right now. Please try again later.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    setSubmitting(false);
    if (error) {
      setFormError(
        `${error.message} (Check Supabase Authentication → Providers to make sure this provider is enabled.)`
      );
    }
  }

  async function handleForgotPassword() {
    setFormError(null);
    setInfoMsg(null);
    setFieldErrors({});
    if (!email.trim() || !email.includes('@')) {
      setFieldErrors({ email: 'Enter your account email first, then click Forgot password.' });
      return;
    }
    if (!supabase) {
      setFormError('Authentication service is unavailable right now.');
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/profile?recovery=1`,
    });
    setSubmitting(false);
    if (error) {
      setFormError(error.message);
    } else {
      setInfoMsg(
        `Password reset link sent to ${email.trim()}. Open the link in your email to set a new password.`
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setInfoMsg(null);
    setFieldErrors({});

    if (mode === 'signup') {
      const parsed = authSignUpSchema.safeParse({ fullName, email, password });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const key = String(issue.path[0] ?? 'form');
          if (!errs[key]) errs[key] = issue.message;
        }
        setFieldErrors(errs);
        return;
      }

      if (!dpdpConsent) {
        setFormError('Please review and accept the Privacy & DPDP Consent Notice to create an account.');
        return;
      }

      if (!supabase) {
        setFormError('Authentication service is unavailable right now.');
        return;
      }

      setSubmitting(true);
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName, consent_version: 'dpdp-2026-11' },
        },
      });
      setSubmitting(false);

      if (error) {
        setFormError(error.message);
        return;
      }

      if (data.user && !data.session) {
        setConfirmationEmail(parsed.data.email);
      }
      return;
    }

    const parsed = authSignInSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    if (!supabase) {
      setFormError('Authentication service is unavailable right now.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (error) {
      setFormError(error.message);
    }
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-lg">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{BRAND.name}</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <LanguageSelector compact />
            <Link to="/legal" className="text-xs text-[var(--primary)] underline">
              Privacy & DPDP Notice
            </Link>
          </div>
        </div>

        <Card className="p-6 space-y-5">
          <div className="grid grid-cols-2 rounded-xl bg-[var(--surface-subtle)] p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => switchMode('signin')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'signin'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Create account
            </button>
          </div>

          {confirmationEmail ? (
            <div className="rounded-xl bg-[var(--primary-soft)] p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 font-semibold text-[var(--primary)]">
                <MailCheck className="h-5 w-5" aria-hidden="true" />
                <span>Check your email to confirm</span>
              </div>
              <p className="text-[var(--text)]">
                We sent a confirmation link to <strong>{confirmationEmail}</strong>. Open that link, then return here to sign in.
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => switchMode('signin')}>
                  Back to Sign in
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Branded OAuth Sign-In / Sign-Up Providers */}
              <div className="space-y-2.5">
                <p className="text-xs text-[var(--muted)] text-center">
                  Quick {mode === 'signup' ? 'sign-up' : 'sign-in'} (you can update your name or password later in Profile)
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    variant="secondary"
                    disabled={submitting}
                    onClick={() => handleOAuth('google')}
                    className="w-full"
                  >
                    <GoogleLogo />
                    <span>Continue with Google</span>
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="secondary"
                      disabled={submitting}
                      onClick={() => handleOAuth('slack_oidc')}
                      className="w-full"
                    >
                      <SlackLogo />
                      <span>Continue with Slack</span>
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={submitting}
                      onClick={() => handleOAuth('github')}
                      className="w-full"
                    >
                      <GitHubLogo />
                      <span>Continue with GitHub</span>
                    </Button>
                  </div>
                </div>
              </div>

              <div className="relative flex items-center py-0.5">
                <div className="grow border-t border-[var(--border)]" />
                <span className="mx-3 text-xs text-[var(--muted)]">or with email</span>
                <div className="grow border-t border-[var(--border)]" />
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <h1 className="text-lg font-bold">
                  {mode === 'signup' ? 'Create your Calfit account' : 'Sign in with email'}
                </h1>

                {formError && (
                  <div role="alert" className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">
                    {formError}
                  </div>
                )}
                {infoMsg && (
                  <div role="status" className="rounded-xl bg-[var(--primary-soft)] p-3 text-sm text-[var(--primary)]">
                    {infoMsg}
                  </div>
                )}

                {mode === 'signup' && (
                  <Field
                    id="auth-name"
                    label="Display name"
                    required
                    error={fieldErrors.fullName}
                  >
                    <input
                      id="auth-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      className={inputBaseClass}
                      placeholder="e.g., Asha Nair"
                    />
                  </Field>
                )}

                <Field
                  id="auth-email"
                  label="Email address"
                  hint="Format: you@example.com"
                  required
                  error={fieldErrors.email}
                >
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    spellCheck={false}
                    autoCapitalize="none"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={inputBaseClass}
                  />
                </Field>

                <Field
                  id="auth-password"
                  label="Password"
                  hint={mode === 'signup' ? 'At least 8 characters' : undefined}
                  required
                  error={fieldErrors.password}
                >
                  <div className="relative">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      minLength={mode === 'signup' ? 8 : 1}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }}
                      aria-invalid={Boolean(fieldErrors.password)}
                      className={`${inputBaseClass} pr-12`}
                    />
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </Field>

                {mode === 'signin' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {mode === 'signup' && (
                  <label className="flex items-start gap-2.5 text-xs text-[var(--muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dpdpConsent}
                      onChange={(e) => setDpdpConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded"
                    />
                    <span>
                      I confirm I am 18+ (or using under guardian guidance) and consent to Calfit processing my fitness & nutrition logs strictly for personal guidance under the{' '}
                      <Link to="/legal" className="underline text-[var(--primary)]">
                        Privacy & DPDP Consent Notice
                      </Link>
                      .
                    </span>
                  </label>
                )}

                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  {mode === 'signup' ? 'Create account' : 'Sign in'}
                </Button>
              </form>
            </>
          )}
        </Card>

        <InstallAppCard compact />
      </div>
    </div>
  );
}
