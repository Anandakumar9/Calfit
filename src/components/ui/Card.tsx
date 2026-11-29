import * as React from 'react';

export function Card({
  className = '',
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(18,28,24,0.04)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: 'neutral' | 'primary' | 'amber' | 'danger';
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]',
    primary: 'bg-[var(--primary-soft)] text-[var(--primary)] border border-transparent',
    amber: 'bg-[var(--amber-soft)] text-[var(--amber)] border border-transparent',
    danger: 'bg-[var(--danger-soft)] text-[var(--danger)] border border-transparent',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
