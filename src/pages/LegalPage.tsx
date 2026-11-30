import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { BRAND } from '../config/brand';
import { useAuth } from '../context/AuthContext';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export function LegalPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="amber">Policy Version: dpdp-2026-11 · Draft for Legal & Clinical Review</Badge>
            <h1 className="text-2xl font-bold sm:text-3xl mt-2">
              Privacy Policy, DPDP Notice, Terms & Health Disclaimers
            </h1>
          </div>
          <Link to={user ? '/profile' : '/'}>
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {user ? 'Back to Profile' : 'Back to Home'}
            </Button>
          </Link>
        </div>

        <Card className="space-y-4 text-sm leading-relaxed text-[var(--muted)]">
          <div className="flex items-center gap-2 text-[var(--text)] font-semibold">
            <ShieldCheck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
            <h2>1. Wellness Scope & Medical Disclaimer</h2>
          </div>
          <p>
            {BRAND.name} is an educational fitness, nutrition, hydration, sleep, and habit companion for adults aged 18+. It is <strong>not</strong> a medical device and does not diagnose, treat, cure, or prevent any disease, eating disorder, sleep disorder, or hormonal condition.
          </p>
          <p>
            All calorie, BMR, TDEE, macronutrient, hydration, and readiness figures are rough estimates. Consult a qualified physician, registered dietitian, or physiotherapist before changing your diet or exercise routine—especially if pregnant, breastfeeding, injured, or taking medication.
          </p>

          <h2 className="text-[var(--text)] font-semibold pt-2">
            2. Itemized Consent Notice (India DPDP Act, 2023 & Global Privacy Standards)
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>What personal data we collect:</strong> Account email/OAuth identity (Google, Apple, GitHub, or Slack), optional display name, age band/years, height, weight, dietary preferences, food allergies, equipment, and optional daily logs (meals, water, sleep, steps, workouts, and optional check-ins).
            </li>
            <li>
              <strong>Purpose of processing:</strong> Strictly to calculate personalised wellness estimates, filter out declared allergens, generate tailored meal and workout plans, and save your tracking history across devices.
            </li>
            <li>
              <strong>No selling or ad profiling:</strong> We never sell personal wellness data, show third-party targeted ads, or use stress/mood notes for profiling.
            </li>
            <li>
              <strong>Google & OAuth User Data Policy:</strong> When signing in via Google, Apple, GitHub, or Slack, Calfit requests only basic identity scopes (`email`, `profile`) to authenticate your account. OAuth data is never shared with advertisers or external brokers.
            </li>
            <li>
              <strong>AI minimisation:</strong> Optional AI guidance requests strip your name, email, and private journal notes before sending anonymized targets and catalogue IDs to server-side open-source AI.
            </li>
            <li>
              <strong>Youth protection (18+):</strong> Structured adult calorie-deficit plans are disabled for anyone under 18.
            </li>
          </ul>

          <h2 className="text-[var(--text)] font-semibold pt-2">3. Your Data Principal Rights</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Right to Access & Portability:</strong> Export all your personal data anytime as JSON from Profile → Export my data.</li>
            <li><strong>Right to Correction:</strong> Edit your display name, profile metrics, allergens, and targets anytime.</li>
            <li><strong>Right to Erasure & Withdraw Consent:</strong> Permanently wipe your account records anytime from Profile → Delete my account & all data.</li>
            <li><strong>Grievance Officer Contact (Placeholder before Launch):</strong> Replace with registered Grievance Officer name & official email (e.g., <code>privacy@your-domain</code>) before public launch.</li>
          </ul>

          <h2 className="text-[var(--text)] font-semibold pt-2">4. Minimal Device Permissions (Privacy First)</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Calfit <strong>never</strong> accesses Phone Calls, SMS/Messages, Contacts, Location/GPS, or Payments.</li>
            <li><strong>Camera & Microphone:</strong> Requested only at the moment you tap the Food Camera or Voice Assistant button. Food photos are analyzed in memory and never stored on our servers.</li>
            <li><strong>Future Wearable Sync (Bluetooth / Wi-Fi):</strong> Reserved strictly for optional future hardware devices (ring, strap, headband) with explicit user consent.</li>
          </ul>

          <h2 className="text-[var(--text)] font-semibold pt-2">5. Allergy Safety Notice</h2>
          <p>
            While Calfit treats declared allergens as hard exclusions in generated meal plans and swaps, packaged foods and recipes vary. Always check ingredient labels for cross-contamination warnings.
          </p>
        </Card>
      </div>
    </div>
  );
}
