import * as React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  FileText,
  KeyRound,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import {
  fetchUserBundle,
  updateDisplayName,
  updatePrivacyToggles,
} from '../services/profileService';
import { deleteAllUserData, exportAllUserData } from '../services/privacyService';
import { Card, Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ThemeSelector } from '../components/ui/ThemeToggle';
import { NativeDialog } from '../components/ui/Dialog';
import { Field, inputBaseClass } from '../components/ui/Field';

export function ProfilePage() {
  const { user, isDemo, isPasswordRecovery, clearPasswordRecovery, signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { canPromptInstall, isInstalled, isIosSafari, triggerInstall } = useInstallPrompt();

  const [displayNameInput, setDisplayNameInput] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [savingAccount, setSavingAccount] = React.useState(false);

  const [savingPrivacy, setSavingPrivacy] = React.useState(false);
  const [exporting, setExporting] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const { data: bundle, isLoading } = useQuery({
    queryKey: ['userBundle', user?.id, isDemo],
    queryFn: () => fetchUserBundle(user!.id, isDemo),
    enabled: Boolean(user),
  });

  React.useEffect(() => {
    if (bundle?.profile?.displayName !== undefined) {
      setDisplayNameInput(bundle.profile.displayName);
    }
  }, [bundle?.profile?.displayName]);

  if (isLoading) {
    return <div className="h-40 rounded-2xl bg-[var(--surface-subtle)] animate-pulse" />;
  }

  const profile = bundle?.profile;
  const preferences = bundle?.preferences;
  const showCalories = preferences?.privacyPreferences?.calorie_tracking_enabled !== false;
  const showWeight = preferences?.privacyPreferences?.weight_tracking_enabled !== false;
  const aiVoiceEnabled = preferences?.privacyPreferences?.ai_voice_enabled !== false;

  async function handleSaveDisplayName(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setSavingAccount(true);
    try {
      await updateDisplayName({ userId: user.id, isDemo, displayName: displayNameInput });
      await queryClient.invalidateQueries({ queryKey: ['userBundle', user.id, isDemo] });
      setStatusMsg('Updated your display name.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update display name.');
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters.');
      return;
    }
    if (isDemo || !supabase) {
      setErrorMsg('Password changes apply to cloud Supabase accounts only.');
      return;
    }
    setSavingAccount(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingAccount(false);
    if (error) {
      setErrorMsg(error.message);
    } else {
      setNewPassword('');
      clearPasswordRecovery();
      setStatusMsg('Password updated successfully.');
    }
  }

  async function togglePrivacy(
    key: 'calorie_tracking_enabled' | 'weight_tracking_enabled' | 'ai_voice_enabled',
    nextVal: boolean
  ) {
    if (!user) return;
    setSavingPrivacy(true);
    const nextPrefs = {
      weight_tracking_enabled: key === 'weight_tracking_enabled' ? nextVal : showWeight,
      calorie_tracking_enabled: key === 'calorie_tracking_enabled' ? nextVal : showCalories,
      ai_voice_enabled: key === 'ai_voice_enabled' ? nextVal : aiVoiceEnabled,
    };
    try {
      await updatePrivacyToggles({ userId: user.id, isDemo, privacyPreferences: nextPrefs });
      await queryClient.invalidateQueries({ queryKey: ['userBundle', user.id, isDemo] });
    } finally {
      setSavingPrivacy(false);
    }
  }

  async function handleExportJson() {
    if (!user) return;
    setExporting(true);
    setErrorMsg(null);
    try {
      const exportBundle = await exportAllUserData(user.id, isDemo);
      const blob = new Blob([JSON.stringify(exportBundle, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `calfit-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Exported your personal Calfit data as JSON.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to export data.');
    } finally {
      setExporting(false);
    }
  }

  async function handleConfirmDelete(e: React.FormEvent) {
    e.preventDefault();
    if (!user || deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteAllUserData(user.id, isDemo);
      await signOut();
      queryClient.clear();
      setDeleteDialogOpen(false);
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete account data.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Profile & Preferences</h1>
          <p className="text-sm text-[var(--muted)]">{user?.email ?? 'Signed-in user'}</p>
        </div>
        <Badge tone="primary">Synced to Cloud</Badge>
      </div>

      {isPasswordRecovery && !isDemo && (
        <Card className="space-y-3 border-[var(--primary)] bg-[var(--primary-soft)]/50">
          <div className="flex items-center gap-2 text-[var(--primary)]">
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-semibold text-base">Finish Resetting Your Password</h2>
          </div>
          <p className="text-xs text-[var(--muted)]">
            You opened a password recovery link. Enter a new password (minimum 8 characters) below to complete the reset.
          </p>
          <form onSubmit={handleChangePassword} className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <div className="flex-1">
              <Field id="recovery-new-password" label="New password" required>
                <input
                  id="recovery-new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputBaseClass}
                  placeholder="Minimum 8 characters"
                />
              </Field>
            </div>
            <Button type="submit" loading={savingAccount}>
              Save new password
            </Button>
          </form>
        </Card>
      )}

      {statusMsg && (
        <div role="status" className="rounded-xl bg-[var(--primary-soft)] px-4 py-3 text-sm font-medium text-[var(--primary)]">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div role="alert" className="rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
          {errorMsg}
        </div>
      )}

      {/* Account Name & Password */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base">Account Details & Password</h2>
          <Link to="/onboarding">
            <Button variant="secondary" size="sm">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Edit onboarding & targets
            </Button>
          </Link>
        </div>

        <form onSubmit={handleSaveDisplayName} className="flex flex-col sm:flex-row gap-2 sm:items-end">
          <div className="flex-1">
            <Field id="profile-display-name" label="Display name / username">
              <input
                id="profile-display-name"
                type="text"
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                className={inputBaseClass}
                placeholder="Your name"
              />
            </Field>
          </div>
          <Button type="submit" variant="secondary" loading={savingAccount}>
            Update name
          </Button>
        </form>

        {!isDemo && (
          <form onSubmit={handleChangePassword} className="flex flex-col sm:flex-row gap-2 sm:items-end pt-3 border-t border-[var(--border)]">
            <div className="flex-1">
              <Field
                id="profile-new-password"
                label="Set or change password"
                hint="Useful if you signed in via Google, Apple, Slack, or GitHub and also want email password login."
              >
                <input
                  id="profile-new-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputBaseClass}
                  placeholder="Minimum 8 characters"
                />
              </Field>
            </div>
            <Button type="submit" variant="secondary" loading={savingAccount}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Update password
            </Button>
          </form>
        )}

        {preferences && (
          <div className="grid gap-3 sm:grid-cols-2 text-sm pt-3 border-t border-[var(--border)]">
            <div>
              <span className="text-xs text-[var(--muted)] block">Allergens (hard exclusions)</span>
              <span className="font-medium">
                {preferences.allergens.length > 0 ? preferences.allergens.join(', ') : 'None declared'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Equipment & Diet</span>
              <span className="font-medium">
                {profile?.dietaryPattern ?? 'omnivore'} · {preferences.equipment.join(', ')}
              </span>
            </div>
          </div>
        )}
      </Card>

      {/* Install Mobile / Desktop Web App (PWA) */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="font-semibold text-base">Install Calfit on Your Phone (Free PWA)</h2>
        </div>
        {isInstalled ? (
          <p className="text-sm text-[var(--primary)] font-medium">
            Calfit is installed on this device.
          </p>
        ) : canPromptInstall ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[var(--muted)]">
              Install directly from Chrome with zero app-store downloads.
            </p>
            <Button size="sm" onClick={() => void triggerInstall()}>
              Install Calfit app
            </Button>
          </div>
        ) : isIosSafari ? (
          <p className="text-xs text-[var(--muted)]">
            On iPhone/iPad Safari: tap the <strong>Share</strong> icon and choose <strong>Add to Home Screen</strong>.
          </p>
        ) : (
          <p className="text-xs text-[var(--muted)]">
            On Android Chrome: open the browser menu (⋮) and tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
          </p>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold text-base">Appearance</h2>
        <p className="text-xs text-[var(--muted)]">
          Choose System to follow your device automatically, or pin Light or Dark mode.
        </p>
        <ThemeSelector />
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--primary)]" aria-hidden="true" />
          <h2 className="font-semibold text-base">Privacy & Display Controls</h2>
        </div>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium">Show calorie & macro targets</div>
            <div className="text-xs text-[var(--muted)]">
              Turn off if you prefer habit-only wellness tracking without calorie numbers.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={savingPrivacy}
            checked={showCalories}
            onChange={(e) => togglePrivacy('calorie_tracking_enabled', e.target.checked)}
            className="h-5 w-5 rounded"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium">Show body weight on dashboard</div>
            <div className="text-xs text-[var(--muted)]">
              Turn off to keep weight metrics hidden from daily screens.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={savingPrivacy}
            checked={showWeight}
            onChange={(e) => togglePrivacy('weight_tracking_enabled', e.target.checked)}
            className="h-5 w-5 rounded"
          />
        </label>

        <label className="flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-medium">AI assistant voice mode</div>
            <div className="text-xs text-[var(--muted)]">
              When turned off, the AI chatbot will not speak aloud unless you turn voice back on.
            </div>
          </div>
          <input
            type="checkbox"
            disabled={savingPrivacy}
            checked={aiVoiceEnabled}
            onChange={(e) => togglePrivacy('ai_voice_enabled', e.target.checked)}
            className="h-5 w-5 rounded"
          />
        </label>
      </Card>

      {/* Guidance, Legal & Data Ownership */}
      <Card className="space-y-4">
        <h2 className="font-semibold text-base">Education, DPDP Rights & Your Data</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/coach">
            <Button variant="secondary" size="sm">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Guidance & Education Library
            </Button>
          </Link>
          <Link to="/legal">
            <Button variant="secondary" size="sm">
              <FileText className="h-4 w-4" aria-hidden="true" />
              DPDP Notice, Privacy & Terms
            </Button>
          </Link>
          <Button variant="secondary" size="sm" loading={exporting} onClick={handleExportJson}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export my data (JSON)
          </Button>
        </div>

        <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setDeleteDialogOpen(true)} className="text-[var(--danger)]">
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete my account & all data
          </Button>

          <Button variant="secondary" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </Card>

      <NativeDialog
        open={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setDeleteConfirmText('');
        }}
        title="Delete all personal data?"
      >
        <form onSubmit={handleConfirmDelete} className="space-y-4 text-sm">
          <p className="text-[var(--muted)]">
            This permanently deletes your profile, targets, food logs, water/sleep entries, check-ins, and workout logs. You can export your JSON backup first if needed.
          </p>
          <Field id="confirm-delete-input" label='Type "DELETE" to confirm'>
            <input
              id="confirm-delete-input"
              type="text"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              className={inputBaseClass}
              placeholder="DELETE"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteDialogOpen(false);
                setDeleteConfirmText('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              loading={deleting}
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
            >
              Permanently delete
            </Button>
          </div>
        </form>
      </NativeDialog>
    </div>
  );
}
