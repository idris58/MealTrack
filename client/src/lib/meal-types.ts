import type { OfflineOp } from './offline-queue';

export interface Member {
  id: string;
  name: string;
  deposit: number;
  mealsEaten: number;
  avatar?: string;
  profileId?: string | null;
  createdAt?: string | null;
  joinedAt?: string | null;
  deletedAt?: string | null;
  hasPendingDeposit?: boolean;
  archived?: boolean;
}

export interface Expense {
  id: string;
  cycleId: string;
  amount: number;
  description: string;
  type: 'meal' | 'utility';
  date: string;
  shoppedBy: string;
  shoppedByMemberId?: string | null;
  updatedAt?: string;
}

export interface MealLog {
  id: string;
  cycleId: string;
  date: string;
  memberId: string;
  count: number;
  updatedAt?: string;
}

export interface MealLogVersion {
  memberId: string;
  count: number;
  updatedAt?: string;
  exists: boolean;
}

export type DepositKind = 'deposit' | 'refund' | 'carry_forward' | 'correction';

export interface CycleDeposit {
  id: string;
  cycleId: string;
  memberId: string;
  amount: number;
  kind?: DepositKind;
  note?: string;
  createdAt: string;
}

export type CycleStatus = 'active' | 'pending' | 'closed';
export type UtilitySplitPolicy = 'equal' | 'prorated';
export interface MessSettings {
  timezone: string;
  utilitySplitPolicy: UtilitySplitPolicy;
}
export type ChangelogEntityType = 'member' | 'expense' | 'meal_log' | 'deposit';
export type ChangelogAction = 'create' | 'update' | 'delete';
export type ChangelogValue = string | number | boolean | null;

export interface ChangelogChange {
  field: string;
  label: string;
  value?: ChangelogValue;
  from?: ChangelogValue;
  to?: ChangelogValue;
}

export interface ChangelogActor {
  id: string;
  name: string;
  pictureUrl?: string | null;
  role?: 'manager' | 'coordinator' | 'member' | null;
}

export interface ChangelogEntry {
  id: string;
  cycleId: string;
  entityType: ChangelogEntityType;
  entityId: string;
  action: ChangelogAction;
  title: string;
  changes: ChangelogChange[];
  createdAt: string;
  actor?: ChangelogActor | null;
}

export interface Cycle {
  id: string;
  name: string;
  status: CycleStatus;
  startedAt: string;
  closedAt?: string | null;
  finalizedAt?: string | null;
  utilitySplitPolicy?: UtilitySplitPolicy;
  membersSnapshot?: SnapshotMember[] | null;
  settlementSnapshot?: SettlementSnapshotEntry[] | null;
}

export interface SettlementSnapshotEntry {
  memberId: string;
  balance: number;
  deposited: number;
}

export interface SnapshotMember {
  id: string;
  name: string;
  avatar?: string;
  createdAt?: string | null;
  joinedAt?: string | null;
  deletedAt?: string | null;
}

export interface CycleDetails {
  cycle: Cycle;
  stats: {
    totalDeposits: number;
    totalMealExpenses: number;
    totalUtilityExpenses: number;
    totalMealsConsumed: number;
    currentMealRate: number;
    utilityCostPerMember: number;
    remainingCash: number;
  };
  members: (Member & { mealCost: number; utilityCost: number; totalCost: number; balance: number })[];
  expenses: Expense[];
  mealLogs: MealLog[];
  deposits: CycleDeposit[];
}

export type MemberStats = Pick<
  CycleDetails['members'][number],
  'mealCost' | 'utilityCost' | 'totalCost' | 'balance' | 'mealsEaten'
>;

export interface MealDataState {
  members: Member[];
  expenses: Expense[];
  deposits: CycleDeposit[];
  mealLogs: MealLog[];
  cycles: Cycle[];
  activeCycleChangelogEntries: ChangelogEntry[];
  pendingCycleChangelogEntries: ChangelogEntry[];
  changelogEntries: ChangelogEntry[];
  hasMoreChangelogEntries: boolean;
  changelogLoading: boolean;
  activeCycle: Cycle | null;
  pendingCycle: Cycle | null;
  messSettings: MessSettings;
  loading: boolean;
  initialLoading: boolean;
  refreshing: boolean;
  stats: CycleDetails['stats'];
  pendingSyncIds: Set<string>;
  failedSyncOps: OfflineOp[];
  archivedMembers: Member[];
  dataError: string | null;
  getMemberStats: (memberId: string, cycleId?: string) => MemberStats;
  getCycleDetails: (cycleId: string) => CycleDetails | null;
  isCycleDetailsLoading: (cycleId: string) => boolean;
  getCycleDetailsError: (cycleId: string) => string | null;
}

export interface MealActionsContextType {
  addMember: (name: string) => Promise<void>;
  updateMember: (id: string, updates: Partial<Member>) => Promise<void>;
  removeMember: (id: string) => Promise<void>;
  restoreMember: (id: string) => Promise<void>;
  reorderMembers: (memberIds: string[]) => Promise<void>;
  addExpense: (amount: number, description: string, type: 'meal' | 'utility', shoppedBy: string, shoppedByMemberId?: string | null, cycleId?: string, expenseDate?: string) => Promise<void>;
  updateExpense: (id: string, updates: { amount: number; description: string; type: 'meal' | 'utility'; shoppedBy: string; shoppedByMemberId?: string | null; date?: string }) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  restoreExpense: (id: string) => Promise<void>;
  addDeposit: (memberId: string, amount: number, cycleId?: string, note?: string, kind?: DepositKind) => Promise<void>;
  saveMealLogs: (entries: Array<{ memberId: string; count: number }>, date: string, cycleId?: string, expected?: MealLogVersion[]) => Promise<void>;
  logMeal: (memberId: string, count: number, date: string, cycleId?: string) => Promise<void>;
  renameActiveCycle: (name: string) => Promise<void>;
  closeActiveCycle: () => Promise<void>;
  startNewCycle: (name: string, startedAt?: string, carryForwards?: Array<{ memberId: string; amount: number }>) => Promise<void>;
  suggestCycleName: (date?: Date) => string;
  markCycleClosed: (cycleId: string) => Promise<void>;
  deleteCycle: (cycleId: string) => Promise<void>;
  restoreCycle: (cycleId: string) => Promise<void>;
  loadCycleDetails: (cycleId: string, options?: { force?: boolean }) => Promise<void>;
  evictCycleDetails: (cycleId: string) => void;
  loadMoreChangelogEntries: (
    cycleIds: string[],
    entityType: ChangelogEntityType | 'all',
    action: ChangelogAction | 'all',
    search: string,
    reset?: boolean,
  ) => Promise<void>;
  triggerSync: () => Promise<void>;
  retryFailedSync: () => Promise<void>;
  discardFailedSync: (id: string) => Promise<void>;
  retryLoadData: () => void;
  updateMessSettings: (settings: MessSettings) => Promise<void>;
}
