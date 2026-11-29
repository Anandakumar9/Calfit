import * as React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

export type ThemeChoice = 'system' | 'light' | 'dark';

function readStoredTheme(): ThemeChoice {
  try {
    const val = localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function applyThemeToMeta(choice: ThemeChoice) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', choice === 'system' ? 'light dark' : choice);
  }
  try {
    if (choice === 'system') {
      localStorage.removeItem('color-scheme');
    } else {
      localStorage.setItem('color-scheme', choice);
    }
  } catch {
    // Ignore storage errors
  }
}

export function ThemeSelector() {
  const [choice, setChoice] = React.useState<ThemeChoice>(() => readStoredTheme());

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next = readStoredTheme();
        setChoice(next);
        applyThemeToMeta(next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const options: Array<{ id: ThemeChoice; label: string; icon: React.ReactNode }> = [
    { id: 'system', label: 'System', icon: <Monitor className="h-4 w-4" aria-hidden="true" /> },
    { id: 'light', label: 'Light', icon: <Sun className="h-4 w-4" aria-hidden="true" /> },
    { id: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <div role="radiogroup" aria-label="Appearance theme" className="grid grid-cols-3 gap-2">
      {options.map((opt) => {
        const selected = choice === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => {
              setChoice(opt.id);
              applyThemeToMeta(opt.id);
            }}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors cursor-pointer ${
              selected
                ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
