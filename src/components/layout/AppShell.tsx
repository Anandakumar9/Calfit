import * as React from 'react';
import { NavLink } from 'react-router-dom';
import { CalendarDays, Home, LineChart, PlusCircle, User, Leaf } from 'lucide-react';
import { BRAND } from '../../config/brand';
import { Badge } from '../ui/Card';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Home', icon: Home },
  { to: '/plan', label: 'Plan', icon: CalendarDays },
  { to: '/track', label: 'Track', icon: PlusCircle },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isDemo } = useAuth();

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
          {navItems.map((item) => {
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
        {isDemo && <Badge tone="amber">Local Demo</Badge>}
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-60 pb-24 md:pb-10">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    `flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                      isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
