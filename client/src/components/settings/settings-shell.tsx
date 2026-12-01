/** Settings shell: sticky desktop nav, mobile tab strip, hash aliases. */

import type { ReactNode } from 'react';
import { Link } from 'wouter';
import {
  Bell, Building2, ChevronLeft, Database, KeyRound, Megaphone, Palette,
  RefreshCcw, ShieldAlert, Share2, User, type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { settingsCopy } from './settings-strings';
import type { SettingsAccess } from './settings-access';

export type SettingsSectionId =
  | 'account' | 'security' | 'appearance'
  | 'mess-details' | 'cycle-operations' | 'public-access' | 'notice-board'
  | 'notifications' | 'data-backup' | 'danger-zone';

type NavItem = {
  id: SettingsSectionId;
  label: string;
  icon: LucideIcon;
  group: 'personal' | 'mess' | 'preferences' | 'danger';
  visible: (access: SettingsAccess) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  { id: 'account', label: settingsCopy.sections.account.label, icon: User, group: 'personal', visible: (a) => a.viewAccount },
  { id: 'security', label: settingsCopy.sections.security.label, icon: KeyRound, group: 'personal', visible: (a) => a.manageSecurity },
  { id: 'appearance', label: settingsCopy.sections.appearance.label, icon: Palette, group: 'personal', visible: (a) => a.manageAppearance },
  { id: 'mess-details', label: settingsCopy.sections.messDetails.label, icon: Building2, group: 'mess', visible: (a) => a.viewMessDetails },
  { id: 'cycle-operations', label: settingsCopy.sections.cycles.label, icon: RefreshCcw, group: 'mess', visible: (a) => a.manageCycles },
  { id: 'public-access', label: settingsCopy.sections.sharing.label, icon: Share2, group: 'mess', visible: (a) => a.viewSharing },
  { id: 'notice-board', label: settingsCopy.sections.notices.label, icon: Megaphone, group: 'mess', visible: (a) => a.postNotices },
  { id: 'notifications', label: settingsCopy.sections.notifications.label, icon: Bell, group: 'preferences', visible: (a) => a.manageNotifications },
  { id: 'data-backup', label: settingsCopy.sections.data.label, icon: Database, group: 'preferences', visible: (a) => a.exportOwnData || a.exportMessData },
  { id: 'danger-zone', label: settingsCopy.sections.danger.label, icon: ShieldAlert, group: 'danger', visible: (a) => a.transferManager || a.leaveMess || a.deleteMess || a.deleteAccount },
];

const HASH_ALIASES: Record<string, SettingsSectionId> = {
  '': 'account',
  profile: 'account',
  account: 'account',
  security: 'security',
  password: 'security',
  appearance: 'appearance',
  'mess-details': 'mess-details',
  'mess-settings': 'mess-details',
  mess: 'mess-details',
  'cycle-operations': 'cycle-operations',
  cycles: 'cycle-operations',
  'public-access': 'public-access',
  sharing: 'public-access',
  'notice-board': 'notice-board',
  notices: 'notice-board',
  notifications: 'notifications',
  'data-backup': 'data-backup',
  data: 'data-backup',
  'danger-zone': 'danger-zone',
  danger: 'danger-zone',
};

export function resolveSettingsHash(hash: string): SettingsSectionId {
  const key = hash.replace(/^#/, '').trim().toLowerCase();
  return HASH_ALIASES[key] ?? 'account';
}

export function settingsHash(id: SettingsSectionId) {
  return `#${id}`;
}

function groupLabel(group: NavItem['group']) {
  return settingsCopy.groups[group];
}

export function SettingsShell({
  access,
  active,
  onNavigate,
  children,
}: {
  access: SettingsAccess;
  active: SettingsSectionId;
  onNavigate: (id: SettingsSectionId) => void;
  children: ReactNode;
}) {
  const items = NAV_ITEMS.filter((item) => item.visible(access));
  const groups = ['personal', 'mess', 'preferences', 'danger'] as const;

  return (
    <div className="space-y-5 pb-16 sm:space-y-6">
      <PageHeader icon={RefreshCcw} title={settingsCopy.header.title} description={settingsCopy.header.description}>
        <Button type="button" variant="outline" size="sm" className="h-9 shrink-0 gap-1.5" asChild>
          <Link href="/app"><ChevronLeft className="h-4 w-4" />{settingsCopy.header.done}</Link>
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Desktop nav */}
        <nav aria-label="Settings sections" className="hidden w-60 shrink-0 lg:sticky lg:top-20 lg:block">
          <div className="space-y-5 rounded-2xl border bg-card p-3 shadow-sm">
            {groups.map((group) => {
              const groupItems = items.filter((item) => item.group === group);
              if (!groupItems.length) return null;
              return (
                <div key={group} className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{groupLabel(group)}</p>
                  {groupItems.map((item) => {
                    const Icon = item.icon;
                    const selected = active === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        aria-current={selected ? 'page' : undefined}
                        onClick={(event) => { event.preventDefault(); onNavigate(item.id); }}
                        className={cn(
                          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                          selected ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />{item.label}
                      </a>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </nav>

        {/* Mobile tab strip */}
        <nav aria-label="Settings sections" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden [scrollbar-width:none]">
          {items.map((item) => {
            const Icon = item.icon;
            const selected = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={selected ? 'page' : undefined}
                onClick={(event) => { event.preventDefault(); onNavigate(item.id); }}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors',
                  selected ? 'border-primary bg-primary text-primary-foreground shadow-sm' : 'bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-3.5 w-3.5" />{item.label}
              </a>
            );
          })}
        </nav>

        <div className="min-w-0 flex-1 space-y-5 sm:space-y-6">{children}</div>
      </div>
    </div>
  );
}

export function SettingsSection({
  id,
  children,
}: {
  id: SettingsSectionId;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      {children}
    </section>
  );
}
