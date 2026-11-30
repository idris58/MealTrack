/**
 * Add, rename, deposit and archive/restore dialogs for member management.
 */

import { useState } from 'react';
import { Minus, Plus, RotateCcw, Wallet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { cn } from '@/lib/utils';
import { LOCALIZED_DECIMAL_INPUT_PATTERN, parseLocalizedDecimal } from '@/lib/localized-number';
import { useNetworkStatus } from '@/lib/pwa';
import { runMutation } from '@/lib/run-mutation';
import { useMealActions } from '@/lib/meal-context';
import { DepositAmountConfirmation, LARGE_DEPOSIT_THRESHOLD } from '@/components/deposit-amount-confirmation';
import type { Member } from '@/lib/meal-context';
import { memberSchema } from './manager-members-types';

export function AddMemberDialog({
  open, onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a new member</DialogTitle>
          <DialogDescription>Add an offline member to the mess roster.</DialogDescription>
        </DialogHeader>
        <AddMemberForm onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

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
    try {
      await runMutation(async () => { await addMember(data.name); onClose(); });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl><Input autoFocus placeholder="Member name" {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        {!isOnline ? (
          <p role="status" className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
            Adding a member needs a connection. Reconnect before saving.
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={isSubmitting || !isOnline}>
          {isSubmitting ? 'Creating…' : 'Create Member'}
        </Button>
      </form>
    </Form>
  );
}

export function RenameDialog({
  member, value, onValueChange, saving, onSave, onOpenChange,
}: {
  member: Member | null;
  value: string;
  onValueChange: (value: string) => void;
  saving: boolean;
  onSave: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={!!member} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename member</DialogTitle>
          <DialogDescription>Update this name across the mess roster and future records.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => { event.preventDefault(); onSave(); }}
        >
          <div className="space-y-1.5">
            <label htmlFor="rename-member" className="text-sm font-medium">Member name</label>
            <Input
              id="rename-member"
              autoFocus
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
              maxLength={80}
            />
          </div>
          <Button type="submit" className="w-full" disabled={saving || value.trim().length < 2}>
            {saving ? 'Saving…' : 'Save name'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DepositDialog({
  memberId, memberName, onOpenChange,
}: {
  memberId: string | null;
  memberName?: string;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={!!memberId} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage deposit</DialogTitle>
          <DialogDescription>
            {memberName
              ? `Record a payment or adjustment to ${memberName}’s cycle balance.`
              : 'Record a payment or adjustment to this member’s cycle balance.'}
          </DialogDescription>
        </DialogHeader>
        {memberId ? <DepositForm memberId={memberId} memberName={memberName} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function DepositForm({
  memberId, memberName, onClose,
}: {
  memberId: string;
  memberName?: string;
  onClose: () => void;
}) {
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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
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

  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (LOCALIZED_DECIMAL_INPUT_PATTERN.test(event.target.value)) setAmount(event.target.value);
    if (showConfirmLarge) setShowConfirmLarge(false);
  };

  const handleModeChange = (nextMode: 'add' | 'deduct') => {
    setMode(nextMode);
    if (showConfirmLarge) setShowConfirmLarge(false);
  };

  const parsedVal = parseLocalizedDecimal(amount);
  const isLarge = Number.isFinite(parsedVal) && Math.abs(parsedVal) >= LARGE_DEPOSIT_THRESHOLD;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl border bg-muted/30 p-1" role="group" aria-label="Deposit mode">
        <Button
          type="button"
          variant={mode === 'add' ? 'default' : 'ghost'}
          className={cn('gap-2', mode === 'add' && 'shadow-sm')}
          aria-pressed={mode === 'add'}
          onClick={() => handleModeChange('add')}
          disabled={isSubmitting}
        >
          <Plus className="h-4 w-4" />Add deposit
        </Button>
        <Button
          type="button"
          variant={mode === 'deduct' ? 'destructive' : 'ghost'}
          className="gap-2"
          aria-pressed={mode === 'deduct'}
          onClick={() => handleModeChange('deduct')}
          disabled={isSubmitting}
        >
          <Minus className="h-4 w-4" />Deduct
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="deposit-amount" className="text-sm font-medium">
          Amount {mode === 'deduct' ? '(deduction)' : '(deposit)'}
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-heading text-base font-semibold text-muted-foreground">৳</span>
          <Input
            id="deposit-amount"
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={handleAmountChange}
            autoFocus
            disabled={isSubmitting}
            className="h-11 pl-8 font-heading text-lg font-semibold tabular-nums"
          />
        </div>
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
        <Button type="submit" className="h-10 w-full" disabled={isSubmitting}>
          <Wallet className="h-4 w-4" />
          {isSubmitting ? 'Saving…' : mode === 'deduct' ? 'Deduct Amount' : 'Add Deposit'}
        </Button>
      )}
    </form>
  );
}

export function ArchivedMembersDialog({
  open, onOpenChange, members, onRestore,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  onRestore: (memberId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archived members</DialogTitle>
          <DialogDescription>Historical meal and deposit records are preserved. Restore a member to add them back to the active roster.</DialogDescription>
        </DialogHeader>
        {members.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-center">
            <RotateCcw className="h-7 w-7 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">No archived members.</p>
          </div>
        ) : (
          <div className="max-h-[55vh] divide-y overflow-y-auto rounded-xl border">
            {members.map((member) => (
              <div key={member.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{member.name}</p>
                  <p className="text-xs text-muted-foreground">Historical records retained</p>
                </div>
                <Button size="sm" variant="outline" className="shrink-0" onClick={() => onRestore(member.id)}>
                  <RotateCcw className="h-4 w-4" />Restore
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
