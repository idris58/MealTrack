/** Theme and language controls, shared with the header. */

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Languages, Monitor, Moon, Palette, Sun } from 'lucide-react';

import { LocaleToggle } from '@/components/locale-toggle';
import { cn } from '@/lib/utils';
import { SettingsCard, SettingRow } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

const THEMES = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
] as const;

export function AppearanceSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const activeTheme = mounted ? theme ?? 'system' : 'system';

  if (!access.manageAppearance) return null;

  return (
    <SettingsCard
      icon={Palette}
      overline="Personal"
      title="Appearance"
      description="Theme and language for this browser. The header toggle follows your theme choice."
      headingId={headingId}
    >
      <div className="grid gap-3">
        <SettingRow
          label="Theme"
          description="System follows your device setting automatically."
          control={
            <div className="flex gap-1 rounded-xl border bg-muted/40 p-0.5" role="group" aria-label="Theme">
              {THEMES.map(({ value, label, icon: Icon }) => {
                const selected = activeTheme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTheme(value)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                      selected ? 'bg-background text-foreground shadow-sm ring-1 ring-border/60' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />{label}
                  </button>
                );
              })}
            </div>
          }
        />
        <SettingRow
          label="Language"
          description="Choose English or বাংলা for the app interface."
          control={<LocaleToggle />}
        />
        <div className="flex items-center gap-2 rounded-xl border bg-muted/25 px-3.5 py-2.5 text-xs text-muted-foreground">
          <Languages className="h-3.5 w-3.5 shrink-0" />Your choice is saved in this browser and applied across the app.
        </div>
      </div>
    </SettingsCard>
  );
}
