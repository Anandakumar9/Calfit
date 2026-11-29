import { Link, Navigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import { BRAND } from '../config/brand';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const { user, signInWithDemo } = useAuth();

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">{BRAND.name}</span>
        </div>
        <div className="flex items-center gap-2">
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

      <main className="mx-auto max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-14">
        <section className="max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
            <span>Evidence-informed wellness companion · Not a medical device</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-[1.12]">
            A calmer, practical daily plan for movement, food, sleep, and hydration.
          </h1>

          <p className="text-base sm:text-lg text-[var(--muted)] leading-relaxed">
            {BRAND.name} estimates your daily energy, protein, hydration, and training needs from your real routine,
            explains every number in plain language, and adapts without shame or extreme targets.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link to="/auth?mode=signup" className="w-full sm:w-auto">
              <Button size="lg" className="w-full">
                Create free account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="lg"
              onClick={signInWithDemo}
              className="w-full sm:w-auto"
            >
              Try interactive local demo
            </Button>
          </div>
        </section>

        <section className="mt-12 grid gap-4 sm:grid-cols-3" aria-label="Core principles">
          <Card className="space-y-2.5">
            <SlidersHorizontal className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="font-semibold text-base">Transparent estimates</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              See exact BMR, TDEE, and macro assumptions—and edit any target or hide calories and weight anytime.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <CheckCircle2 className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="font-semibold text-base">Allergy & safety first</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Declared allergens act as hard exclusions, and unsafe calorie deficits or minor plans are blocked automatically.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <Sparkles className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2 className="font-semibold text-base">Adherence-neutral</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              No red warning bars, no streak guilt, and no rigid prescriptions—just steady guidance for adults 18+.
            </p>
          </Card>
        </section>

        <footer className="mt-14 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)] space-y-1.5">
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
