/**
 * Shared types, constants and helpers for the manager Members page.
 */

import type { Member } from '@/lib/meal-context';
import { formatCurrency } from '@/lib/display-format';
import * as z from 'zod';

export const DELETE_GRACE_MS = 10 * 1000;

export const memberSchema = z.object({ name: z.string().min(2, 'Name is required') });

export type MemberRole = 'manager' | 'coordinator' | 'member';
export type MemberSort = 'custom' | 'name' | 'balance' | 'deposit' | 'meals';

export type MemberStatsSnapshot = {
  mealCost: number;
  utilityCost: number;
  totalCost: number;
  balance: number;
  mealsEaten: number;
};

export type DeletedMemberGhost = {
  member: Member;
  stats: MemberStatsSnapshot;
  index: number;
  expiresAt: number;
};

export type MemberInvite = {
  id: string;
  target_member_id: string | null;
  target_member_name: string | null;
  expires_at: string;
  created_at: string;
  claimed_at: string | null;
  revoked_at: string | null;
  status: 'active' | 'used' | 'revoked' | 'expired';
};

export type LinkedProfile = {
  id: string;
  full_name: string;
  email: string;
  role: MemberRole;
};

export function inviteUrl(invite: MemberInvite) {
  return `${window.location.origin}/invite/${invite.id}`;
}

export function inviteTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

/**
 * Balances are displayed as whole currency units. A tiny floating-point residue
 * that rounds to zero must not render as a negative sign or a red "−৳0".
 */
export function formatBalance(value: number): { text: string; tone: 'positive' | 'negative' | 'neutral' } {
  const rounded = Math.round(Math.abs(value));
  if (rounded === 0) return { text: formatCurrency(0, 0), tone: 'neutral' };
  return {
    text: `${value >= 0 ? '+' : '−'}${formatCurrency(rounded, 0)}`,
    tone: value >= 0 ? 'positive' : 'negative',
  };
}
