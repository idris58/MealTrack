/** Password + sessions — migrated from profile.tsx, with sign-out-all-devices. */

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Pencil, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordStrengthIndicator } from '@/components/password-strength-indicator';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { ConfirmDialog, InlineNotice, SettingsCard, SettingRow, StatusPill } from '../settings-primitives';
import { settingsCopy } from '../settings-strings';
import type { SettingsAccess } from '../settings-access';

export function SecuritySection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { signOutAllDevices } = useAuth();
  const [isChanging, setIsChanging] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const reset = () => {
    setNewPassword(''); setConfirmPassword(''); setShowNew(false); setShowConfirm(false);
    setMessage(null); setError(null); setIsChanging(false);
  };

  const handleUpdatePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const password = newPassword.trim();
    if (password.length < 6) { setError('Password must be at least 6 characters long.'); return; }
    if (password !== confirmPassword.trim()) { setError('Passwords do not match.'); return; }
    setSaving(true); setError(null); setMessage(null);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage('Your password has been changed successfully.');
      toast.success('Password updated successfully');
      reset();
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : 'Failed to update password.';
      setError(text);
      toast.error('Could not update password', { description: text });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOutAll = async () => {
    setSigningOut(true);
    try {
      await signOutAllDevices();
      toast.success('Signed out here. Other devices will be signed out when they check their session.');
      setSessionsOpen(false);
    } catch (caught) {
      toast.error('Could not sign out all devices', {
        description: caught instanceof Error ? caught.message : 'Please try again.',
      });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SettingsCard
      icon={ShieldCheck}
      overline="Personal"
      title={settingsCopy.sections.security.title}
      description={settingsCopy.sections.security.description}
      headingId={headingId}
      action={access.manageSecurity && !isChanging ? (
        <Button id="profile-change-password-btn" type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setIsChanging(true)}>
          <Pencil className="h-3.5 w-3.5" />Change password
        </Button>
      ) : null}
    >
      {isChanging ? (
        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-new-password" className="flex items-center gap-1.5 text-sm font-medium"><Lock className="h-3.5 w-3.5" />New password</label>
            <div className="relative">
              <Input id="profile-new-password" type={showNew ? 'text' : 'password'} value={newPassword} onChange={(event) => { setNewPassword(event.target.value); setError(null); }} className="pr-10" autoFocus disabled={saving} placeholder="At least 6 characters" />
              <button type="button" onClick={() => setShowNew((value) => !value)} tabIndex={-1} aria-label={showNew ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <PasswordStrengthIndicator password={newPassword} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="profile-confirm-password" className="flex items-center gap-1.5 text-sm font-medium"><Lock className="h-3.5 w-3.5" />Confirm new password</label>
            <div className="relative">
              <Input id="profile-confirm-password" type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setError(null); }} className="pr-10" disabled={saving} placeholder="Re-enter your new password" />
              <button type="button" onClick={() => setShowConfirm((value) => !value)} tabIndex={-1} aria-label={showConfirm ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {confirmPassword ? (
              <p className={cn('flex items-center gap-1 text-xs font-medium', newPassword === confirmPassword ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')}>
                {newPassword === confirmPassword ? <><CheckCircle2 className="h-3.5 w-3.5" />Passwords match</> : 'Passwords do not match'}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button id="profile-save-password-btn" type="submit" className="gap-2" disabled={saving || newPassword.length < 6 || newPassword !== confirmPassword}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? settingsCopy.common.saving : 'Update password'}
            </Button>
            <Button type="button" variant="ghost" onClick={reset} disabled={saving}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="grid gap-3">
          <SettingRow
            label="Password"
            description="Use at least six characters. A mix of letters, numbers and symbols is stronger."
            control={<StatusPill tone="positive"><CheckCircle2 className="h-3 w-3" />Protected</StatusPill>}
          />
          <SettingRow
            label="Active sessions"
            description="Sign out everywhere, including this device and any other device using your account."
            control={<Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setSessionsOpen(true)}><KeyRound className="h-3.5 w-3.5" />Sign out all devices</Button>}
          />
        </div>
      )}

      {message ? <div className="mt-4"><InlineNotice tone="success">{message}</InlineNotice></div> : null}
      {error ? <div className="mt-4"><InlineNotice tone="danger" role="alert">{error}</InlineNotice></div> : null}

      <ConfirmDialog
        open={sessionsOpen}
        onOpenChange={setSessionsOpen}
        title="Sign out on all devices?"
        description="This signs you out here and revokes other sessions. Open devices check their session when you return and every five minutes while active."
        confirmLabel="Sign out everywhere"
        destructive
        busy={signingOut}
        onConfirm={() => void handleSignOutAll()}
      />
    </SettingsCard>
  );
}
