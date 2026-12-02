/** Shared lifecycle state for the active meal cycle, used by Settings and the dashboard. */

import { useRef, useState } from 'react';
import { differenceInCalendarDays, parseISO, startOfDay } from 'date-fns';

import { getDateInTimeZone, getStartOfDayUtcInTimeZone } from '@/lib/date-utils';
import {
  useCycleDetails,
  useMealActions,
  useMealCycles,
  useMealMembers,
  useMealStats,
  useMessSettings,
} from '@/lib/meal-context';
import { useNetworkStatus } from '@/lib/pwa';

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof Error ? caught.message : fallback;
}

export function useCycleOperations() {
  const { activeCycle, pendingCycle } = useMealCycles();
  const { getCycleDetails } = useCycleDetails();
  const { members } = useMealMembers();
  const { stats } = useMealStats();
  const {
    closeActiveCycle,
    renameActiveCycle,
    startNewCycle,
    suggestCycleName,
    loadCycleDetails,
  } = useMealActions();
  const { isOnline } = useNetworkStatus();
  const { timezone } = useMessSettings();

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isSavingName, setIsSavingName] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [closeStep, setCloseStep] = useState<1 | 2>(1);
  const [isClosing, setIsClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const [startDialogOpen, setStartDialogOpen] = useState(false);
  const [cycleName, setCycleName] = useState('');
  const [startDate, setStartDate] = useState<Date>(() => getDateInTimeZone(new Date(), timezone));
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [carryForwards, setCarryForwards] = useState<Record<string, boolean>>({});

  const startRename = () => {
    setRenameValue(activeCycle?.name ?? '');
    setRenameError(null);
    setIsRenaming(true);
    window.setTimeout(() => renameInputRef.current?.select(), 50);
  };

  const cancelRename = () => {
    setIsRenaming(false);
    setRenameValue('');
    setRenameError(null);
  };

  const saveRename = async () => {
    if (!activeCycle || isSavingName) return;
    const nextName = renameValue.trim();
    if (!nextName) {
      setRenameError('Cycle name is required.');
      return;
    }
    if (nextName === activeCycle.name) {
      cancelRename();
      return;
    }
    setIsSavingName(true);
    setRenameError(null);
    try {
      await renameActiveCycle(nextName);
      setIsRenaming(false);
      setRenameValue('');
    } catch (caught) {
      setRenameError(errorMessage(caught, 'Could not rename this cycle.'));
    } finally {
      setIsSavingName(false);
    }
  };

  const openCloseDialog = () => {
    setCloseError(null);
    setCloseStep(1);
    setCloseDialogOpen(true);
  };

  const handleCloseOpenChange = (open: boolean) => {
    setCloseDialogOpen(open);
    if (!open) {
      setCloseStep(1);
      setCloseError(null);
    }
  };

  const handleCloseConfirm = async () => {
    if (!isOnline) {
      setCloseError('Closing a cycle needs a connection. Reconnect and try again.');
      return;
    }
    setIsClosing(true);
    setCloseError(null);
    try {
      await closeActiveCycle();
      setCloseDialogOpen(false);
      setCloseStep(1);
    } catch (caught) {
      setCloseError(errorMessage(caught, 'Could not close this cycle.'));
    } finally {
      setIsClosing(false);
    }
  };

  const openStartDialog = () => {
    const messNow = getDateInTimeZone(new Date(), timezone);
    setCycleName(suggestCycleName(messNow));
    setStartDate(messNow);
    setStartError(null);
    if (pendingCycle) void loadCycleDetails(pendingCycle.id);
    const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
    const defaults: Record<string, boolean> = {};
    if (pendingDetails) {
      for (const member of pendingDetails.members) {
        if (member.balance !== 0) defaults[member.id] = true;
      }
    }
    setCarryForwards(defaults);
    setStartDialogOpen(true);
  };

  const handleStartOpenChange = (open: boolean) => {
    setStartDialogOpen(open);
    if (!open) setStartError(null);
  };

  const handleStart = async () => {
    if (!isOnline) {
      setStartError('Starting a cycle needs a connection. Reconnect before saving.');
      return;
    }
    if (!cycleName.trim()) {
      setStartError('Cycle name is required.');
      return;
    }
    setIsStarting(true);
    setStartError(null);
    try {
      const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
      const selected = pendingDetails
        ? pendingDetails.members
          .filter((member) => member.balance !== 0 && carryForwards[member.id] !== false)
          .map((member) => ({ memberId: member.id, amount: Math.round(member.balance * 100) / 100 }))
        : [];
      await startNewCycle(
        cycleName.trim(),
        getStartOfDayUtcInTimeZone(startDate, timezone).toISOString(),
        selected.length ? selected : undefined,
      );
      setStartDialogOpen(false);
    } catch (caught) {
      setStartError(errorMessage(caught, 'Failed to start cycle.'));
    } finally {
      setIsStarting(false);
    }
  };

  const pendingDetails = pendingCycle ? getCycleDetails(pendingCycle.id) : null;
  const eligibleMembers = pendingDetails?.members.filter((member) => member.balance !== 0) ?? [];
  const selectedMembers = eligibleMembers.filter((member) => carryForwards[member.id] !== false);
  const masterChecked: boolean | 'indeterminate' = !selectedMembers.length
    ? false
    : selectedMembers.length === eligibleMembers.length
      ? true
      : 'indeterminate';

  const toggleAll = () => {
    if (!isOnline) return;
    const next = masterChecked !== true;
    const updated = { ...carryForwards };
    for (const member of eligibleMembers) updated[member.id] = next;
    setCarryForwards(updated);
  };

  const startedAt = activeCycle ? new Date(activeCycle.startedAt) : null;
  const cycleDay = activeCycle
    ? Math.max(
        1,
        differenceInCalendarDays(
          startOfDay(getDateInTimeZone(new Date(), timezone)),
          startOfDay(getDateInTimeZone(parseISO(activeCycle.startedAt), timezone)),
        ) + 1,
      )
    : 0;

  return {
    activeCycle,
    pendingCycle,
    members,
    stats,
    timezone,
    isOnline,
    startedAt,
    cycleDay,

    isRenaming,
    renameValue,
    setRenameValue,
    renameError,
    setRenameError,
    isSavingName,
    renameInputRef,
    startRename,
    cancelRename,
    saveRename,

    closeDialogOpen,
    closeStep,
    setCloseStep,
    closeError,
    isClosing,
    openCloseDialog,
    handleCloseOpenChange,
    handleCloseConfirm,

    startDialogOpen,
    cycleName,
    setCycleName,
    startDate,
    setStartDate,
    isStarting,
    startError,
    setStartError,
    carryForwards,
    setCarryForwards,
    openStartDialog,
    handleStartOpenChange,
    handleStart,

    eligibleMembers,
    selectedMembers,
    masterChecked,
    toggleAll,
  };
}

export type CycleOperations = ReturnType<typeof useCycleOperations>;
