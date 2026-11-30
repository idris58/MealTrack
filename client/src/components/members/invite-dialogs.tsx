/**
 * Invite creation, share and invite-link management dialogs.
 */

import { useState } from 'react';
import { Check, Clock3, Copy, Link2, RotateCcw, Send, Trash2, UserPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Member } from '@/lib/meal-context';
import { inviteTime, inviteUrl, type MemberInvite } from './manager-members-types';

const STATUS_STYLE: Record<MemberInvite['status'], string> = {
  active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  used: 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400',
  revoked: 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400',
  expired: 'border-border bg-muted text-muted-foreground',
};

export function InviteDialog({
  open, onOpenChange, members, targetMemberId, onTargetChange, error, creating, onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  targetMemberId: string;
  onTargetChange: (id: string) => void;
  error: string | null;
  creating: boolean;
  onCreate: () => void;
}) {
  const offlineMembers = members.filter((member) => !member.profileId);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md w-[calc(100%-2rem)] p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">Invite a member</DialogTitle>
          <DialogDescription>
            The invite link works once and expires in 7 days. The recipient can create an account or sign in to join.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-1">
          <div className="grid gap-2.5">
            <ChoiceCard
              selected={targetMemberId === 'new'}
              icon={UserPlus}
              title="Invite a new member"
              description="Their account name will be added to your roster."
              onClick={() => onTargetChange('new')}
            />
            <ChoiceCard
              selected={targetMemberId !== 'new'}
              icon={Link2}
              title="Link an offline member"
              description="Keep their existing meals and deposits attached to their account."
              disabled={offlineMembers.length === 0}
              onClick={() => { if (offlineMembers[0]) onTargetChange(offlineMembers[0].id); }}
            />
          </div>

          {targetMemberId !== 'new' ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="invite-target">Select member to link</label>
              <Select value={targetMemberId} onValueChange={onTargetChange}>
                <SelectTrigger id="invite-target" className="w-full"><SelectValue placeholder="Choose an offline member" /></SelectTrigger>
                <SelectContent>
                  {offlineMembers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p> : null}

          <Button className="h-10 w-full font-semibold shadow-xs" disabled={creating} onClick={() => void onCreate()}>
            {creating ? 'Creating link…' : 'Create invite link'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceCard({
  selected, icon: Icon, title, description, disabled, onClick,
}: {
  selected: boolean;
  icon: typeof UserPlus;
  title: string;
  description: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'group flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all',
        selected
          ? 'border-primary bg-primary/8 ring-1 ring-primary/25 dark:bg-primary/15'
          : 'border-border/70 bg-card hover:border-primary/40 hover:bg-muted/40',
        disabled && 'cursor-not-allowed opacity-50 hover:border-border/70 hover:bg-card',
      )}
    >
      <span className={cn(
        'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
        selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground group-hover:text-foreground',
      )}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold leading-tight">{title}</span>
          <span className={cn(
            'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all',
            selected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/30',
          )}>
            {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
          </span>
        </span>
        <span className="mt-1 block text-xs leading-normal text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

export function CreatedInviteDialog({
  invite, copiedInviteId, onOpenChange, onCopy, onShare,
}: {
  invite: MemberInvite | null;
  copiedInviteId: string | null;
  onOpenChange: (open: boolean) => void;
  onCopy: (invite: MemberInvite) => void;
  onShare: (invite: MemberInvite) => void;
}) {
  return (
    <Dialog open={!!invite} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite link ready</DialogTitle>
          <DialogDescription>Share this one-time link with its intended recipient before it expires.</DialogDescription>
        </DialogHeader>
        {invite ? (
          <div className="space-y-4">
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="font-heading font-semibold">{invite.target_member_name ? `For ${invite.target_member_name}` : 'For a new member'}</p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />One use only · expires {inviteTime(invite.expires_at)}
              </p>
              <p className="mt-3 break-all rounded-lg border bg-background p-2.5 font-mono text-xs">{inviteUrl(invite)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => onCopy(invite)}>
                {copiedInviteId === invite.id ? <><Check className="h-4 w-4" />Copied</> : <><Copy className="h-4 w-4" />Copy link</>}
              </Button>
              <Button variant="outline" onClick={() => onShare(invite)}><Send className="h-4 w-4" />Share</Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function InviteManagerDialog({
  open, onOpenChange, invites, loading, error, copiedInviteId, actionId,
  onCopy, onShare, onRevoke, onReplace,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invites: MemberInvite[];
  loading: boolean;
  error: string | null;
  copiedInviteId: string | null;
  actionId: string | null;
  onCopy: (invite: MemberInvite) => void;
  onShare: (invite: MemberInvite) => void;
  onRevoke: (inviteId: string) => void;
  onReplace: (invite: MemberInvite) => void;
}) {
  const [revokeId, setRevokeId] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Invite links</DialogTitle>
          <DialogDescription>Manage one-time member invitations, which expire after 7 days.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p> : null}
          {loading ? (
            <div className="space-y-2 py-2" aria-busy="true">
              {[0, 1].map((index) => <div key={index} className="h-24 rounded-xl border bg-muted/20" />)}
            </div>
          ) : invites.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-center">
              <Link2 className="h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">No invite links yet.</p>
            </div>
          ) : (
            <div className="max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
              {invites.map((invite) => (
                <div key={invite.id} className="rounded-xl border bg-card p-3.5 shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-semibold">
                        {invite.target_member_name ? `Link for ${invite.target_member_name}` : 'New member invite'}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock3 className="h-3.5 w-3.5 shrink-0" />
                        {invite.status === 'active'
                          ? `Expires ${inviteTime(invite.expires_at)}`
                          : `${invite.status[0].toUpperCase()}${invite.status.slice(1)}${invite.claimed_at ? ` ${inviteTime(invite.claimed_at)}` : ''}`}
                      </p>
                    </div>
                    <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize', STATUS_STYLE[invite.status])}>
                      {invite.status}
                    </span>
                  </div>
                  {invite.status === 'active' ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => onCopy(invite)}>
                        {copiedInviteId === invite.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedInviteId === invite.id ? 'Copied' : 'Copy'}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onShare(invite)}><Send className="h-3.5 w-3.5" />Share</Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-destructive hover:text-destructive"
                        disabled={actionId === invite.id}
                        onClick={() => setRevokeId(invite.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />Revoke
                      </Button>
                    </div>
                  ) : (
                    <Button size="sm" variant="ghost" className="mt-2" onClick={() => onReplace(invite)}>
                      <RotateCcw className="h-3.5 w-3.5" />Create replacement
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>

      <AlertDialog open={!!revokeId} onOpenChange={(open) => !open && setRevokeId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this invite link?</AlertDialogTitle>
            <AlertDialogDescription>The link will stop working immediately and cannot be restored. You can create a replacement link instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (revokeId) onRevoke(revokeId); }}
            >
              Revoke link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
