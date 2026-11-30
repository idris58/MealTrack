/**
 * manager-members-view.tsx
 * Manager/coordinator roster page: state, handlers and composition of the
 * premium Members UI sub-components.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter,
  useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { toast } from 'sonner';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import {
  useMealActions, useMealCycles, useMealMembers, useMealStatus, useRealtimeEvents,
  type Member,
} from '@/lib/meal-context';
import { useNetworkStatus } from '@/lib/pwa';
import { TooltipProvider } from '@/components/ui/tooltip';
import { UndoDeleteGhost } from '@/components/undo-delete-ghost';

import {
  DELETE_GRACE_MS, inviteUrl, type DeletedMemberGhost, type LinkedProfile,
  type MemberInvite, type MemberRole, type MemberSort,
} from './manager-members-types';
import { MembersHeader } from './manager-members-header';
import { MembersToolbar } from './manager-members-toolbar';
import { MemberCard } from './member-card';
import { SortableMemberCard } from './sortable-member-card';
import { MemberTable } from './member-table';
import { MembersEmptyState, MembersNotice, MembersSkeleton, NoResultsState } from './member-states';
import { AddMemberDialog, ArchivedMembersDialog, DepositDialog, RenameDialog } from './member-dialogs';
import { CreatedInviteDialog, InviteDialog, InviteManagerDialog } from './invite-dialogs';

export function ManagerMembersView() {
  const { members, archivedMembers, getMemberStats } = useMealMembers();
  const { activeCycle } = useMealCycles();
  const { initialLoading, dataError } = useMealStatus();
  const { isOnline } = useNetworkStatus();
  const { removeMember, restoreMember, reorderMembers, retryLoadData, updateMember } = useMealActions();
  const { profiles: profilesRevision } = useRealtimeEvents();
  const { user, canManageMembers, canManageRoles, canManageDeposits } = useAuth();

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
  const [profiles, setProfiles] = useState<LinkedProfile[]>([]);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [roleUpdating, setRoleUpdating] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteTargetMemberId, setInviteTargetMemberId] = useState('new');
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
  const [memberSort, setMemberSort] = useState<MemberSort>('custom');
  const [compactView, setCompactView] = useState(false);
  const [renamingMember, setRenamingMember] = useState<Member | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameSaving, setRenameSaving] = useState(false);

  const openRename = (member: Member) => {
    setRenamingMember(member);
    setRenameValue(member.name);
  };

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
    } finally {
      setDeletingMemberId(null);
    }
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

  const moveMember = (memberId: string, direction: 'up' | 'down') => {
    if (!canManageMembers || !canReorderVisibleMembers) return;
    const oldIndex = members.findIndex((member) => member.id === memberId);
    const newIndex = oldIndex + (direction === 'up' ? -1 : 1);
    if (oldIndex < 0 || newIndex < 0 || newIndex >= members.length) return;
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
      // Keep the signed-in user's profile so their role badge renders on their own card.
      // Role-change actions are guarded separately so a manager can never be demoted here.
      setProfiles((profilesResult.data ?? []) as LinkedProfile[]);
    } catch (error) {
      setProfilesError(error instanceof Error ? error.message : 'Could not load member roles. Please try again.');
    }
  }, [user]);

  const linkedProfileIdsKey = useMemo(
    () => members.map((member) => member.profileId || '').filter(Boolean).sort().join(','),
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

  const loadInvites = useCallback(async () => {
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
  }, [canManageMembers]);

  useEffect(() => { if (inviteManagerOpen) void loadInvites(); }, [inviteManagerOpen, loadInvites]);

  const createInvite = async () => {
    if (creatingInvite) return;
    setCreatingInvite(true);
    setInviteError(null);
    const targetMemberId = inviteTargetMemberId === 'new' ? null : inviteTargetMemberId;
    const { data, error } = await supabase.rpc('create_member_invite', { target_member_id_input: targetMemberId });
    if (error) {
      setInviteError(error.message);
    } else {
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
    } catch {
      setInviteError('Could not copy the link. Please copy it from your browser address bar.');
    }
  };

  const shareInvite = async (invite: MemberInvite) => {
    const text = invite.target_member_name
      ? `Join MealTrack and link your account to ${invite.target_member_name}.`
      : 'Join our MealTrack mess.';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'MealTrack invitation', text, url: inviteUrl(invite) });
        return;
      } catch { /* cancelled */ }
    }
    await copyInvite(invite);
  };

  const revokeInvite = async (inviteId: string) => {
    setInviteActionId(inviteId);
    setInviteError(null);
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
  const hasFilters = Boolean(normalizedSearch) || memberSort !== 'custom';

  const summary = useMemo(() => ({
    total: members.length,
    linked: members.filter((member) => !!member.profileId).length,
    coordinators: profiles.filter((profile) => profile.role === 'coordinator' && members.some((member) => member.profileId === profile.id)).length,
    netBalance: members.reduce((sum, member) => sum + getMemberStats(member.id).balance, 0),
  }), [getMemberStats, members, profiles]);

  const clearFilters = () => {
    setMemberSearch('');
    setMemberSort('custom');
  };

  const restoreArchivedMember = async (memberId: string) => {
    try {
      await restoreMember(memberId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not restore the member. Please try again.');
    }
  };

  const coordinatorLabel = (role: MemberRole) => role === 'coordinator' ? 'Remove coordinator' : 'Make coordinator';

  const renderActions = (member: Member) => {
    const linkedProfile = profiles.find((profile) => profile.id === member.profileId);
    const coordinatorAction = canManageRoles && linkedProfile && linkedProfile.role !== 'manager' && roleUpdating !== linkedProfile.id
      ? () => void toggleCoordinator(linkedProfile.id, linkedProfile.role === 'coordinator' ? 'member' : 'coordinator')
      : undefined;
    return {
      role: linkedProfile?.role,
      coordinatorAction,
      depositAction: canManageDeposits ? () => setDepositMemberId(member.id) : undefined,
      renameAction: canManageMembers ? () => openRename(member) : undefined,
      deleteAction: canManageMembers ? () => void handleRemoveMember(member.id) : undefined,
      claimAction: canManageRoles && user && !managerAlreadyLinked && !member.profileId
        ? () => void handleClaimMember(member.id)
        : undefined,
      claimDisabled: claimingMemberId === member.id,
    };
  };

  return (
    <TooltipProvider>
      <div className="space-y-6 pb-10">
        <MembersHeader
          summary={summary}
          canManageMembers={canManageMembers}
          archivedCount={visibleArchivedMembers.length}
          onAdd={() => setIsAddOpen(true)}
          onInvite={() => { setInviteError(null); setInviteOpen(true); }}
          onArchived={() => setArchivedMembersOpen(true)}
          onManageInvites={() => setInviteManagerOpen(true)}
        />

        {profilesError ? <MembersNotice message={profilesError} /> : null}
        {dataError ? <MembersNotice message={dataError} onRetry={() => retryLoadData()} /> : null}
        {!isOnline ? <MembersNotice message="You’re offline. Pending changes will sync automatically when you reconnect." offline /> : null}

        <MembersToolbar
          search={memberSearch}
          onSearchChange={setMemberSearch}
          sort={memberSort}
          onSortChange={setMemberSort}
          compactView={compactView}
          onViewChange={setCompactView}
          resultCount={visibleMembers.length}
          totalCount={members.length}
          hasFilters={hasFilters}
          onClearFilters={clearFilters}
        />

        {initialLoading ? (
          <MembersSkeleton compact={compactView} />
        ) : members.length === 0 ? (
          <MembersEmptyState onAdd={() => setIsAddOpen(true)} canAdd={canManageMembers} />
        ) : visibleMembers.length === 0 ? (
          <NoResultsState onClear={clearFilters} />
        ) : compactView ? (
          <>
            <MemberTable
              members={visibleMembers}
              getMemberStats={getMemberStats}
              profiles={profiles}
              sort={memberSort}
              onSortChange={setMemberSort}
              canManageMembers={canManageMembers}
              canManageDeposits={canManageDeposits}
              canManageRoles={canManageRoles}
              depositDisabled={!activeCycle}
              onDeposit={(member) => setDepositMemberId(member.id)}
              onRename={openRename}
              onDelete={(member) => void handleRemoveMember(member.id)}
              onCoordinatorAction={(member) => {
                const action = renderActions(member).coordinatorAction;
                action?.();
              }}
              coordinatorLabel={coordinatorLabel}
              onClaim={(member) => {
                const action = renderActions(member).claimAction;
                action?.();
              }}
              claimDisabledId={claimingMemberId}
              deletingMemberId={deletingMemberId}
            />
            {deletedMembers.map(({ member, expiresAt }) => (
              <UndoDeleteGhost
                key={`compact-deleted-${member.id}`}
                message={`Member '${member.name}' deleted.`}
                expiresAt={expiresAt}
                onUndo={() => void handleUndoMember(member.id)}
                onExpired={() => setDeletedMembers((current) => current.filter((entry) => entry.member.id !== member.id))}
                className="m-2"
                overlayClassName="rounded-2xl border-amber-500/50 bg-amber-50/85 shadow-xl backdrop-blur-sm dark:bg-amber-950/70"
              >
                <div className="p-3 text-sm font-medium">{member.name}</div>
              </UndoDeleteGhost>
            ))}
          </>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={visibleMembers.map((member) => member.id)} strategy={rectSortingStrategy}>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {canReorderVisibleMembers ? memberCards.map((item) => {
                  if (item.type === 'deleted') {
                    const { ghost } = item;
                    return (
                      <UndoDeleteGhost
                        key={`deleted-${ghost.member.id}`}
                        message={`Member '${ghost.member.name}' deleted.`}
                        expiresAt={ghost.expiresAt}
                        onUndo={() => void handleUndoMember(ghost.member.id)}
                        onExpired={() => {
                          setDeletedMembers((prev) => prev.filter((entry) => entry.member.id !== ghost.member.id));
                          setCountdownMemberIds((prev) => { const next = new Set(prev); next.delete(ghost.member.id); return next; });
                        }}
                        className="min-h-full"
                        overlayClassName="rounded-2xl border-amber-500/50 bg-amber-50/85 shadow-xl backdrop-blur-sm dark:bg-amber-950/70"
                      >
                        <MemberCard member={ghost.member} stats={ghost.stats} />
                      </UndoDeleteGhost>
                    );
                  }
                  const actions = renderActions(item.member);
                  return (
                    <SortableMemberCard
                      key={item.member.id}
                      member={item.member}
                      stats={getMemberStats(item.member.id)}
                      index={item.index}
                      isLinked={!!item.member.profileId}
                      role={actions.role}
                      onDeposit={actions.depositAction}
                      depositDisabled={!activeCycle}
                      onDelete={actions.deleteAction}
                      deletingMemberId={deletingMemberId}
                      onRename={actions.renameAction}
                      onCoordinatorAction={actions.coordinatorAction}
                      coordinatorLabel={actions.role ? coordinatorLabel(actions.role) : undefined}
                      onClaim={actions.claimAction}
                      claimDisabled={actions.claimDisabled}
                      canReorder={canManageMembers && canReorderVisibleMembers}
                      onMove={(direction) => moveMember(item.member.id, direction)}
                      canMoveUp={item.index > 0}
                      canMoveDown={item.index < members.length - 1}
                    />
                  );
                }) : visibleMembers.map((member, index) => {
                  const actions = renderActions(member);
                  return (
                    <MemberCard
                      key={member.id}
                      member={member}
                      stats={getMemberStats(member.id)}
                      index={index}
                      isLinked={!!member.profileId}
                      role={actions.role}
                      onDeposit={actions.depositAction}
                      depositDisabled={!activeCycle}
                      onDelete={actions.deleteAction}
                      deletingMemberId={deletingMemberId}
                      onRename={actions.renameAction}
                      onCoordinatorAction={actions.coordinatorAction}
                      coordinatorLabel={actions.role ? coordinatorLabel(actions.role) : undefined}
                      onClaim={actions.claimAction}
                      claimDisabled={actions.claimDisabled}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Dialogs */}
        <AddMemberDialog open={isAddOpen} onOpenChange={setIsAddOpen} />
        <InviteDialog
          open={inviteOpen}
          onOpenChange={(open) => {
            setInviteOpen(open);
            if (!open) { setInviteError(null); setInviteTargetMemberId('new'); }
          }}
          members={members}
          targetMemberId={inviteTargetMemberId}
          onTargetChange={setInviteTargetMemberId}
          error={inviteError}
          creating={creatingInvite}
          onCreate={() => void createInvite()}
        />
        <CreatedInviteDialog
          invite={createdInvite}
          copiedInviteId={copiedInviteId}
          onOpenChange={(open) => { if (!open) setCreatedInvite(null); }}
          onCopy={(invite) => void copyInvite(invite)}
          onShare={(invite) => void shareInvite(invite)}
        />
        <InviteManagerDialog
          open={inviteManagerOpen}
          onOpenChange={setInviteManagerOpen}
          invites={invites}
          loading={invitesLoading}
          error={inviteError}
          copiedInviteId={copiedInviteId}
          actionId={inviteActionId}
          onCopy={(invite) => void copyInvite(invite)}
          onShare={(invite) => void shareInvite(invite)}
          onRevoke={(inviteId) => void revokeInvite(inviteId)}
          onReplace={(invite) => {
            setInviteManagerOpen(false);
            setInviteTargetMemberId(invite.target_member_id ?? 'new');
            setInviteOpen(true);
          }}
        />
        <ArchivedMembersDialog
          open={archivedMembersOpen}
          onOpenChange={setArchivedMembersOpen}
          members={visibleArchivedMembers}
          onRestore={(memberId) => void restoreArchivedMember(memberId)}
        />
        <RenameDialog
          member={renamingMember}
          value={renameValue}
          onValueChange={setRenameValue}
          saving={renameSaving}
          onSave={() => void saveMemberName()}
          onOpenChange={(open) => { if (!open) setRenamingMember(null); }}
        />
        <DepositDialog
          memberId={depositMemberId}
          memberName={members.find((member) => member.id === depositMemberId)?.name}
          onOpenChange={(open) => { if (!open) setDepositMemberId(null); }}
        />
      </div>
    </TooltipProvider>
  );
}
