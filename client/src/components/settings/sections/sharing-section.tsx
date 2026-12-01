/** Public sharing — migrated from settings.tsx. */

import { useEffect, useState } from 'react';
import { Copy, ExternalLink, RefreshCcw, Share2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { broadcastSharedUpdate } from '@/lib/shared-update';
import { InlineNotice, SettingsCard, SettingRow, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

type ShareLinkConfig = { token: string; is_enabled: boolean };
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
function createShareToken() {
  const values = new Uint8Array(6);
  crypto.getRandomValues(values);
  return Array.from(values, (value) => ALPHABET[value % ALPHABET.length]).join('');
}

export function SharingSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { user, profile } = useAuth();
  const [config, setConfig] = useState<ShareLinkConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'disable' | 'regenerate' | null>(null);

  useEffect(() => {
    if (!user?.id || !profile?.mess_id) { setConfig(null); setLoading(false); return; }
    let active = true;
    const load = async () => {
      try {
        setLoading(true); setError(null);
        const { data, error: fetchError } = await supabase.from('share_links').select('token, is_enabled').eq('mess_id', profile.mess_id).maybeSingle();
        if (fetchError) throw fetchError;
        if (active) setConfig(data ? { token: data.token, is_enabled: data.is_enabled } : null);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Unable to load sharing settings.');
      } finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [profile?.mess_id, user?.id]);

  const shareUrl = config?.token ? `${window.location.origin}/shared/${config.token}` : '';

  const upsertConfig = async (next: ShareLinkConfig) => {
    if (!user?.id || !profile?.mess_id || working) return null;
    setWorking(true); setError(null); setMessage(null);
    try {
      const { data, error: upsertError } = await supabase.from('share_links').upsert({
        user_id: user.id, profile_id: user.id, mess_id: profile.mess_id,
        token: next.token, is_enabled: next.is_enabled, updated_at: new Date().toISOString(),
      }, { onConflict: 'mess_id' }).select('token, is_enabled').single();
      if (upsertError) throw upsertError;
      if (!data) throw new Error('Unable to save sharing settings.');
      await broadcastSharedUpdate(data.is_enabled);
      setConfig({ token: data.token, is_enabled: data.is_enabled });
      return data;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update the share link right now.');
      return null;
    } finally { setWorking(false); }
  };

  const handleEnable = async () => {
    const saved = await upsertConfig({ token: config?.token ?? createShareToken(), is_enabled: true });
    if (saved) setMessage('Sharing is enabled. Copy the link below to share it.');
  };
  const handleDisable = async () => {
    if (!config) return;
    const saved = await upsertConfig({ token: config.token, is_enabled: false });
    if (saved) setMessage('Sharing is disabled. The old link no longer works.');
  };
  const handleRegenerate = async () => {
    const oldToken = config?.token;
    const saved = await upsertConfig({ token: createShareToken(), is_enabled: true });
    if (!saved) return;
    if (oldToken && oldToken !== saved.token) {
      try {
        const { data } = await supabase.auth.getSession();
        const response = await fetch('/api/push/shared/cleanup-stale', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(data.session?.access_token ? { Authorization: `Bearer ${data.session.access_token}` } : {}) },
          body: JSON.stringify({ oldToken }),
        });
        if (!response.ok) throw new Error('The link was replaced but its push subscriptions could not be removed.');
      } catch (cleanupError) {
        setError(cleanupError instanceof Error ? cleanupError.message : 'The link was replaced but cleanup failed.');
      }
    }
    setMessage('A new share link was generated. The previous link is now invalid.');
  };
  const confirmPending = async () => {
    const action = confirmAction; setConfirmAction(null);
    if (action === 'disable') await handleDisable();
    if (action === 'regenerate') await handleRegenerate();
  };
  const copy = async (value: string, label: string) => {
    try { await navigator.clipboard.writeText(value); setMessage(`${label} copied to clipboard.`); setError(null); }
    catch { setError(`Unable to copy the ${label.toLowerCase()}. Copy it manually from the field.`); }
  };

  if (!access.viewSharing) return null;

  return (
    <SettingsCard
      icon={Share2}
      overline="Mess"
      title="Public sharing"
      description="A read-only view of meals and balances for people outside your mess."
      headingId={headingId}
      action={config?.is_enabled ? <StatusPill tone="positive">Enabled</StatusPill> : <StatusPill>Disabled</StatusPill>}
    >
      <div className="grid gap-3">
        <SettingRow
          label="Sharing status"
          description={access.editSharing ? 'You control whether the public link is active.' : 'Managers control the public link.'}
          control={access.editSharing ? (
            config?.is_enabled ? (
              <Button type="button" variant="outline" size="sm" disabled={loading || working} onClick={() => setConfirmAction('disable')}>Disable</Button>
            ) : (
              <Button type="button" size="sm" disabled={loading || working} onClick={() => void handleEnable()}>Enable sharing</Button>
            )
          ) : <span className="text-sm text-muted-foreground">{config?.is_enabled ? 'Enabled' : 'Disabled'}</span>}
        />
        <SettingRow
          label="Public link"
          description="Anyone with this link can view the shared dashboard."
          control={
            <div className="flex w-full gap-2 sm:max-w-sm">
              <Input value={shareUrl} readOnly placeholder="Enable sharing to generate a link" className="h-9 text-xs" aria-label="Public link" />
              <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => void copy(shareUrl, 'Link')} disabled={!config?.is_enabled || !shareUrl} aria-label="Copy public link"><Copy className="h-4 w-4" /></Button>
            </div>
          }
        />
        <SettingRow
          label="Meal code"
          description="Short code members use to open the shared view."
          control={
            <div className="flex w-full gap-2 sm:max-w-sm">
              <Input value={config?.token ?? ''} readOnly placeholder="Enable sharing to generate a code" className="h-9 font-heading tracking-widest" aria-label="Meal code" />
              <Button type="button" variant="outline" size="sm" className="h-9 shrink-0" onClick={() => void copy(config?.token ?? '', 'Meal code')} disabled={!config?.is_enabled || !config?.token}>Copy</Button>
            </div>
          }
        />
        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button type="button" variant="outline" size="sm" className="gap-1.5" asChild disabled={!config?.is_enabled || !shareUrl}>
            <a href={config?.is_enabled ? shareUrl : undefined} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5" />Open shared view</a>
          </Button>
          {access.editSharing ? (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setConfirmAction('regenerate')} disabled={loading || working || !config?.is_enabled}><RefreshCcw className="h-3.5 w-3.5" />Regenerate link</Button>
          ) : null}
        </div>
        {message ? <InlineNotice tone="success">{message}</InlineNotice> : null}
        {error ? <InlineNotice tone="danger" role="alert">{error}</InlineNotice> : null}
      </div>

      <AlertDialog open={confirmAction !== null} onOpenChange={(open) => { if (!open) setConfirmAction(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction === 'disable' ? 'Disable public sharing?' : 'Regenerate share link?'}</AlertDialogTitle>
            <AlertDialogDescription>The current public link and meal code will stop working immediately. Anyone using them will need the new link or code.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmPending()}>{confirmAction === 'disable' ? 'Disable sharing' : 'Regenerate link'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsCard>
  );
}
