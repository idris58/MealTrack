/** Unified notification preferences + push subscription control. */

import { useEffect, useRef, useState } from 'react';
import { BellRing, BellOff, HelpCircle, Loader2, RefreshCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/lib/auth-context';
import { useMessSettings } from '@/lib/meal-context';
import { useNotificationPreferences } from '@/lib/notification-preferences-context';
import type { NotificationPreferences } from '@/lib/notification-preferences';
import { useMainPushNotifications } from '@/lib/push-notifications';
import { InlineNotice, SettingsCard, SettingRow, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

export function NotificationsSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { profile } = useAuth();
  const { timezone } = useMessSettings();
  const canManageReminderTime = profile?.role === 'manager' || profile?.role === 'coordinator';
  const {
    supported, permission, hasSubscription, working, error: pushError, message: pushMessage,
    subscribe, unsubscribe, refreshSubscriptionState,
  } = useMainPushNotifications();
  const { preferences, loading: preferencesLoading, save: savePreferences } = useNotificationPreferences();
  const [reminderTime, setReminderTime] = useState('22:00');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const globalEnabled = preferences?.global !== false;
  const isBlocked = permission === 'denied';
  // Raw service-worker/server errors are noisy and not actionable. Show a calm,
  // actionable message in the UI and leave the technical detail to the console.
  const pushErrorText = pushError
    ? 'Push notifications are unavailable right now. Check your browser permission and try again.'
    : null;

  useEffect(() => { if (preferences?.reminderTime) setReminderTime(preferences.reminderTime); }, [preferences?.reminderTime]);
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const save = async (patch: Partial<NotificationPreferences>, success = 'Notification preferences saved.') => {
    setSaving(true); setNotice(null); setSaveError(null);
    try {
      const saved = await savePreferences(patch);
      if (saved.reminderTime) setReminderTime(saved.reminderTime);
      setNotice(success);
    } catch (caught) {
      setSaveError(caught instanceof Error ? caught.message : 'Unable to save notification preferences.');
    } finally { setSaving(false); }
  };

  const handleTimeChange = (value: string) => {
    setReminderTime(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!value || value === preferences?.reminderTime || !/^\d{2}:\d{2}$/.test(value)) return;
    debounceRef.current = setTimeout(() => void save({ reminderTime: value }, 'Reminder time saved.'), 800);
  };
  const handleTimeBlur = () => {
    if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null; }
    if (reminderTime && reminderTime !== preferences?.reminderTime && /^\d{2}:\d{2}$/.test(reminderTime)) void save({ reminderTime }, 'Reminder time saved.');
  };

  const checkPermission = async () => {
    setChecking(true);
    try {
      await refreshSubscriptionState(true);
      if (Notification.permission === 'granted') { await subscribe(); setShowHelp(false); }
    } finally { setChecking(false); }
  };

  const nextRun = (() => {
    try {
      const [hour, minute] = reminderTime.split(':').map(Number);
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date());
      const values = new Map(parts.map((part) => [part.type, part.value]));
      const current = `${values.get('hour')}:${values.get('minute')}`;
      return `${current >= reminderTime ? 'Tomorrow' : 'Today'}, ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')} (${timezone})`;
    } catch { return 'the next scheduled time'; }
  })();

  if (!access.manageNotifications) return null;

  return (
    <SettingsCard
      icon={BellRing}
      overline="Preferences"
      title="Notifications"
      description="Push delivery and meal reminders. Reminders use the mess time zone."
      headingId={headingId}
      action={hasSubscription ? <StatusPill tone="positive">Subscribed</StatusPill> : <StatusPill>Not subscribed</StatusPill>}
    >
      <div className="grid gap-3">
        {isBlocked ? (
          <InlineNotice tone="warning">
            <span className="flex flex-wrap items-center gap-2">
              <span className="flex-1">This browser has blocked notifications. Change the site permission to allow them.</span>
              <Button type="button" variant="outline" size="sm" className="h-7 gap-1.5" onClick={() => setShowHelp(true)}><HelpCircle className="h-3.5 w-3.5" />How to allow</Button>
              <Button type="button" variant="secondary" size="sm" className="h-7 gap-1.5" disabled={checking} onClick={() => void checkPermission()}>{checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCcw className="h-3.5 w-3.5" />}Check permission</Button>
            </span>
          </InlineNotice>
        ) : !supported ? (
          <InlineNotice tone="info">This browser does not support Web Push notifications.</InlineNotice>
        ) : null}

        <SettingRow
          label="All notifications"
          description="Turn every MealTrack push notification on or off."
          control={<Switch checked={globalEnabled} disabled={preferencesLoading || saving} onCheckedChange={(checked) => void save({ global: checked })} aria-label="Toggle all notifications" />}
        />

        <SettingRow
          label="Push subscription"
          description={hasSubscription ? 'This device is subscribed to push notifications.' : 'Subscribe this device to receive push notifications.'}
          control={hasSubscription ? (
            <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={working || !supported} onClick={() => void unsubscribe()}><BellOff className="h-3.5 w-3.5" />Disable push</Button>
          ) : (
            <Button type="button" size="sm" className="gap-1.5" disabled={working || !supported || isBlocked || !globalEnabled} onClick={() => void subscribe()}><BellRing className="h-3.5 w-3.5" />Enable push</Button>
          )}
        />

        {canManageReminderTime ? (
          <SettingRow
            label="Meal reminder time"
            description={`Times are in the mess time zone (${timezone}).`}
            control={
              <div className="w-full sm:max-w-[12rem]">
                <input
                  type="time"
                  aria-label="Meal reminder time"
                  value={reminderTime}
                  disabled={isBlocked || !globalEnabled || preferencesLoading || saving}
                  onChange={(event) => handleTimeChange(event.target.value)}
                  onBlur={handleTimeBlur}
                  className="h-9 w-full rounded-lg border bg-background px-3 text-sm tabular-nums"
                />
                {saving ? <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Loader2 className="h-3 w-3 animate-spin" />Saving…</p> : null}
              </div>
            }
          />
        ) : null}

        <div className="rounded-xl border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
          Next reminder: <span className="font-medium text-foreground">{isBlocked ? 'Notifications blocked by browser.' : !globalEnabled ? 'Notifications are off.' : nextRun}</span>
        </div>

        {notice ? <InlineNotice tone="success">{notice}</InlineNotice> : null}
        {saveError || pushErrorText ? <InlineNotice tone="danger" role="alert">{saveError || pushErrorText}</InlineNotice> : null}
        {pushMessage ? <InlineNotice tone="success">{pushMessage}</InlineNotice> : null}
      </div>

      <Dialog open={showHelp} onOpenChange={setShowHelp}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>How to allow notifications</DialogTitle><DialogDescription>Browsers do not allow sites to re-request permission after it is blocked. Update the site permission, then check again here.</DialogDescription></DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border bg-muted/30 p-3"><p className="font-semibold">Desktop</p><p className="mt-1 text-xs text-muted-foreground">Click the tune/lock icon next to the URL, set Notifications to Allow, then press Check permission.</p></div>
            <div className="rounded-xl border bg-muted/30 p-3"><p className="font-semibold">Mobile</p><p className="mt-1 text-xs text-muted-foreground">Open page info → Permissions → Notifications → Allow, then return here and press Check permission.</p></div>
          </div>
          <div className="flex justify-end"><Button type="button" size="sm" disabled={checking} onClick={() => void checkPermission()}>Check permission</Button></div>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}
