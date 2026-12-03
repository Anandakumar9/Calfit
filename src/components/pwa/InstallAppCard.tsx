import * as React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export function InstallAppCard({ compact = false }: { compact?: boolean }) {
  const { canPromptInstall, isInstalled, isIosSafari, triggerInstall } = useInstallPrompt();
  const [showSteps, setShowSteps] = React.useState(false);

  return (
    <Card className={compact ? 'p-4 space-y-2.5' : 'space-y-3'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Smartphone className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold text-sm sm:text-base">Install Calfit App (Free)</h2>
            <p className="text-xs text-[var(--muted)]">
              {isInstalled
                ? 'Installed on this device — launch from your home screen.'
                : 'Fast mobile-app experience right from your browser, no Play Store needed.'}
            </p>
          </div>
        </div>

        {!isInstalled && (
          <Button
            type="button"
            size="sm"
            variant={canPromptInstall ? 'primary' : 'secondary'}
            onClick={() => {
              if (canPromptInstall) {
                void triggerInstall();
              } else {
                setShowSteps((v) => !v);
              }
            }}
            className="w-full sm:w-auto"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Install Calfit app</span>
          </Button>
        )}
      </div>

      {!isInstalled && !canPromptInstall && showSteps && (
        <p className="rounded-xl bg-[var(--surface-subtle)] p-3 text-xs text-[var(--muted)] leading-relaxed">
          {isIosSafari
            ? 'On iPhone / iPad Safari: tap the Share button at the bottom and pick "Add to Home Screen".'
            : 'On Android Chrome or Desktop: open the browser menu (⋮) and tap "Install app" or "Add to Home screen".'}
        </p>
      )}
    </Card>
  );
}
