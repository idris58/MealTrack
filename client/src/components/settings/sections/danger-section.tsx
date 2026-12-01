/** Destructive actions — migrated from profile.tsx, grouped last. */

import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, LogOut, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { ConfirmDialog, InlineNotice, SettingsCard, SettingRow, StatusPill } from '../settings-primitives';
import type { SettingsAccess } from '../settings-access';

type LinkedProfile = { id: string; full_name: string; role: string };

export function DangerSection({ access, headingId }: { access: SettingsAccess; headingId?: string }) {
  const { profile, signOut, refreshProfile } = useAuth();
  const [linkedProfiles, setLinkedProfiles] = useState<LinkedProfile[]>([]);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [messOpen, setMessOpen] = useState(false);
  const [messConfirm, setMessConfirm] = useState('');
  const [deletingMess, setDeletingMess] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountConfirm, setAccountConfirm] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!access.transferManager || !profile?.mess_id) return;
    let active = true;
    void supabase.from('profiles').select('id, full_name, role').eq('mess_id', profile.mess_id).neq('id', profile.id).order('full_name')
      .then(({ data }) => {
        if (!active) return;
        const candidates = (data ?? []) as LinkedProfile[];
        if (!candidates.length) { setLinkedProfiles([]); return; }
        void supabase.from('members').select('profile_id').eq('mess_id', profile.mess_id!).is('deleted_at', null).not('profile_id', 'is', null)
          .then(({ data: linked }) => {
            if (!active) return;
            const ids = new Set((linked ?? []).map((member: { profile_id: string }) => member.profile_id));
            setLinkedProfiles(candidates.filter((candidate) => ids.has(candidate.id)));
          });
      });
    return () => { active = false; };
  }, [access.transferManager, profile?.id, profile?.mess_id]);

  const clearLocalProfile = () => {
    try { if (profile?.id) localStorage.removeItem(`mealtrack-profile-${profile.id}`); } catch { /* ignore */ }
  };

  const handleTransfer = async () => {
    if (!transferTarget || transferring) return;
    setTransferring(true); setError(null);
    try {
      const { error: rpcError } = await supabase.rpc('transfer_manager', { new_manager_profile_id: transferTarget });
      if (rpcError) throw rpcError;
      toast.success('Management transferred successfully.');
      setTransferOpen(false); setTransferTarget('');
      clearLocalProfile();
      await refreshProfile();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to transfer management.');
    } finally { setTransferring(false); }
  };

  const handleLeave = async () => {
    if (leaving) return;
    setLeaving(true); setError(null);
    try {
      const { error: rpcError } = await supabase.rpc('leave_mess');
      if (rpcError) throw rpcError;
      toast.success('You have left the mess.');
      setLeaveOpen(false);
      clearLocalProfile();
      await refreshProfile();
      window.location.href = '/app/onboarding';
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to leave the mess.');
    } finally { setLeaving(false); }
  };

  const handleDeleteMess = async () => {
    if (messConfirm !== 'DELETE' || deletingMess) return;
    setDeletingMess(true); setError(null);
    try {
      const { error: rpcError } = await supabase.rpc('delete_current_mess');
      if (rpcError) throw rpcError;
      toast.success('Mess deleted.');
      setMessOpen(false); clearLocalProfile();
      await refreshProfile();
      window.location.href = '/app/onboarding';
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete the mess.');
    } finally { setDeletingMess(false); }
  };

  const handleDeleteAccount = async () => {
    if (accountConfirm !== 'DELETE' || deletingAccount) return;
    setDeletingAccount(true); setError(null);
    try {
      const { error: rpcError } = await supabase.rpc('delete_user_account');
      if (rpcError) throw rpcError;
      toast.success('Your account has been deleted.');
      setAccountOpen(false); clearLocalProfile();
      await signOut();
      window.location.href = '/app/auth';
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to delete your account.');
    } finally { setDeletingAccount(false); }
  };

  const visible = access.transferManager || access.leaveMess || access.deleteMess || access.deleteAccount;
  if (!visible) return null;

  return (
    <SettingsCard
      icon={AlertTriangle}
      overline="Danger zone"
      title="Danger zone"
      description="These actions are destructive and cannot be undone. Export a backup first."
      headingId={headingId}
      tone="rose"
      action={<StatusPill tone="negative">Irreversible</StatusPill>}
    >
      <div className="grid gap-3">
        {access.transferManager ? (
          <SettingRow
            label="Transfer manager role"
            description="Hand management to another linked member. You will be demoted to member."
            control={<Button id="transfer-manager-btn" type="button" variant="outline" size="sm" className="gap-1.5" disabled={!linkedProfiles.length} onClick={() => setTransferOpen(true)}><ArrowRightLeft className="h-3.5 w-3.5" />Transfer</Button>}
          />
        ) : null}
        {access.leaveMess ? (
          <SettingRow
            label="Leave mess"
            description="You lose access to this mess. Your records stay with the manager."
            control={<Button id="leave-mess-btn" type="button" variant="outline" size="sm" className="gap-1.5 text-destructive" onClick={() => { setError(null); setLeaveOpen(true); }} disabled={leaving}><LogOut className="h-3.5 w-3.5" />{leaving ? 'Leaving…' : 'Leave mess'}</Button>}
          />
        ) : null}
        {access.deleteMess ? (
          <SettingRow
            label="Delete mess"
            description="Erase all cycles, meals, expenses, deposits and members."
            control={<Button id="delete-mess-btn" type="button" variant="destructive" size="sm" className="gap-1.5" onClick={() => setMessOpen(true)}><Trash2 className="h-3.5 w-3.5" />Delete mess</Button>}
          />
        ) : null}
        {access.deleteAccount ? (
          <SettingRow
            label="Delete account"
            description="Permanently remove your profile and authentication account."
            control={<Button id="delete-account-btn" type="button" variant="destructive" size="sm" className="gap-1.5" onClick={() => setAccountOpen(true)}><Trash2 className="h-3.5 w-3.5" />Delete account</Button>}
          />
        ) : null}
        {error ? <InlineNotice tone="danger" role="alert">{error}</InlineNotice> : null}
      </div>

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave this mess?"
        description="You will lose access to this mess. Your existing records will remain with the manager."
        confirmLabel="Leave mess"
        destructive
        busy={leaving}
        onConfirm={() => void handleLeave()}
      >
        {error ? <InlineNotice tone="danger" role="alert">{error}</InlineNotice> : null}
      </ConfirmDialog>

      {/* Transfer */}
      <Dialog open={transferOpen} onOpenChange={(open) => { setTransferOpen(open); if (!open) setTransferTarget(''); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Transfer management?</DialogTitle><DialogDescription>You will be demoted to member. The new manager gains full control, including deleting the mess.</DialogDescription></DialogHeader>
          <div className="space-y-1.5 py-2">
            <Label>New manager</Label>
            <Select value={transferTarget} onValueChange={setTransferTarget}>
              <SelectTrigger><SelectValue placeholder="Select a linked member" /></SelectTrigger>
              <SelectContent>
                {linkedProfiles.map((candidate) => <SelectItem key={candidate.id} value={candidate.id}>{candidate.full_name}{candidate.role === 'coordinator' ? ' (Coordinator)' : ''}</SelectItem>)}
              </SelectContent>
            </Select>
            {!linkedProfiles.length ? <p className="text-xs text-muted-foreground">No linked members are available to transfer to.</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={transferring} onClick={() => setTransferOpen(false)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={transferring || !transferTarget} onClick={() => void handleTransfer()}>{transferring ? 'Working…' : 'Transfer management'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TypedDeleteDialog open={messOpen} onOpenChange={(open) => { setMessOpen(open); if (!open) setMessConfirm(''); }} title="Delete this mess?" description="All cycles, meal logs, expenses, deposits and members will be permanently erased. This cannot be undone." value={messConfirm} onChange={setMessConfirm} busy={deletingMess} onConfirm={() => void handleDeleteMess()} confirmLabel="Delete mess" />

      <TypedDeleteDialog open={accountOpen} onOpenChange={(open) => { setAccountOpen(open); if (!open) { setAccountConfirm(''); setError(null); } }} title="Delete your account?" description="Your profile, authentication account and notification settings will be permanently removed." value={accountConfirm} onChange={setAccountConfirm} busy={deletingAccount} onConfirm={() => void handleDeleteAccount()} confirmLabel="Delete account" />
    </SettingsCard>
  );
}

function TypedDeleteDialog({
  open, onOpenChange, title, description, value, onChange, busy, onConfirm, confirmLabel,
}: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string;
  value: string; onChange: (value: string) => void; busy: boolean; onConfirm: () => void; confirmLabel: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle className="text-destructive">{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
        <div className="space-y-1.5 py-2">
          <Label htmlFor="typed-delete">Type <strong className="font-mono text-destructive">DELETE</strong> to confirm</Label>
          <Input id="typed-delete" value={value} onChange={(event) => onChange(event.target.value)} placeholder="DELETE" disabled={busy} />
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" variant="destructive" disabled={busy || value !== 'DELETE'} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
