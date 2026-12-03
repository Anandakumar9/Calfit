import { Globe } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  useLanguage,
  type SupportedLanguage,
} from '../../context/LanguageContext';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();

  return (
    <label className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] shadow-2xs hover:border-[var(--primary)] transition-colors cursor-pointer">
      <Globe className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" aria-hidden="true" />
      <select
        aria-label="App and AI language"
        value={language}
        onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
        className="bg-transparent text-xs font-medium text-[var(--text)] focus:outline-none cursor-pointer pr-0.5"
      >
        {SUPPORTED_LANGUAGES.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {compact ? opt.shortCode : `${opt.nativeLabel} (${opt.name})`}
          </option>
        ))}
      </select>
    </label>
  );
}
