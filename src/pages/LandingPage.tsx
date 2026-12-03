import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, Leaf, Mic } from 'lucide-react';
import { BRAND } from '../config/brand';
import { Button } from '../components/ui/Button';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { RadialRing } from '../components/ui/RadialRing';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">{BRAND.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSelector compact />
          <Link to="/auth?mode=signin">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link to="/auth?mode=signup">
            <Button size="sm">Get started</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14 space-y-16">
        {/* Two-column Hero with Live Product Preview */}
        <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
              Evidence-informed · Voice-first companion
            </p>

            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-[1.1]">
              Steady training, nutrition, and recovery—calibrated for real life.
            </h1>

            <p className="text-base sm:text-lg text-[var(--muted)] leading-relaxed max-w-xl">
              {BRAND.name} calculates transparent daily energy, protein, fiber, and hydration targets, pairs your training with realistic starting weights, and lets you talk naturally with <strong>Ginni</strong>—without shame or rigid streaks.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link to="/auth?mode=signup" className="w-full sm:w-auto">
                <Button size="lg" className="w-full">
                  Create free account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/auth?mode=signin" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full">
                  Sign in
                </Button>
              </Link>
            </div>
          </div>

          {/* Real Product UI Showcase (No stock filler) */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    Daily Snapshot
                  </span>
                  <div className="text-base font-bold">Upper Body Strength · Home & Gym</div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  Ginni Ready
                </span>
              </div>

              <div className="flex items-center justify-around gap-3 py-1">
                <RadialRing label="Protein" value={108} max={135} unit="g" />
                <RadialRing label="Water" value={2000} max={2500} unit="ml" />
                <RadialRing label="Fiber" value={24} max={30} unit="g" />
              </div>

              <div className="rounded-2xl bg-[var(--surface-subtle)] p-4 space-y-1.5 text-xs">
                <div className="font-semibold text-[var(--text)]">
                  Cable Lat Pulldown · Intermediate Load
                </div>
                <div className="text-[var(--muted)] tabular-nums">
                  Warm-up 25 kg × 12 · Working 40 kg × 10 / 10 / 8
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Editorial Principles (Hairline Ledger, Not SaaS Box Grid) */}
        <section
          className="grid gap-8 border-t border-[var(--border)] pt-10 sm:grid-cols-3"
          aria-label="Core principles"
        >
          <div className="space-y-1.5">
            <h2 className="font-semibold text-base">Transparent calculations</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Every BMR, TDEE, and starting weight shows how it was estimated—edit any target or hide calories and weight anytime.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-semibold text-base">Allergy & age safety first</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Declared allergens stay hard-excluded, older adults receive joint-safe longevity pacing, and unsafe deficits are blocked.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-semibold text-base">Voice-first guidance</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Tap Ginni anytime to talk through ingredients on hand, workout swaps, form demos, or recovery—text stays quiet until needed.
            </p>
          </div>
        </section>

        <footer className="border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] space-y-1.5">
          <p>{BRAND.supportNote} · Installable directly on Android Chrome & iOS Safari.</p>
          <p>
            If you are under 18, pregnant, managing a medical condition, or recovering from an eating disorder, please consult a qualified healthcare professional.
          </p>
          <p>
            <Link to="/legal" className="underline text-[var(--primary)]">
              Privacy Policy, DPDP Consent Notice & Health Disclaimers
            </Link>
          </p>
        </footer>
      </main>
    </div>
  );
}
