/** Single Settings destination with persistent section navigation. */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';

import { useAuth } from '@/lib/auth-context';
import { useMealActions } from '@/lib/meal-context';
import { useNetworkStatus } from '@/lib/pwa';
import { getSettingsAccess } from '@/components/settings/settings-access';
import {
  resolveSettingsHash, SettingsSection, SettingsShell, settingsHash,
  type SettingsSectionId,
} from '@/components/settings/settings-shell';
import { InlineNotice, SettingsSkeleton } from '@/components/settings/settings-primitives';
import { AccountSection } from '@/components/settings/sections/account-section';
import { SecuritySection } from '@/components/settings/sections/security-section';
import { AppearanceSection } from '@/components/settings/sections/appearance-section';
import { MessDetailsSection } from '@/components/settings/sections/mess-details-section';
import { CycleSection } from '@/components/settings/sections/cycle-section';
import { SharingSection } from '@/components/settings/sections/sharing-section';
import { NoticesSection } from '@/components/settings/sections/notices-section';
import { NotificationsSection } from '@/components/settings/sections/notifications-section';
import { DataSection } from '@/components/settings/sections/data-section';
import { DangerSection } from '@/components/settings/sections/danger-section';

export default function SettingsPage() {
  const { profile, profileLoading } = useAuth();
  const { retryLoadData } = useMealActions();
  const { isOnline } = useNetworkStatus();
  const [location] = useLocation();
  const [active, setActive] = useState<SettingsSectionId>(() => resolveSettingsHash(window.location.hash));

  const access = useMemo(() => getSettingsAccess(profile?.role), [profile?.role]);

  useEffect(() => {
    const sync = () => {
      const hash = location.includes('#') ? location.slice(location.indexOf('#')) : window.location.hash;
      const canonical = resolveSettingsHash(hash);
      setActive(canonical);
      if (window.location.hash !== settingsHash(canonical)) {
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${settingsHash(canonical)}`);
      }
      document.getElementById(canonical)?.scrollIntoView({ block: 'start' });
    };
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [location]);

  const navigate = useCallback((id: SettingsSectionId) => {
    setActive(id);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${settingsHash(id)}`);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  if (profileLoading) return <SettingsSkeleton />;

  return (
    <SettingsShell access={access} active={active} onNavigate={navigate}>
      {!isOnline ? (
        <InlineNotice tone="warning" onRetry={() => retryLoadData()}>
          You’re offline. Settings are read-only until you reconnect; pending changes will not be saved.
        </InlineNotice>
      ) : null}

      <SettingsSection id="account">
        <AccountSection access={access} headingId="account-heading" />
      </SettingsSection>
      <SettingsSection id="security">
        <SecuritySection access={access} headingId="security-heading" />
      </SettingsSection>
      <SettingsSection id="appearance">
        <AppearanceSection access={access} headingId="appearance-heading" />
      </SettingsSection>

      {access.viewMessDetails ? (
        <SettingsSection id="mess-details">
          <MessDetailsSection access={access} headingId="mess-details-heading" />
        </SettingsSection>
      ) : null}
      {access.manageCycles ? (
        <SettingsSection id="cycle-operations">
          <CycleSection access={access} headingId="cycle-operations-heading" />
        </SettingsSection>
      ) : null}
      {access.viewSharing ? (
        <SettingsSection id="public-access">
          <SharingSection access={access} headingId="public-access-heading" />
        </SettingsSection>
      ) : null}
      {access.postNotices ? (
        <SettingsSection id="notice-board">
          <NoticesSection access={access} headingId="notice-board-heading" />
        </SettingsSection>
      ) : null}

      <SettingsSection id="notifications">
        <NotificationsSection access={access} headingId="notifications-heading" />
      </SettingsSection>
      <SettingsSection id="data-backup">
        <DataSection access={access} headingId="data-backup-heading" />
      </SettingsSection>
      <SettingsSection id="danger-zone">
        <DangerSection access={access} headingId="danger-zone-heading" />
      </SettingsSection>
    </SettingsShell>
  );
}
