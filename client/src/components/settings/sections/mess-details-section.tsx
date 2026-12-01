/** Mess identity + time zone + utility split in one card. */

import { useEffect, useState } from 'react';
import { Building2, Globe2, Loader2, Pencil, Scale, Save, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/lib/auth-context';
import { useMealActions, useMessSettings } from '@/lib/meal-context';
import { useNetworkStatus } from '@/lib/pwa';
import { supabase } from '@/lib/supabase';
import { InlineNotice, SettingsCard, SettingRow } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

const COMMON_TIMEZONES = [
  'Asia/Dhaka', 'Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Karachi', 'Asia/Dubai',
  'Asia/Singapore', 'Asia/Kuala_Lumpur', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Bangkok',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'America/New_York',
  'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Australia/Sydney', 'UTC',
];
const MESS_TIMEZONES: string[] = typeof Intl.supportedValuesOf === 'function'
  ? Array.from(new Set([...Intl.supportedValuesOf('timeZone'), ...COMMON_TIMEZONES])).sort()
  : COMMON_TIMEZONES;

export function MessDetailsSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { profile } = useAuth();
  const settings = useMessSettings();
  const { updateMessSettings } = useMealActions();
  const { isOnline } = useNetworkStatus();

  const [messName, setMessName] = useState('');
  const [messId, setMessId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [timezone, setTimezone] = useState(settings.timezone);
  const [utilitySplitPolicy, setUtilitySplitPolicy] = useState(settings.utilitySplitPolicy);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.mess_id) return;
    let active = true;
    void supabase.from('messes').select('id, name').eq('id', profile.mess_id).maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setMessId(data?.id ?? null);
        setMessName(data?.name ?? '');
      });
    return () => { active = false; };
  }, [profile?.mess_id]);

  useEffect(() => {
    setTimezone(settings.timezone);
    setUtilitySplitPolicy(settings.utilitySplitPolicy);
  }, [settings.timezone, settings.utilitySplitPolicy]);

  const save = async () => {
    if (!access.editMessDetails || !isOnline || saving) return;
    setSaving(true); setError(null); setMessage(null);
    try {
      if (editingName && messName.trim()) {
        const { error: nameError } = await supabase.rpc('update_mess_settings', { mess_name: messName.trim() });
        if (nameError) throw nameError;
        setEditingName(false);
      }
      await updateMessSettings({ timezone, utilitySplitPolicy });
      setMessage('Mess details saved.');
      toast.success('Mess settings saved');
    } catch (caught) {
      const text = caught instanceof Error ? caught.message : 'Could not save mess settings.';
      setError(text);
    } finally {
      setSaving(false);
    }
  };

  const dirty = editingName || timezone !== settings.timezone || utilitySplitPolicy !== settings.utilitySplitPolicy;

  return (
    <SettingsCard
      icon={Building2}
      overline="Mess"
      title="Mess details"
      description="Name, local time zone and how utility costs are shared. Changes apply to the whole mess."
      headingId={headingId}
      action={!access.editMessDetails ? undefined : (
        <span className="rounded-full border bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Manager</span>
      )}
    >
      <div className="grid gap-3">
        <SettingRow
          label="Mess name"
          description={messId ? `Mess ID ${messId.slice(0, 8)}…` : 'The name shown across your workspace.'}
          control={access.editMessDetails && editingName ? (
            <div className="flex items-center gap-2">
              <Input id="mess-name" value={messName} onChange={(event) => setMessName(event.target.value)} className="h-9 w-44" disabled={saving} />
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingName(false)} aria-label="Cancel mess name edit"><X className="h-4 w-4" /></Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{messName || '—'}</span>
              {access.editMessDetails ? (
                <Button id="mess-edit-btn" type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setEditingName(true)} aria-label="Edit mess name"><Pencil className="h-3.5 w-3.5" /></Button>
              ) : null}
            </div>
          )}
        />

        <SettingRow
          label="Mess time zone"
          description="Meal dates, dashboards and reminders follow this time zone."
          control={
            <Select value={timezone} onValueChange={setTimezone} disabled={!access.editMessDetails || !isOnline || saving}>
              <SelectTrigger className="h-9 w-[13rem] text-sm" aria-label="Mess time zone">
                <Globe2 className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {!MESS_TIMEZONES.includes(timezone) ? <SelectItem value={timezone}>{timezone}</SelectItem> : null}
                {MESS_TIMEZONES.map((zone) => <SelectItem key={zone} value={zone}>{zone.replaceAll('_', ' ')}</SelectItem>)}
              </SelectContent>
            </Select>
          }
        />

        <SettingRow
          label="Utility split"
          description="Applies to the active and future cycles. Closed cycles keep their saved policy."
          control={
            <Select value={utilitySplitPolicy} onValueChange={(value) => setUtilitySplitPolicy(value as 'equal' | 'prorated')} disabled={!access.editMessDetails || !isOnline || saving}>
              <SelectTrigger className="h-9 w-[13rem] text-sm" aria-label="Utility split policy">
                <Scale className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="equal">Equal among members</SelectItem>
                <SelectItem value="prorated">Prorated by time in cycle</SelectItem>
              </SelectContent>
            </Select>
          }
        />

        {!isOnline ? <InlineNotice tone="warning">Reconnect to change mess settings.</InlineNotice> : null}
        {access.editMessDetails && dirty ? (
          <div className="flex justify-end">
            <Button id="mess-save-btn" type="button" className="gap-1.5" onClick={() => void save()} disabled={saving || !isOnline}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save mess details'}
            </Button>
          </div>
        ) : null}
        {message ? <InlineNotice tone="success">{message}</InlineNotice> : null}
        {error ? <InlineNotice tone="danger" role="alert">{error}</InlineNotice> : null}
      </div>
    </SettingsCard>
  );
}
