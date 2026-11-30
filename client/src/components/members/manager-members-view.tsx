/**
 * manager-members-view.tsx
 * Extracts the full manager/coordinator Members roster page into a standalone component.
 * Includes: DnD sortable member cards, add member, invite links, role management,
 * deposit modal, and soft-delete / undo.
 */

import { useMealActions, useMealCycles, useMealMembers, useRealtimeEvents, type Member } from '@/lib/meal-context';
import { formatMealCount } from '@/lib/display-format';
import { LOCALIZED_DECIMAL_INPUT_PATTERN, parseLocalizedDecimal } from '@/lib/localized-number';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Check, ChevronDown, Clipboard, Clock3, Copy, GripVertical, Link2, Link2Off,
  Plus, RotateCcw, Send, ShieldCheck, Trash2, Wallet, Users, UserPlus,
  Search, Grid2X2, List, Pencil,
} from 'lucide-react';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter,
  useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { UndoDeleteGhost } from '@/components/undo-delete-ghost';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { SyncBadge } from '@/components/sync-badge';
import { cn } from '@/lib/utils';
import { runMutation } from '@/lib/run-mutation';
import { toast } from 'sonner';
import { useNetworkStatus } from '@/lib/pwa';
import { PageHeader } from '@/components/page-header';
import { DepositAmountConfirmation, LARGE_DEPOSIT_THRESHOLD } from '@/components/deposit-amount-confirmation';

// ── Constants ─────────────────────────────────────────────────────────────────
const DELETE_GRACE_MS = 10 * 1000;

const memberSchema = z.object({ name: z.string().min(2, 'Name is required') });

// ── Types ─────────────────────────────────────────────────────────────────────
type MemberStatsSnapshot = { mealCost: number; utilityCost: number; totalCost: number; balance: number; mealsEaten: number };
type DeletedMemberGhost = { member: Member; stats: MemberStatsSnapshot; index: number; expiresAt: number };
type MemberInvite = {
  id: string; target_member_id: string | null; target_member_name: string | null;
  expires_at: string; created_at: string; claimed_at: string | null;
  revoked_at: string | null; status: 'active' | 'used' | 'revoked' | 'expired';
};

function inviteUrl(invite: MemberInvite) { return `${window.location.origin}/invite/${invite.id}`; }
function inviteTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

// ── Sub-forms ─────────────────────────────────────────────────────────────────
function AddMemberForm({ onClose }: { onClose: () => void }) {
  const { addMember } = useMealActions();
  const { isOnline } = useNetworkStatus();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: { name: '' },
  });
  const onSubmit = async (data: z.infer<typeof memberSchema>) => {
    if (isSubmitting || !isOnline) return;
    setIsSubmitting(true);
    try { await runMutation(async () => { await addMember(data.name); onClose(); }); } finally { setIsSubmitting(false); }
  };
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Name</FormLabel><FormControl><Input placeholder="Member Name" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        {!isOnline ? <p role="status" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">Adding a member needs a connection. Reconnect before saving.</p> : null}
        <Button type="submit" className="w-full" disabled={isSubmitting || !isOnline}>{isSubmitting ? 'Creating...' : 'Create Member'}</Button>
      </form>
    </Form>
  );
}

function DepositForm({ memberId, memberName, onClose }: { memberId: string; memberName?: string; onClose: () => void }) {
  const { addDeposit } = useMealActions();
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'add' | 'deduct'>('add');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmLarge, setShowConfirmLarge] = useState(false);

  const executeDeposit = async (val: number) => {
    setIsSubmitting(true);
    const signedAmount = mode === 'deduct' ? -Math.abs(val) : Math.abs(val);
    try {
      await runMutation(async () => {
        await addDeposit(memberId, signedAmount, undefined, undefined, mode === 'deduct' ? 'refund' : 'deposit');
        onClose();
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const val = parseLocalizedDecimal(amount);
    if (Number.isFinite(val) && val !== 0) {
      if (Math.abs(val) >= LARGE_DEPOSIT_THRESHOLD && !showConfirmLarge) {
        setShowConfirmLarge(true);
        return;
      }
      await executeDeposit(val);
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (LOCALIZED_DECIMAL_INPUT_PATTERN.test(e.target.value)) setAmount(e.target.value);
    if (showConfirmLarge) setShowConfirmLarge(false);
  };

  const handleModeChange = (nextMode: 'add' | 'deduct') => {
    setMode(nextMode);
    if (showConfirmLarge) setShowConfirmLarge(false);
  };

  const parsedVal = parseLocalizedDecimal(amount);
  const isLarge = Number.isFinite(parsedVal) && Math.abs(parsedVal) >= LARGE_DEPOSIT_THRESHOLD;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant={mode === 'add' ? 'default' : 'outline'} onClick={() => handleModeChange('add')} disabled={isSubmitting}>Add</Button>
        <Button type="button" variant={mode === 'deduct' ? 'destructive' : 'outline'} onClick={() => handleModeChange('deduct')} disabled={isSubmitting}>Deduct</Button>
      </div>
      <div className="space-y-2">
        <label className="text-sm font-medium">Amount {mode === 'deduct' ? '(deduction)' : '(deposit)'}</label>
        <Input type="text" inputMode="decimal" placeholder="0.00" value={amount} onChange={handleAmountChange} autoFocus disabled={isSubmitting} />
      </div>

      {showConfirmLarge && isLarge ? (
        <DepositAmountConfirmation
          amount={parsedVal}
          mode={mode}
          memberName={memberName}
          isSubmitting={isSubmitting}
          onEdit={() => setShowConfirmLarge(false)}
          onConfirm={() => void executeDeposit(parsedVal)}
        />
      ) : (
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : mode === 'deduct' ? 'Deduct Amount' : 'Add Deposit'}
        </Button>
      )}
    </form>
  );
}

// ── Member Card ───────────────────────────────────────────────────────────────
function MemberCard({
  member, stats, deletingMemberId, onDeposit, onDelete, onRename, profileRole,
  onCoordinatorAction, canManageRoles = false, isLinked = false, dragHandleProps, isDragging = false,
  depositDisabled = false, onClaim, claimDisabled = false,
}: {
  member: Member; stats: MemberStatsSnapshot; deletingMemberId?: string | null;
  onDeposit?: () => void; onDelete?: () => void;
  onRename?: () => void;
  profileRole?: 'manager' | 'coordinator' | 'member'; onCoordinatorAction?: () => void;
  canManageRoles?: boolean; isLinked?: boolean; dragHandleProps?: any; isDragging?: boolean;
  depositDisabled?: boolean; onClaim?: () => void; claimDisabled?: boolean;
}) {
  return (
    <Card className={`overflow-hidden transition-shadow ${isDragging ? 'shadow-xl ring-2 ring-primary/30' : ''}`}>
      <CardContent className="p-0">
        <div className="flex items-start justify-between border-b bg-secondary/20 p-4">
          <div className="flex items-center gap-3">
            {dragHandleProps ? (
              <button type="button" className="-ml-2 touch-none cursor-grab rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:cursor-grabbing" aria-label="Drag to reorder member" {...dragHandleProps}>
                <GripVertical className="h-4 w-4" />
              </button>
            ) : null}
            <Avatar><AvatarFallback className="bg-primary/10 text-primary">{member.avatar}</AvatarFallback></Avatar>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="font-bold">{member.name}</p>
              <Badge variant="outline" className={cn('inline-flex shrink-0 items-center gap-1 px-1.5 py-0 text-[10px]', isLinked ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground')}>
                {isLinked ? <Link2 className="h-3 w-3" /> : <Link2Off className="h-3 w-3" />}
                {isLinked ? 'Linked' : 'Unlinked'}
              </Badge>
            </div>
          </div>
          {(onRename || onDelete) ? (
            <div className="flex shrink-0 items-center gap-1">
            {onRename ? <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onRename} aria-label={`Rename ${member.name}`}><Pencil className="h-4 w-4" /></Button> : null}
            {onDelete ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" disabled={deletingMemberId === member.id}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this member?</AlertDialogTitle>
                  <AlertDialogDescription>{member.name} will be removed from the active mess roster. Existing meal and deposit history is preserved, and you can undo this during the countdown.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDelete} disabled={deletingMemberId === member.id}>
                    {deletingMemberId === member.id ? 'Deleting...' : 'Yes, Delete Member'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            ) : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-3 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Deposit</span>
            <div className="flex items-center gap-2">
              <span className="font-bold">৳{member.deposit.toFixed(2)}</span>
              <SyncBadge show={member.hasPendingDeposit} className="[&>span:last-child]:hidden px-1.5 py-0" />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Meals Eaten</span>
            <span className="font-medium">{formatMealCount(member.mealsEaten)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Meal Cost</span>
            <span className="font-medium">৳{stats.mealCost.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Utility Share</span>
            <span className="font-medium">৳{stats.utilityCost.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between border-t pt-3">
            <span className="font-medium">Net Balance</span>
            <span className={`text-lg font-bold ${stats.balance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {stats.balance >= 0 ? '+' : '-'}{Math.round(Math.abs(stats.balance))}
            </span>
          </div>

          {(onDeposit || onClaim || (canManageRoles && onCoordinatorAction && profileRole !== 'manager')) ? (
            <div className="flex items-center gap-2 pt-1">
              {onClaim ? (
                <Button variant="outline" className="gap-1.5 px-2.5 sm:px-3" onClick={onClaim} disabled={claimDisabled}>
                  <Link2 className="h-4 w-4 shrink-0" /><span>{claimDisabled ? 'Linking...' : "That's me"}</span>
                </Button>
              ) : null}
              {onDeposit ? (
                depositDisabled ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0} className={cn('inline-flex', (canManageRoles && onCoordinatorAction && profileRole !== 'manager') ? 'shrink-0' : 'w-full')}>
                        <Button variant="outline" className={cn('gap-1.5 px-2.5 sm:px-3', (canManageRoles && onCoordinatorAction && profileRole !== 'manager') ? 'shrink-0' : 'w-full')} disabled>
                          <Wallet className="h-4 w-4 shrink-0" /><span>Deposit</span>
                        </Button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>Start a cycle first to record this member&apos;s deposits.</TooltipContent>
                  </Tooltip>
                ) : (
                  <Button variant="outline" className={cn('gap-1.5 px-2.5 sm:px-3', (canManageRoles && onCoordinatorAction && profileRole !== 'manager') ? 'shrink-0' : 'w-full')} onClick={onDeposit}>
                    <Wallet className="h-4 w-4 shrink-0" /><span>Deposit</span>
                  </Button>
                )
              ) : null}
              {canManageRoles && onCoordinatorAction && profileRole !== 'manager' ? (
                <Button variant="outline" className="min-w-0 flex-1 gap-1.5 px-2.5 sm:px-3 text-xs sm:text-sm" onClick={onCoordinatorAction}>
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">{profileRole === 'coordinator' ? 'Remove Coordinator' : 'Make Coordinator'}</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function SortableMemberCard({
  member, stats, deletingMemberId, onDeposit, onDelete, onRename, profileRole, onCoordinatorAction, canManageRoles, canManageMembers, isLinked, depositDisabled, onClaim, claimDisabled,
}: {
  member: Member; stats: MemberStatsSnapshot; deletingMemberId?: string | null;
  onDeposit?: () => void; onDelete?: () => void;
  onRename?: () => void;
  profileRole?: 'manager' | 'coordinator' | 'member'; onCoordinatorAction?: () => void;
  canManageRoles?: boolean; canManageMembers?: boolean; isLinked?: boolean;
  depositDisabled?: boolean; onClaim?: () => void; claimDisabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: member.id, disabled: !canManageMembers });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 1 : undefined }} className={isDragging ? 'opacity-80' : undefined} {...attributes}>
      <MemberCard member={member} stats={stats} deletingMemberId={deletingMemberId} onDeposit={onDeposit} onDelete={onDelete} onRename={onRename} profileRole={profileRole} onCoordinatorAction={onCoordinatorAction} canManageRoles={canManageRoles} isLinked={isLinked} isDragging={isDragging} depositDisabled={depositDisabled} onClaim={onClaim} claimDisabled={claimDisabled} dragHandleProps={canManageMembers ? { ref: setActivatorNodeRef, ...listeners } : undefined} />
    </div>
  );
}

// ── Main Manager Members View ─────────────────────────────────────────────────
export function ManagerMembersView() {
  const { members, archivedMembers, getMemberStats } = useMealMembers();
  const { activeCycle } = useMealCycles();
  const { removeMember, restoreMember, reorderMembers, retryLoadData, updateMember } = useMealActions();
  const { profiles: profilesRevision } = useRealtimeEvents();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [depositMemberId, setDepositMemberId] = useState<string | null>(null);
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);
  const [claimingMemberId, setClaimingMemberId] = useState<string | null>(null);
  const [deletedMembers, setDeletedMembers] = useState<DeletedMemberGhost[]>([]);
  const { user, canManageMembers, canManageRoles, canManageDeposits } = useAuth();
  const [profiles, setProfiles] = useState<Array<{ id: string; full_name: string; email: string; role: 'manager' | 'coordinator' | 'member' }>>([]);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteTargetMemberId, setInviteTargetMemberId] = useState<string>('new');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [createdInvite, setCreatedInvite] = useState<MemberInvite | null>(null);
  const [inviteManagerOpen, setInviteManagerOpen] = useState(false);
  const [archivedMembersOpen, setArchivedMembersOpen] = useState(false);
  const [countdownMemberIds, setCountdownMemberIds] = useState<Set<string>>(new Set());
  const [invites, setInvites] = useState<MemberInvite[]>([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [inviteActionId, setInviteActionId] = useState<string | null>(null);
  const [copiedInviteId, setCopiedInviteId] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSort, setMemberSort] = useState<'custom' | 'name' | 'balance' | 'deposit' | 'meals'>('custom');
  const [compactView, setCompactView] = useState(false);
  const [renamingMember, setRenamingMember] = useState<Member | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameSaving, setRenameSaving] = useState(false);

  const handleRemoveMember = async (memberId: string) => {
    if (deletingMemberId) return;
    const memberIndex = members.findIndex((entry) => entry.id === memberId);
    const member = members[memberIndex];
    if (!member) return;
    const stats = getMemberStats(memberId);
    const expiresAt = Date.now() + DELETE_GRACE_MS;
    setCountdownMemberIds((prev) => new Set(prev).add(memberId));
    setDeletingMemberId(memberId);
    try {
      await removeMember(memberId);
      setDeletedMembers((prev) => [
        ...prev.filter((entry) => entry.member.id !== memberId),
        { member, stats, index: Math.max(0, memberIndex), expiresAt },
      ]);
    } catch (error) {
      setCountdownMemberIds((prev) => { const next = new Set(prev); next.delete(memberId); return next; });
      throw error;
    } finally { setDeletingMemberId(null); }
  };

  const handleUndoMember = async (memberId: string) => {
    try {
      await restoreMember(memberId);
      setDeletedMembers((prev) => prev.filter((entry) => entry.member.id !== memberId));
      setCountdownMemberIds((prev) => { const next = new Set(prev); next.delete(memberId); return next; });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not restore the member. Please try again.');
    }
  };

  const handleClaimMember = async (memberId: string) => {
    if (!user || !canManageRoles || claimingMemberId || members.some((member) => member.profileId === user.id)) return;
    setClaimingMemberId(memberId);
    try {
      const { error } = await supabase.rpc('link_member_profile', {
        member_id_input: memberId,
        profile_id_input: user.id,
      });
      if (error) throw error;
      retryLoadData();
      toast.success('Member linked to your account');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not link this member to your account.');
    } finally {
      setClaimingMemberId(null);
    }
  };

  const saveMemberName = async () => {
    if (!renamingMember || !renameValue.trim()) return;
    setRenameSaving(true);
    try {
      await updateMember(renamingMember.id, { name: renameValue.trim() });
      toast.success('Member renamed');
      setRenamingMember(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not rename this member.');
    } finally {
      setRenameSaving(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!canManageMembers) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = members.findIndex((member) => member.id === active.id);
    const newIndex = members.findIndex((member) => member.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    void reorderMembers(arrayMove(members.map((member) => member.id), oldIndex, newIndex)).catch((error) => {
      toast.error(error instanceof Error ? error.message : 'Could not save member order. Please try again.');
    });
  };

  const loadProfiles = useCallback(async () => {
    if (!user) return;
    try {
      const profilesResult = await supabase.from('profiles').select('id, full_name, email, role').order('full_name');
      if (profilesResult.error) {
        setProfilesError(`Could not load member roles: ${profilesResult.error.message}`);
        return;
      }
      setProfilesError(null);
      setProfiles((profilesResult.data ?? []).filter((p) => p.id !== user.id));
    } catch (error) {
      setProfilesError(error instanceof Error ? error.message : 'Could not load member roles. Please try again.');
    }
  }, [user]);

  // Track the set of linked profile IDs in the roster so profiles are re-fetched when a member is newly linked
  const linkedProfileIdsKey = useMemo(
    () => members.map((m) => m.profileId || '').filter(Boolean).sort().join(','),
    [members],
  );

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles, linkedProfileIdsKey, profilesRevision]);

  const toggleCoordinator = async (profileId: string, role: 'coordinator' | 'member') => {
    if (!canManageRoles || roleUpdating) return;
    setRoleUpdating(profileId);
    try {
      const { error } = await supabase.rpc('set_mess_role', { profile_id_input: profileId, role_input: role });
      if (error) throw error;
      setProfiles((current) => current.map((profile) => profile.id === profileId ? { ...profile, role } : profile));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update member role. Please try again.');
    } finally {
      setRoleUpdating(null);
    }
  };

  const loadInvites = async () => {
    if (!canManageMembers) return;
    setInvitesLoading(true);
    setInviteError(null);
    try {
      const { data, error } = await supabase.rpc('list_member_invites');
      if (error) throw error;
      setInvites((data ?? []) as MemberInvite[]);
    } catch (error) {
      setInviteError(error instanceof Error ? error.message : 'Could not load invite links. Please try again.');
    } finally {
      setInvitesLoading(false);
    }
  };

  useEffect(() => { if (inviteManagerOpen) void loadInvites(); }, [inviteManagerOpen]);

  const createInvite = async () => {
    if (creatingInvite) return;
    setCreatingInvite(true); setInviteError(null);
    const targetMemberId = inviteTargetMemberId === 'new' ? null : inviteTargetMemberId;
    const { data, error } = await supabase.rpc('create_member_invite', { target_member_id_input: targetMemberId });
    if (error) setInviteError(error.message);
    else {
      const target = targetMemberId ? members.find((member) => member.id === targetMemberId) : null;
      setCreatedInvite({ ...(data as any), target_member_id: targetMemberId, target_member_name: target?.name ?? null, status: 'active' });
      setInviteOpen(false);
      void loadInvites();
    }
    setCreatingInvite(false);
  };

  const copyInvite = async (invite: MemberInvite) => {
    try {
      await navigator.clipboard.writeText(inviteUrl(invite));
      setCopiedInviteId(invite.id);
      window.setTimeout(() => setCopiedInviteId(null), 1800);
    } catch { setInviteError('Could not copy the link. Please copy it from your browser address bar.'); }
  };

  const shareInvite = async (invite: MemberInvite) => {
    const text = invite.target_member_name ? `Join MealTrack and link your account to ${invite.target_member_name}.` : 'Join our MealTrack mess.';
    if (navigator.share) {
      try { await navigator.share({ title: 'MealTrack invitation', text, url: inviteUrl(invite) }); return; } catch { /* cancelled */ }
    }
    await copyInvite(invite);
  };

  const revokeInvite = async (inviteId: string) => {
    setInviteActionId(inviteId); setInviteError(null);
    const { error } = await supabase.rpc('revoke_member_invite', { invite_id_input: inviteId });
    if (error) setInviteError(error.message);
    else setInvites((current) => current.map((invite) => invite.id === inviteId ? { ...invite, status: 'revoked', revoked_at: new Date().toISOString() } : invite));
    setInviteActionId(null);
  };

  const memberCards = useMemo(() => {
    const cards: Array<{ type: 'member'; member: Member; index: number } | { type: 'deleted'; ghost: DeletedMemberGhost }> =
      members.map((member, index) => ({ type: 'member', member, index }));
    for (const ghost of [...deletedMembers].sort((a, b) => a.index - b.index)) {
      cards.splice(Math.min(ghost.index, cards.length), 0, { type: 'deleted', ghost });
    }
    return cards;
  }, [deletedMembers, members]);
  const managerAlreadyLinked = !!user && members.some((member) => member.profileId === user.id);
  const normalizedSearch = memberSearch.trim().toLocaleLowerCase();
  const visibleMembers = useMemo(() => {
    const filtered = members.filter((member) => member.name.toLocaleLowerCase().includes(normalizedSearch));
    if (memberSort === 'custom') return filtered;
    return [...filtered].sort((a, b) => {
      if (memberSort === 'name') return a.name.localeCompare(b.name);
      const left = getMemberStats(a.id);
      const right = getMemberStats(b.id);
      if (memberSort === 'balance') return left.balance - right.balance;
      if (memberSort === 'deposit') return b.deposit - a.deposit;
      return right.mealsEaten - left.mealsEaten;
    });
  }, [getMemberStats, memberSort, members, normalizedSearch]);
  const canReorderVisibleMembers = memberSort === 'custom' && !normalizedSearch;
  const visibleArchivedMembers = archivedMembers.filter((member) => !countdownMemberIds.has(member.id));
  const restoreArchivedMember = async (memberId: string) => {
    try {
      await restoreMember(memberId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not restore the member. Please try again.');
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <PageHeader icon={Users} title="Members" description="Manage mess members and cycle deposits.">
          {canManageMembers ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="shrink-0 gap-1.5 whitespace-nowrap shadow-sm sm:h-9">
                  <Plus className="h-4 w-4" /><span className="hidden sm:inline">Manage </span>Member<ChevronDown className="h-3.5 w-3.5 opacity-80" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuItem onSelect={() => { setInviteError(null); setInviteOpen(true); }}><Send className="h-4 w-4" />Invite Member</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setIsAddOpen(true)}><Plus className="h-4 w-4" />Add Offline Member</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setArchivedMembersOpen(true)} disabled={visibleArchivedMembers.length === 0}>
                  <RotateCcw className="h-4 w-4" />Archived Members{visibleArchivedMembers.length ? ` (${visibleArchivedMembers.length})` : ''}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setInviteManagerOpen(true)}><Clipboard className="h-4 w-4" />Manage Invite Links</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </PageHeader>
        {profilesError ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{profilesError}</p> : null}

        {/* Dialogs */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}><DialogContent><DialogHeader><DialogTitle>Add New Member</DialogTitle><DialogDescription>Add an offline member to the mess roster.</DialogDescription></DialogHeader><AddMemberForm onClose={() => setIsAddOpen(false)} /></DialogContent></Dialog>

        <Dialog open={inviteOpen} onOpenChange={(open) => { setInviteOpen(open); if (!open) { setInviteError(null); setInviteTargetMemberId('new'); } }}>
          <DialogContent className="max-w-md w-[calc(100%-2rem)] p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">Invite a member</DialogTitle>
              <DialogDescription>The invite link works once and expires in 7 days. The recipient can create an account or sign in to join.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-1 min-w-0">
              <div className="grid gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setInviteTargetMemberId('new')}
                  className={cn(
                    "group relative flex w-full min-w-0 items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                    inviteTargetMemberId === 'new'
                      ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary/25 dark:bg-primary/15"
                      : "border-border/70 bg-card hover:border-border hover:bg-muted/40 text-foreground"
                  )}
                >
                  <div className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    inviteTargetMemberId === 'new'
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground group-hover:text-foreground"
                  )}>
                    <UserPlus className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold leading-tight text-foreground">Invite a new member</p>
                      <span className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all",
                        inviteTargetMemberId === 'new'
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30"
                      )}>
                        {inviteTargetMemberId === 'new' && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground leading-normal whitespace-normal break-words">
                      Their account name will be added to your roster.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={!members.some((member) => !member.profileId)}
                  onClick={() => {
                    const firstOffline = members.find((member) => !member.profileId);
                    if (firstOffline) setInviteTargetMemberId(firstOffline.id);
                  }}
                  className={cn(
                    "group relative flex w-full min-w-0 items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                    inviteTargetMemberId !== 'new'
                      ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary/25 dark:bg-primary/15"
                      : "border-border/70 bg-card hover:border-border hover:bg-muted/40 text-foreground",
                    !members.some((member) => !member.profileId) && "opacity-50 cursor-not-allowed hover:bg-card hover:border-border/70"
                  )}
                >
                  <div className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                    inviteTargetMemberId !== 'new'
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground group-hover:text-foreground"
                  )}>
                    <Link2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold leading-tight text-foreground">Link an offline member</p>
                      <span className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-all",
                        inviteTargetMemberId !== 'new'
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/30"
                      )}>
                        {inviteTargetMemberId !== 'new' && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground leading-normal whitespace-normal break-words">
                      Keep their existing meals and deposits attached to their account.
                    </p>
                  </div>
                </button>
              </div>

              {inviteTargetMemberId !== 'new' ? (
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-medium text-muted-foreground">Select member to link</label>
                  <Select value={inviteTargetMemberId} onValueChange={setInviteTargetMemberId}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choose an offline member" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.filter((member) => !member.profileId).map((member) => (
                        <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}

              {inviteError ? <p className="text-sm text-destructive">{inviteError}</p> : null}

              <Button
                className="w-full h-10 font-semibold shadow-xs"
                disabled={creatingInvite}
                onClick={() => void createInvite()}
              >
                {creatingInvite ? 'Creating link...' : 'Create invite link'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={!!createdInvite} onOpenChange={(open) => !open && setCreatedInvite(null)}>
          <DialogContent><DialogHeader><DialogTitle>Invite link ready</DialogTitle><DialogDescription>Share this one-time link with its intended recipient before it expires.</DialogDescription></DialogHeader>
            {createdInvite ? <div className="space-y-4">
              <div className="rounded-xl border bg-muted/40 p-4 text-sm">
                <p className="font-semibold">{createdInvite.target_member_name ? `For ${createdInvite.target_member_name}` : 'For a new member'}</p>
                <p className="mt-1 text-muted-foreground">One use only · expires {inviteTime(createdInvite.expires_at)}</p>
                <p className="mt-3 break-all rounded-md bg-background p-2 font-mono text-xs">{inviteUrl(createdInvite)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => void copyInvite(createdInvite)}>{copiedInviteId === createdInvite.id ? <><Check className="h-4 w-4" />Copied</> : <><Copy className="h-4 w-4" />Copy link</>}</Button>
                <Button variant="outline" onClick={() => void shareInvite(createdInvite)}><Send className="h-4 w-4" />Share</Button>
              </div>
            </div> : null}
          </DialogContent>
        </Dialog>

        <Dialog open={inviteManagerOpen} onOpenChange={setInviteManagerOpen}>
          <DialogContent size="lg"><DialogHeader><DialogTitle>Invite links</DialogTitle><DialogDescription>Manage one-time member invitations, which expire after 7 days.</DialogDescription></DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">Links are one-time and expire after 7 days.</p>
              {inviteError ? <p className="text-sm text-destructive">{inviteError}</p> : null}
              {invitesLoading ? <p className="py-6 text-center text-sm text-muted-foreground">Loading invite links...</p> : invites.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No invite links yet.</p> : (
                <div className="max-h-[55vh] space-y-2 overflow-y-auto">
                  {invites.map((invite) => (
                    <div key={invite.id} className="rounded-xl border p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{invite.target_member_name ? `Link ${invite.target_member_name}` : 'New member invite'}</p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5" />{invite.status === 'active' ? `Expires ${inviteTime(invite.expires_at)}` : `${invite.status[0].toUpperCase()}${invite.status.slice(1)}${invite.claimed_at ? ` ${inviteTime(invite.claimed_at)}` : ''}`}</p>
                        </div>
                        <span className={`rounded-full px-2 py-1 text-xs font-medium ${invite.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'}`}>{invite.status}</span>
                      </div>
                      {invite.status === 'active' ? (
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => void copyInvite(invite)}>{copiedInviteId === invite.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} Copy</Button>
                          <Button size="sm" variant="outline" onClick={() => void shareInvite(invite)}><Send className="h-4 w-4" />Share</Button>
                          <Button size="sm" variant="ghost" className="ml-auto text-destructive" disabled={inviteActionId === invite.id} onClick={() => void revokeInvite(invite.id)}><Trash2 className="h-4 w-4" />Revoke</Button>
                        </div>
                      ) : (
                        <Button size="sm" variant="ghost" className="mt-3" onClick={() => { setInviteManagerOpen(false); setInviteTargetMemberId(invite.target_member_id ?? 'new'); setInviteOpen(true); }}><RotateCcw className="h-4 w-4" />Create replacement</Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={archivedMembersOpen} onOpenChange={setArchivedMembersOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Archived members</DialogTitle><DialogDescription>Historical meal and deposit records are preserved. Restore a member to add them back to the active roster.</DialogDescription></DialogHeader>
            {visibleArchivedMembers.length === 0 ? (
              <p className="py-5 text-center text-sm text-muted-foreground">No archived members.</p>
            ) : (
              <div className="max-h-[55vh] divide-y overflow-y-auto rounded-xl border">
                {visibleArchivedMembers.map((member) => (
                  <div key={member.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{member.name}</p>
                      <p className="text-xs text-muted-foreground">Historical records retained</p>
                    </div>
                    <Button size="sm" variant="outline" className="shrink-0" onClick={() => void restoreArchivedMember(member.id)}>
                      <RotateCcw className="h-4 w-4" />Restore
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Member list / empty states */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Search members" className="pl-9" aria-label="Search members" />
          </div>
          <div className="flex items-center gap-2">
            <Select value={memberSort} onValueChange={(value) => setMemberSort(value as typeof memberSort)}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Sort members" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="custom">Roster order</SelectItem>
                <SelectItem value="name">Name A–Z</SelectItem>
                <SelectItem value="balance">Balance: owing first</SelectItem>
                <SelectItem value="deposit">Highest deposit</SelectItem>
                <SelectItem value="meals">Most meals</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex rounded-lg border p-0.5" aria-label="Member display style">
              <Button type="button" size="icon" variant={compactView ? 'ghost' : 'secondary'} className="h-8 w-8" aria-label="Card view" aria-pressed={!compactView} onClick={() => setCompactView(false)}><Grid2X2 className="h-4 w-4" /></Button>
              <Button type="button" size="icon" variant={compactView ? 'secondary' : 'ghost'} className="h-8 w-8" aria-label="Compact list view" aria-pressed={compactView} onClick={() => setCompactView(true)}><List className="h-4 w-4" /></Button>
            </div>
          </div>
        </div>
        {members.length === 0 ? (
          <Card className="border-dashed border-2 flex flex-col items-center justify-center p-8 text-center bg-card/50 backdrop-blur-sm min-h-[350px] animate-in fade-in-50 duration-300">
            <div className="rounded-full bg-gradient-to-br from-primary/10 to-primary/5 p-4 mb-4 ring-8 ring-primary/5 text-primary"><Users className="h-10 w-10 text-primary animate-pulse" /></div>
            <h3 className="font-heading text-lg font-bold text-foreground">No members in this mess yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm mt-2 mb-6 leading-relaxed">Add people to your mess roster anytime. Meal and deposit tracking will be available when a cycle is active.</p>
            <Button className="gap-2 shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-transform bg-primary hover:bg-primary/95 text-primary-foreground font-semibold" onClick={() => setIsAddOpen(true)}><Plus className="h-4 w-4" />Add Your First Member</Button>
          </Card>
        ) : (
          compactView ? (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full min-w-[650px] text-sm">
                <thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr><th className="px-4 py-3 font-medium">Member</th><th className="px-4 py-3 text-right font-medium">Deposit</th><th className="px-4 py-3 text-right font-medium">Meals</th><th className="px-4 py-3 text-right font-medium">Balance</th><th className="px-4 py-3 text-right font-medium">Actions</th></tr></thead>
                <tbody className="divide-y">
                  {visibleMembers.map((member) => {
                    const stats = getMemberStats(member.id);
                    return <tr key={member.id}>
                      <td className="px-4 py-3 font-medium"><span className="inline-flex flex-wrap items-center gap-1.5">{member.name}<Badge variant="outline" className={cn('inline-flex items-center gap-1 px-1.5 py-0 text-[10px]', member.profileId ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground')}>{member.profileId ? <Link2 className="h-3 w-3" /> : <Link2Off className="h-3 w-3" />}{member.profileId ? 'Linked' : 'Unlinked'}</Badge></span></td>
                      <td className="px-4 py-3 text-right tabular-nums">৳{member.deposit.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatMealCount(member.mealsEaten)}</td>
                      <td className={cn('px-4 py-3 text-right font-semibold tabular-nums', stats.balance >= 0 ? 'text-emerald-600' : 'text-red-600')}>{stats.balance >= 0 ? '+' : '−'}৳{Math.round(Math.abs(stats.balance))}</td>
                      <td className="px-4 py-2"><div className="flex justify-end gap-1">
                        {canManageMembers ? <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Rename ${member.name}`} onClick={() => { setRenamingMember(member); setRenameValue(member.name); }}><Pencil className="h-4 w-4" /></Button> : null}
                        {canManageDeposits ? <Button size="sm" variant="outline" disabled={!activeCycle} onClick={() => setDepositMemberId(member.id)}>Deposit</Button> : null}
                        {canManageMembers ? <AlertDialog>
                          <AlertDialogTrigger asChild><Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" aria-label={`Delete ${member.name}`}><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                          <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this member?</AlertDialogTitle><AlertDialogDescription>{member.name} will be removed from the active roster. Existing history is preserved, and you can undo during the countdown.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => void handleRemoveMember(member.id)}>Delete member</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
                        </AlertDialog> : null}
                      </div></td>
                    </tr>;
                  })}
                </tbody>
              </table>
              {deletedMembers.map(({ member, expiresAt }) => (
                <UndoDeleteGhost key={`compact-deleted-${member.id}`} message={`Member '${member.name}' deleted.`} expiresAt={expiresAt} onUndo={() => void handleUndoMember(member.id)} onExpired={() => setDeletedMembers((current) => current.filter((entry) => entry.member.id !== member.id))} className="m-2">
                  <div className="p-3 text-sm font-medium">{member.name}</div>
                </UndoDeleteGhost>
              ))}
            </div>
          ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={visibleMembers.map((member) => member.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {canReorderVisibleMembers ? memberCards.map((item) => {
                  if (item.type === 'deleted') {
                    const { ghost } = item;
                    return <UndoDeleteGhost key={`deleted-${ghost.member.id}`} message={`Member '${ghost.member.name}' deleted.`} expiresAt={ghost.expiresAt} onUndo={() => void handleUndoMember(ghost.member.id)} onExpired={() => {
                      setDeletedMembers((prev) => prev.filter((entry) => entry.member.id !== ghost.member.id));
                      setCountdownMemberIds((prev) => { const next = new Set(prev); next.delete(ghost.member.id); return next; });
                    }} className="min-h-full"><MemberCard member={ghost.member} stats={ghost.stats} /></UndoDeleteGhost>;
                  }
                  const stats = getMemberStats(item.member.id);
                  const linkedProfile = profiles.find((profile) => profile.id === item.member.profileId);
                  const coordinatorAction = canManageRoles && linkedProfile && linkedProfile.role !== 'manager' ? () => void toggleCoordinator(linkedProfile.id, linkedProfile.role === 'coordinator' ? 'member' : 'coordinator') : undefined;
                  return <SortableMemberCard key={item.member.id} member={item.member} stats={stats} onDeposit={canManageDeposits ? () => setDepositMemberId(item.member.id) : undefined} depositDisabled={!activeCycle} onDelete={canManageMembers ? () => handleRemoveMember(item.member.id) : undefined} onRename={canManageMembers ? () => { setRenamingMember(item.member); setRenameValue(item.member.name); } : undefined} profileRole={linkedProfile?.role} onCoordinatorAction={coordinatorAction} canManageRoles={canManageRoles} canManageMembers={canManageMembers && canReorderVisibleMembers} isLinked={!!item.member.profileId} onClaim={canManageRoles && user && !managerAlreadyLinked && !item.member.profileId ? () => void handleClaimMember(item.member.id) : undefined} claimDisabled={claimingMemberId === item.member.id} />;
                }) : visibleMembers.map((member) => {
                  const linkedProfile = profiles.find((profile) => profile.id === member.profileId);
                  const coordinatorAction = canManageRoles && linkedProfile && linkedProfile.role !== 'manager' ? () => void toggleCoordinator(linkedProfile.id, linkedProfile.role === 'coordinator' ? 'member' : 'coordinator') : undefined;
                  return <MemberCard key={member.id} member={member} stats={getMemberStats(member.id)} onDeposit={canManageDeposits ? () => setDepositMemberId(member.id) : undefined} depositDisabled={!activeCycle} onDelete={canManageMembers ? () => void handleRemoveMember(member.id) : undefined} onRename={canManageMembers ? () => { setRenamingMember(member); setRenameValue(member.name); } : undefined} profileRole={linkedProfile?.role} onCoordinatorAction={coordinatorAction} canManageRoles={canManageRoles} isLinked={!!member.profileId} onClaim={canManageRoles && user && !managerAlreadyLinked && !member.profileId ? () => void handleClaimMember(member.id) : undefined} claimDisabled={claimingMemberId === member.id} />;
                })}
              </div>
            </SortableContext>
          </DndContext>
          )
        )}

        <Dialog open={!!renamingMember} onOpenChange={(open) => !open && setRenamingMember(null)}>
          <DialogContent><DialogHeader><DialogTitle>Rename member</DialogTitle><DialogDescription>Update this name across the mess roster and future records.</DialogDescription></DialogHeader>
            <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void saveMemberName(); }}>
              <Input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} maxLength={80} aria-label="Member name" />
              <Button type="submit" className="w-full" disabled={renameSaving || renameValue.trim().length < 2}>{renameSaving ? 'Saving...' : 'Save name'}</Button>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={!!depositMemberId} onOpenChange={(open) => !open && setDepositMemberId(null)}>
          <DialogContent><DialogHeader><DialogTitle>Manage Deposit</DialogTitle><DialogDescription>Record a payment or adjustment to this member’s cycle balance.</DialogDescription></DialogHeader>
            {depositMemberId && (
              <DepositForm
                memberId={depositMemberId}
                memberName={members.find((m) => m.id === depositMemberId)?.name}
                onClose={() => setDepositMemberId(null)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
