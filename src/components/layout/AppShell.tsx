import * as React from 'react';
import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  Camera,
  Home,
  Leaf,
  LineChart,
  PlusCircle,
  Sparkles,
  User,
} from 'lucide-react';
import { BRAND } from '../../config/brand';
import { Badge } from '../ui/Card';
import { useAuth } from '../../context/AuthContext';
import { AiCompanionDialog } from '../ai/AiCompanionDialog';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isDemo } = useAuth();
  const [aiOpen, setAiOpen] = React.useState(false);
  const [aiMode, setAiMode] = React.useState<'chat' | 'camera'>('chat');

  function openCompanion(mode: 'chat' | 'camera') {
    setAiMode(mode);
    setAiOpen(true);
  }

  const sideNavItems = [
    { to: '/dashboard', label: 'Home', icon: Home },
    { to: '/plan', label: 'Plan', icon: CalendarDays },
    { to: '/track', label: 'Track', icon: PlusCircle },
    { to: '/progress', label: 'Progress', icon: LineChart },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)] flex flex-col md:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)] px-4 py-6"
      >
        <div className="flex items-center gap-2.5 px-2 mb-8">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Leaf className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <span className="font-semibold text-lg tracking-tight block leading-none">{BRAND.name}</span>
            <span className="text-[11px] text-[var(--muted)]">Wellness Companion</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {sideNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                      : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => openCompanion('chat')}
          className="mt-3 flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-3.5 text-sm font-medium text-[var(--primary-ink)] hover:bg-[var(--primary-hover)] cursor-pointer shadow-xs"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>AI Voice & Camera</span>
        </button>

        {isDemo && (
          <div className="mt-4 rounded-xl bg-[var(--amber-soft)] p-3 text-xs text-[var(--amber)]">
            <p className="font-semibold">Local Sandbox Mode</p>
            <p className="mt-0.5 opacity-90">Data is saved only in this browser. Sign up anytime to sync to Supabase.</p>
          </div>
        )}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-xs md:hidden">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
            <Leaf className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-semibold text-base">{BRAND.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Open food camera scanner"
            onClick={() => openCompanion('camera')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] cursor-pointer"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
          </button>
          {isDemo && <Badge tone="amber">Local Demo</Badge>}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-60 pb-28 md:pb-12">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
          {children}
        </div>
      </main>

      {/* Desktop Bottom-Center Floating AI Avatar */}
      <div className="hidden md:flex fixed bottom-5 left-1/2 md:left-[calc(50%+7.5rem)] -translate-x-1/2 z-30 items-center gap-2">
        <button
          type="button"
          onClick={() => openCompanion('chat')}
          aria-label="Open Fitwise AI Avatar"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] shadow-lg hover:bg-[var(--primary-soft)] cursor-pointer"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-ink)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Ask Fitwise</span>
        </button>
        <button
          type="button"
          onClick={() => openCompanion('camera')}
          aria-label="Open Food Camera"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-lg hover:bg-[var(--primary-soft)] cursor-pointer"
        >
          <Camera className="h-4.5 w-4.5 text-[var(--primary)]" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Bottom Navigation with Center AI Avatar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5 items-center">
          <li>
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <Home className="h-5 w-5" aria-hidden="true" />
              <span>Home</span>
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/plan"
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
              <span>Plan</span>
            </NavLink>
          </li>

          {/* Center AI Avatar Button */}
          <li className="flex justify-center">
            <button
              type="button"
              onClick={() => openCompanion('chat')}
              aria-label="Open Fitwise AI Avatar"
              className="-mt-4 inline-flex h-14 w-14 flex-col items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-ink)] shadow-lg ring-4 ring-[var(--surface)] cursor-pointer"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" />
              <span className="text-[9px] font-bold leading-none mt-0.5">AI</span>
            </button>
          </li>

          <li>
            <NavLink
              to="/track"
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
              <span>Track</span>
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                }`
              }
            >
              <User className="h-5 w-5" aria-hidden="true" />
              <span>Profile</span>
            </NavLink>
          </li>
        </ul>
      </nav>

      <AiCompanionDialog
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        initialMode={aiMode}
      />
    </div>
  );
}
