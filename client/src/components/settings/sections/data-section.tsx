/** Real data export — JSON backup plus CSV tables, no new dependencies. */

import { useRef, useState } from 'react';
import { Database, Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/lib/auth-context';
import { useMealActions, useMealMembers, useMealRows } from '@/lib/meal-context';
import { useNotificationPreferences } from '@/lib/notification-preferences-context';
import { supabase } from '@/lib/supabase';
import { broadcastSharedUpdate } from '@/lib/shared-update';
import { InlineNotice, SettingsCard, SettingRow } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

type BackupPayload = {
  format?: string;
  version?: number;
  cycles: unknown[];
  members: unknown[];
  archivedMembers?: unknown[];
  expenses: unknown[];
  deposits: unknown[];
  mealLogs: unknown[];
  [key: string]: unknown;
};

const MAX_BACKUP_FILE_BYTES = 25 * 1024 * 1024;

function parseBackup(value: unknown): BackupPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Choose a MealTrack mess backup in JSON format.');
  }
  const payload = value as Record<string, unknown>;
  if (payload.format && payload.format !== 'mealtrack-mess-backup') {
    throw new Error('This JSON file is not a MealTrack mess backup.');
  }
  if (payload.version !== undefined && payload.version !== 1) {
    throw new Error('This backup version is not supported.');
  }
  for (const key of ['cycles', 'members', 'expenses', 'deposits', 'mealLogs']) {
    if (payload[key] !== undefined && !Array.isArray(payload[key])) {
      throw new Error(`The backup has an invalid ${key} section.`);
    }
  }
  if (!Array.isArray(payload.cycles) || !Array.isArray(payload.members)) {
    throw new Error('This file does not contain mess cycles and members.');
  }
  if (payload.archivedMembers !== undefined && !Array.isArray(payload.archivedMembers)) {
    throw new Error('The backup has an invalid archived members section.');
  }
  return {
    ...payload,
    cycles: payload.cycles,
    members: payload.members,
    archivedMembers: Array.isArray(payload.archivedMembers) ? payload.archivedMembers : [],
    expenses: Array.isArray(payload.expenses) ? payload.expenses : [],
    deposits: Array.isArray(payload.deposits) ? payload.deposits : [],
    mealLogs: Array.isArray(payload.mealLogs) ? payload.mealLogs : [],
  } as BackupPayload;
}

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
  const { retryLoadData } = useMealActions();
  const { members } = useMealMembers();
  const { expenses, deposits, mealLogs } = useMealRows();
  const { preferences } = useNotificationPreferences();
  const [busy, setBusy] = useState<string | null>(null);
  const [importBackup, setImportBackup] = useState<BackupPayload | null>(null);
  const [importFileName, setImportFileName] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stamp = new Date().toISOString().slice(0, 10);

  const exportJson = async () => {
    setBusy('json');
    try {
      let payload: unknown;
      if (access.exportMessData) {
        const { data, error } = await supabase.rpc('get_mess_backup');
        if (error) throw error;
        if (!data) throw new Error('No backup data was returned.');
        payload = data;
      } else {
        payload = {
          exportedAt: new Date().toISOString(),
          account: { id: user?.id ?? null, email: user?.email ?? null, fullName: profile?.full_name ?? null, role: profile?.role ?? null },
          notificationPreferences: preferences ?? null,
        };
      }
      downloadFile(`mealtrack-${access.exportMessData ? 'mess' : 'account'}-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json');
      toast.success('Backup downloaded');
    } catch {
      toast.error('Unable to create the backup file.');
    } finally { setBusy(null); }
  };

  const handleBackupFile = async (file?: File) => {
    if (!file) return;
    setImportError(null);
    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setImportError('Backup files must be 25 MB or smaller.');
      return;
    }
    try {
      const parsed = parseBackup(JSON.parse(await file.text()) as unknown);
      setImportBackup(parsed);
      setImportFileName(file.name);
      setImportOpen(true);
    } catch (caught) {
      setImportBackup(null);
      setImportFileName('');
      setImportError(caught instanceof Error ? caught.message : 'Could not read this backup file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const importJson = async () => {
    if (!importBackup || busy) return;
    setBusy('import');
    setImportError(null);
    try {
      const { data, error } = await supabase.rpc('import_mess_backup', { backup_input: importBackup });
      if (error) throw error;
      const result = data as { cycles?: number; members?: number; expenses?: number; deposits?: number; mealLogs?: number } | null;
      const count = (result?.cycles ?? 0) + (result?.members ?? 0) + (result?.expenses ?? 0) + (result?.deposits ?? 0) + (result?.mealLogs ?? 0);
      setImportOpen(false);
      setImportBackup(null);
      setImportFileName('');
      toast.success(count ? `Imported ${count} new records. Existing records were kept.` : 'No new records to import. Existing records were kept.');
      retryLoadData();
      void broadcastSharedUpdate();
    } catch (caught) {
      setImportError(caught instanceof Error ? caught.message : 'Unable to import this backup.');
    } finally {
      setBusy(null);
    }
  };

  const previewCount = (key: 'cycles' | 'members' | 'expenses' | 'deposits' | 'mealLogs') => {
    if (!importBackup) return 0;
    return key === 'members'
      ? importBackup.members.length + (importBackup.archivedMembers?.length ?? 0)
      : importBackup[key].length;
  };
  const hasBackupMessSettings = Boolean(
    importBackup?.mess
      && typeof importBackup.mess === 'object'
      && !Array.isArray(importBackup.mess)
      && 'timezone' in importBackup.mess
      && 'utilitySplitPolicy' in importBackup.mess,
  );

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
            ? 'Includes full cycle history, members, meal logs, expenses, deposits and mess settings.'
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
        {access.exportMessData ? (
          <SettingRow
            label="Import mess backup (JSON)"
            description="Merge a MealTrack backup. Existing or conflicting records are skipped."
            control={(
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  aria-label="Choose MealTrack JSON backup"
                  onChange={(event) => void handleBackupFile(event.target.files?.[0])}
                />
                <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={busy !== null} onClick={() => fileInputRef.current?.click()}>
                  <FileJson className="h-4 w-4" />Choose JSON
                </Button>
              </>
            )}
          />
        ) : null}
        <div className="flex items-center gap-2 rounded-xl border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Download className="h-3.5 w-3.5 shrink-0" />Exports are downloaded to your device. Importing sends the selected backup to this mess.
        </div>
        {!access.exportMessData ? <InlineNotice tone="info">Only managers can export the full mess dataset.</InlineNotice> : null}
        {importError && !importOpen ? <InlineNotice tone="danger" role="alert">{importError}</InlineNotice> : null}
      </div>

      <Dialog open={importOpen} onOpenChange={(open) => { if (!open && busy !== 'import') { setImportOpen(false); setImportError(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review backup import</DialogTitle>
            <DialogDescription>Selected file: {importFileName}. This will add missing records to the current mess without replacing existing records.</DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border bg-muted/25 p-4 text-sm">
            <p className="font-semibold">Records in this backup</p>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-muted-foreground">
              <li>{previewCount('cycles')} cycles</li>
              <li>{previewCount('members')} members</li>
              <li>{previewCount('mealLogs')} meal logs</li>
              <li>{previewCount('expenses')} expenses</li>
              <li>{previewCount('deposits')} deposits</li>
            </ul>
          </div>
          <InlineNotice tone="warning">
            Existing or conflicting records are skipped. If this backup has a different active cycle, close the current cycle first.
            {hasBackupMessSettings ? ' The backup’s time zone and utility policy will be applied.' : ' This older backup does not contain mess settings.'}
          </InlineNotice>
          {importError ? <InlineNotice tone="danger" role="alert">{importError}</InlineNotice> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={busy === 'import'} onClick={() => setImportOpen(false)}>Cancel</Button>
            <Button type="button" onClick={() => void importJson()} disabled={busy !== null || !importBackup}>
              {busy === 'import' ? 'Importing…' : 'Import backup'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SettingsCard>
  );
}
