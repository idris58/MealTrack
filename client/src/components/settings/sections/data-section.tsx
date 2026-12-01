/** Real data export — JSON backup plus CSV tables, no new dependencies. */

import { useState } from 'react';
import { Database, Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { useMealCycles, useMealMembers, useMealRows } from '@/lib/meal-context';
import { useNotificationPreferences } from '@/lib/notification-preferences-context';
import { InlineNotice, SettingsCard, SettingRow } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows: Array<Record<string, unknown>>) {
  if (!rows.length) return '';
  const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  return [keys.join(','), ...rows.map((row) => keys.map((key) => csvCell(row[key])).join(','))].join('\n');
}

export function DataSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { profile, user } = useAuth();
  const { members, archivedMembers } = useMealMembers();
  const { expenses, deposits, mealLogs } = useMealRows();
  const { cycles } = useMealCycles();
  const { preferences } = useNotificationPreferences();
  const [busy, setBusy] = useState<string | null>(null);

  const stamp = new Date().toISOString().slice(0, 10);

  const exportJson = () => {
    setBusy('json');
    try {
      const payload = access.exportMessData ? {
        exportedAt: new Date().toISOString(),
        messId: profile?.mess_id ?? null,
        cycles, members, archivedMembers, expenses, deposits, mealLogs,
        notificationPreferences: preferences ?? null,
      } : {
        exportedAt: new Date().toISOString(),
        account: { id: user?.id ?? null, email: user?.email ?? null, fullName: profile?.full_name ?? null, role: profile?.role ?? null },
        notificationPreferences: preferences ?? null,
      };
      downloadFile(`mealtrack-${access.exportMessData ? 'mess' : 'account'}-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
      toast.success('Backup downloaded');
    } catch {
      toast.error('Unable to create the backup file.');
    } finally { setBusy(null); }
  };

  const exportCsv = () => {
    if (!access.exportMessData) return;
    setBusy('csv');
    try {
      const tables: Array<[string, Array<Record<string, unknown>>]> = [
        ['members', members.map((member) => ({ id: member.id, name: member.name, deposit: member.deposit, mealsEaten: member.mealsEaten, profileId: member.profileId ?? '' }))],
        ['meal_logs', mealLogs.map((log) => ({ id: log.id ?? '', memberId: log.memberId, date: log.date, count: log.count, cycleId: log.cycleId }))],
        ['expenses', expenses.map((expense) => ({ id: expense.id, date: expense.date, amount: expense.amount, type: expense.type, description: expense.description, shoppedBy: expense.shoppedBy, cycleId: expense.cycleId }))],
        ['deposits', deposits.map((deposit) => ({ id: deposit.id, memberId: deposit.memberId, amount: deposit.amount, kind: deposit.kind ?? '', date: deposit.createdAt, cycleId: deposit.cycleId }))],
      ];
      const bundle = tables.map(([name, rows]) => `# ${name}\n${toCsv(rows)}`).join('\n\n');
      downloadFile(`mealtrack-csv-${stamp}.zip.csv`, bundle, 'text/csv;charset=utf-8');
      toast.success('CSV export downloaded');
    } catch {
      toast.error('Unable to create the CSV export.');
    } finally { setBusy(null); }
  };

  return (
    <SettingsCard
      icon={Database}
      overline="Preferences"
      title="Data & backup"
      description={access.exportMessData
        ? 'Download a portable copy of your mess data before destructive changes.'
        : 'Download a copy of your account information.'}
      headingId={headingId}
    >
      <div className="grid gap-3">
        <SettingRow
          label={access.exportMessData ? 'Full mess backup (JSON)' : 'My data (JSON)'}
          description={access.exportMessData
            ? 'Includes cycles, members, meal logs, expenses, deposits and preferences.'
            : 'Includes your profile and notification preferences.'}
          control={<Button type="button" size="sm" className="gap-1.5" onClick={exportJson} disabled={busy !== null}><FileJson className="h-4 w-4" />{busy === 'json' ? 'Preparing…' : 'Download JSON'}</Button>}
        />
        {access.exportMessData ? (
          <SettingRow
            label="Spreadsheet export (CSV)"
            description="Members, meal logs, expenses and deposits in plain CSV tables."
            control={<Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={exportCsv} disabled={busy !== null}><FileSpreadsheet className="h-4 w-4" />{busy === 'csv' ? 'Preparing…' : 'Download CSV'}</Button>}
          />
        ) : null}
        <div className="flex items-center gap-2 rounded-xl border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Download className="h-3.5 w-3.5 shrink-0" />Downloads are generated in your browser. Nothing is uploaded.
        </div>
        {!access.exportMessData ? <InlineNotice tone="info">Only managers can export the full mess dataset.</InlineNotice> : null}
      </div>
    </SettingsCard>
  );
}
