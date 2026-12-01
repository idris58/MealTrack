/** Account identity — migrated from profile.tsx. */

import { useEffect, useState, type FormEvent } from 'react';
import { Link2, Mail, Pencil, RefreshCw, Save, User, X } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RoleBadge } from '@/components/role-badge';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { cn, getInitials } from '@/lib/utils';
import { InlineNotice, SettingsCard, SettingRow } from '../settings-primitives';
import { settingsCopy } from '../settings-strings';
import type { SettingsAccess } from '../settings-access';

export function AccountSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { user, profile, profileLoading, refreshProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [pictureUrl, setPictureUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '');
      setPictureUrl(profile.picture_url ?? '');
    }
  }, [profile]);

  const startEdit = () => {
    setFullName(profile?.full_name ?? '');
    setPictureUrl(profile?.picture_url ?? '');
    setMessage(null);
    setError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setMessage(null);
    setError(null);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!user?.id || saving) return;
    const name = fullName.trim();
    const url = pictureUrl.trim();
    if (!name) { setError('Full name is required.'); return; }
    setSaving(true); setError(null); setMessage(null);
    try {
      const { error: rpcError } = await supabase.rpc('update_user_profile', {
        name_input: name,
        picture_url_input: url || null,
      });
      if (rpcError) throw rpcError;
      setMessage('Profile updated successfully.');
      setIsEditing(false);
      await refreshProfile();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update profile right now.');
    } finally {
      setSaving(false);
    }
  };

  const initials = getInitials(profile?.full_name, user?.email);

  if (profileLoading) {
    return (
      <SettingsCard icon={User} overline="Personal" title="Your account" description="Loading your profile…">
        <div className="space-y-3" aria-busy="true">
          <div className="h-14 w-full animate-pulse rounded-xl bg-muted" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-muted" />
        </div>
      </SettingsCard>
    );
  }

  return (
    <SettingsCard
      icon={User}
      overline="Personal"
      title={settingsCopy.sections.account.title}
      description={settingsCopy.sections.account.description}
      headingId={headingId}
      action={access.editAccount && !isEditing ? (
        <Button id="profile-edit-btn" type="button" variant="outline" size="sm" className="gap-1.5" onClick={startEdit}>
          <Pencil className="h-3.5 w-3.5" />Edit profile
        </Button>
      ) : access.editAccount ? (
        <Button id="profile-cancel-btn" type="button" variant="ghost" size="sm" className="gap-1.5" onClick={cancelEdit}>
          <X className="h-3.5 w-3.5" />Cancel
        </Button>
      ) : null}
    >
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16 shrink-0 ring-2 ring-primary/10">
          {profile?.picture_url ? <AvatarImage src={profile.picture_url} alt={profile.full_name ?? 'Avatar'} /> : null}
          <AvatarFallback className="bg-primary/10 font-heading text-xl font-semibold text-primary">
            {initials || <User className="h-6 w-6" />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-heading text-lg font-semibold">{profile?.full_name ?? '—'}</p>
            {profile ? <RoleBadge role={profile.role} /> : null}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Mail className="h-3.5 w-3.5 shrink-0" />{user?.email ?? '—'}
          </p>
        </div>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-full-name" className="text-sm font-medium">Full name</label>
            <Input id="profile-full-name" value={fullName} onChange={(event) => { setFullName(event.target.value); setError(null); }} disabled={saving} placeholder="Your name" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="profile-picture-url" className="flex items-center gap-1.5 text-sm font-medium">
              <Link2 className="h-3.5 w-3.5" />Picture URL
            </label>
            <Input id="profile-picture-url" value={pictureUrl} onChange={(event) => { setPictureUrl(event.target.value); setError(null); }} disabled={saving} placeholder="https://example.com/avatar.jpg" />
            {pictureUrl.trim() ? (
              <div className="flex items-center gap-3 rounded-xl border bg-muted/25 p-2.5">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={pictureUrl.trim()} alt="Preview" />
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials}</AvatarFallback>
                </Avatar>
                <span className="text-xs text-muted-foreground">Preview of your new picture</span>
              </div>
            ) : null}
          </div>
          <Button id="profile-save-btn" type="submit" className="gap-2" disabled={saving || !fullName.trim()}>
            {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? settingsCopy.common.saving : 'Save profile'}
          </Button>
        </form>
      ) : (
        <div className="mt-5 grid gap-3">
          <SettingRow label="Email" description="Your sign-in address cannot be changed here." control={<span className="truncate text-sm text-muted-foreground">{user?.email ?? '—'}</span>} />
          <SettingRow label="Picture URL" description="Direct image URL used for your avatar." control={<span className={cn('max-w-[16rem] truncate text-sm', profile?.picture_url ? 'text-foreground' : 'text-muted-foreground')}>{profile?.picture_url || 'Not set'}</span>} />
        </div>
      )}

      {message ? <div className="mt-4"><InlineNotice tone="success">{message}</InlineNotice></div> : null}
      {error ? <div className="mt-4"><InlineNotice tone="danger" role="alert">{error}</InlineNotice></div> : null}
    </SettingsCard>
  );
}
