/**
 * Shared data model: the rows every client (Android app, web app) works with, and the group
 * snapshot the server returns. camelCase, money in minor units of the group currency.
 *
 * The server is the source of truth. A client holds snapshots in a cache and never edits them
 * except to show a change it has just sent (see applyPlan in commands.ts).
 *
 * Pure TypeScript, same-folder imports only: copied into the Edge Functions by sync-domain.mjs.
 */
import type { PayerLine } from './balances';
import type { BudgetPeriod } from './budget';
import { isServiceKind, isServiceUnit, type RatePeriod, type ServiceKind, type ServiceUnit } from './household';
import type { Frequency } from './recurrence';
import type { ItemInput, ShareLine, SplitInput } from './splits';
import type {
  WireActivity,
  WireExpense,
  WireGroup,
  WireHouseholdMark,
  WireHouseholdService,
  WireMember,
  WireRecurringRule,
  WireSettlement,
} from './wire';

export const EXPENSE_CATEGORIES = [
  'general',
  'food',
  'groceries',
  'travel',
  'transport',
  'stay',
  'shopping',
  'utilities',
  'entertainment',
  'other',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export const isExpenseCategory = (v: unknown): v is ExpenseCategory =>
  typeof v === 'string' && (EXPENSE_CATEGORIES as readonly string[]).includes(v);

export const SETTLEMENT_METHODS = ['upi', 'cash', 'other'] as const;
export type SettlementMethod = (typeof SETTLEMENT_METHODS)[number];
export const isSettlementMethod = (v: unknown): v is SettlementMethod =>
  typeof v === 'string' && (SETTLEMENT_METHODS as readonly string[]).includes(v);

export const ENTITY_TYPES = ['group', 'member', 'expense', 'settlement'] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];
export const ACTIVITY_ACTIONS = ['create', 'update', 'delete', 'restore'] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** Split input as stored: itemized items also carry their receipt line name. */
export type StoredSplitInput =
  | Exclude<SplitInput, { type: 'itemized' }>
  | { type: 'itemized'; items: (ItemInput & { name: string })[] };

/** Lifecycle shared by every versioned row. version = the server's row version. */
interface Lifecycle {
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  version: number;
}

export interface Group extends Lifecycle {
  id: string;
  name: string;
  simplifyDebts: boolean;
  currency: string;
  budgetPaise: number | null;
  budgetPeriod: BudgetPeriod | null;
}

export interface Member extends Lifecycle {
  id: string;
  groupId: string;
  displayName: string;
  /** null = placeholder member without an account; can be claimed by invite. */
  userId: string | null;
  upiVpa: string | null;
  /** JSON array (see payMethods.ts); always read through parsePayMethods(). */
  payMethods: string | null;
}

/** A payer line; for foreign bills it also carries what this person paid in the bill's currency. */
export interface ExpensePayer extends PayerLine {
  originalAmountMinor: number | null;
}

export interface Expense extends Lifecycle {
  id: string;
  groupId: string;
  description: string;
  amountPaise: number;
  category: ExpenseCategory;
  categoryLabel: string | null;
  expenseDate: string;
  splitInput: StoredSplitInput;
  originalCurrency: string | null;
  originalAmountMinor: number | null;
  fxRate: string | null;
  note: string | null;
  receiptId: string | null;
  recurringRuleId: string | null;
  occurrenceDate: string | null;
  createdByMemberId: string;
  /** Group currency, sorted by member id. */
  payers: ExpensePayer[];
  /** Group currency, sorted by member id. */
  shares: ShareLine[];
}

export interface Settlement extends Lifecycle {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amountPaise: number;
  method: SettlementMethod;
  note: string | null;
  settledAt: number;
  createdByMemberId: string;
}

/** One line of a recurring rule's template, in minor units of the group currency. */
export interface RuleLine {
  memberId: string;
  amountPaise: number;
}

export interface RecurringRule extends Lifecycle {
  id: string;
  groupId: string;
  description: string;
  amountPaise: number;
  category: ExpenseCategory;
  categoryLabel: string | null;
  note: string | null;
  splitInput: StoredSplitInput;
  payers: RuleLine[];
  shares: RuleLine[];
  frequency: Frequency;
  startDate: string;
  endDate: string | null;
  timeZone: string;
  createdByMemberId: string;
}

/** A home service (milk, maid…); see household.ts. Rates in minor units of the group currency. */
export interface HouseholdService extends Lifecycle {
  id: string;
  groupId: string;
  name: string;
  kind: ServiceKind;
  /** per_unit services only. */
  unit: ServiceUnit | null;
  /** Usual quantity a day in hundredths of a unit (1.5 L = 150); 100 for monthly services. */
  defaultQty: number;
  /** Oldest first; the first starts on startDate. */
  rates: RatePeriod[];
  /** Bit d set = a usual day on weekday d (0 = Sunday). */
  weekdays: number;
  /** Monthly services: absences a month that aren't deducted. */
  paidLeaves: number;
  startDate: string;
  endDate: string | null;
  /** Bills posted to the group: 'YYYY-MM' → expense id. */
  bills: Record<string, string>;
  createdByMemberId: string;
}

/** One day that wasn't as usual. qty null = reset to usual (the row stays, so its version does). */
export interface HouseholdMark {
  id: string;
  groupId: string;
  serviceId: string;
  date: string;
  /** Hundredths of a unit; 0 = absent / not delivered. */
  qty: number | null;
  markedByMemberId: string;
  createdAt: number;
  updatedAt: number;
  version: number;
}

export interface ActivityEntry {
  id: string;
  groupId: string;
  entityType: EntityType;
  entityId: string;
  action: ActivityAction;
  actorMemberId: string | null;
  before: unknown;
  after: unknown;
  createdAt: number;
}

/**
 * Everything a client needs to show and change one group. Deleted expenses, payments and rules
 * are left out; members are all included (old expenses keep naming people who left).
 */
export interface GroupSnapshot {
  /** Changes whenever any row of the group changes: a refetch with the same rev returns nothing. */
  rev: string;
  group: Group;
  members: Member[];
  /** Newest first: expense date, then creation time. */
  expenses: Expense[];
  /** Newest first. */
  settlements: Settlement[];
  /** Oldest first. */
  rules: RecurringRule[];
  /** True once the group has any expense, payment or rule, deleted ones included. */
  currencyLocked: boolean;
  /** Rules that have created at least one expense (their schedule is then fixed). */
  rulesWithOccurrences: string[];
  /** Household services, oldest first (deleted ones left out). */
  householdServices: HouseholdService[];
  /** Their marks from the last 400 days (older days can't be changed or billed any more). */
  householdMarks: HouseholdMark[];
}

// ── Helpers ────────────────────────────────────────────────────────────

/** The caller's active member in a group, if any. */
export const selfMember = (snapshot: GroupSnapshot, userId: string | null): Member | null =>
  userId === null
    ? null
    : (snapshot.members.find((m) => m.userId === userId && m.deletedAt === null) ?? null);

export const activeMembers = (snapshot: GroupSnapshot): Member[] =>
  snapshot.members.filter((m) => m.deletedAt === null);

export const activeMemberIdSet = (snapshot: GroupSnapshot): Set<string> =>
  new Set(activeMembers(snapshot).map((m) => m.id));

/** Ledger lines for the balance engine (balances.ts). */
export const ledgerOf = (snapshot: GroupSnapshot) => ({
  expenses: snapshot.expenses.map((e) => ({ id: e.id, payers: e.payers, shares: e.shares })),
  settlements: snapshot.settlements.map((s) => ({
    id: s.id,
    fromMemberId: s.fromMemberId,
    toMemberId: s.toMemberId,
    amountPaise: s.amountPaise,
  })),
});

/** Foreign bills: who paid in the bill's currency (a lone payer paid the whole bill); else null. */
export function originalPayersOf(e: Expense): PayerLine[] | null {
  if (!e.originalCurrency || e.originalAmountMinor === null || !e.fxRate) return null;
  return e.payers.map((p) => ({
    memberId: p.memberId,
    amountPaise: p.originalAmountMinor ?? (e.payers.length === 1 ? e.originalAmountMinor! : 0),
  }));
}

/** Sort by member id: the server stores lines in this order, so equal content compares equal. */
export const byMemberId = <T extends { memberId: string }>(a: T, b: T): number =>
  a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0;

/** Expenses newest first, the order every list shows. */
export const compareExpensesNewestFirst = (a: Expense, b: Expense): number =>
  a.expenseDate !== b.expenseDate
    ? a.expenseDate < b.expenseDate
      ? 1
      : -1
    : b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1);

// ── Wire → model ───────────────────────────────────────────────────────

type WithVersion<T> = T & { version?: number | null };

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' ? v : Number(v ?? fallback));
const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const lower = (v: string): string => v.toLowerCase();

export function groupFromWire(w: WithVersion<WireGroup>): Group {
  const period = w.budget_period;
  return {
    id: lower(w.id),
    name: w.name,
    simplifyDebts: w.simplify_debts !== false,
    currency: w.currency ?? 'INR',
    budgetPaise: numOrNull(w.budget_paise),
    budgetPeriod: period === 'total' || period === 'monthly' ? period : null,
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

export function memberFromWire(w: WithVersion<WireMember>): Member {
  const methods = w.pay_methods;
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    displayName: w.display_name,
    userId: w.user_id ? lower(w.user_id) : null,
    upiVpa: strOrNull(w.upi_vpa),
    payMethods:
      typeof methods === 'string'
        ? methods
        : Array.isArray(methods) && methods.length > 0
          ? JSON.stringify(methods)
          : null,
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

export function expenseFromWire(w: WithVersion<WireExpense>): Expense {
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    description: w.description,
    amountPaise: num(w.amount_paise),
    category: (w.category as ExpenseCategory) ?? 'general',
    categoryLabel: strOrNull(w.category_label),
    expenseDate: w.expense_date,
    splitInput: w.split_input as StoredSplitInput,
    originalCurrency: strOrNull(w.original_currency),
    originalAmountMinor: numOrNull(w.original_amount_minor),
    fxRate: strOrNull(w.fx_rate),
    note: strOrNull(w.note),
    receiptId: strOrNull(w.receipt_id),
    recurringRuleId: w.recurring_rule_id ? lower(w.recurring_rule_id) : null,
    occurrenceDate: strOrNull(w.occurrence_date),
    createdByMemberId: lower(w.created_by_member_id),
    payers: (w.payers ?? [])
      .map((l) => ({
        memberId: lower(l.member_id),
        amountPaise: num(l.amount_paise),
        originalAmountMinor: numOrNull(l.original_amount_minor),
      }))
      .sort(byMemberId),
    shares: (w.shares ?? [])
      .map((l) => ({ memberId: lower(l.member_id), amountPaise: num(l.amount_paise) }))
      .sort(byMemberId),
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

export function settlementFromWire(w: WithVersion<WireSettlement>): Settlement {
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    fromMemberId: lower(w.from_member_id),
    toMemberId: lower(w.to_member_id),
    amountPaise: num(w.amount_paise),
    method: (w.method as SettlementMethod) ?? 'upi',
    note: strOrNull(w.note),
    settledAt: num(w.settled_at),
    createdByMemberId: lower(w.created_by_member_id),
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

const ruleLines = (lines: readonly { member_id: string; amount_paise: number }[] | undefined): RuleLine[] =>
  (lines ?? []).map((l) => ({ memberId: lower(l.member_id), amountPaise: num(l.amount_paise) })).sort(byMemberId);

export function ruleFromWire(w: WithVersion<WireRecurringRule>): RecurringRule {
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    description: w.description,
    amountPaise: num(w.amount_paise),
    category: (w.category as ExpenseCategory) ?? 'general',
    categoryLabel: strOrNull(w.category_label),
    note: strOrNull(w.note),
    splitInput: w.split_input as StoredSplitInput,
    payers: ruleLines(w.payers),
    shares: ruleLines(w.shares),
    frequency: w.frequency as Frequency,
    startDate: w.start_date,
    endDate: strOrNull(w.end_date),
    timeZone: w.time_zone,
    createdByMemberId: lower(w.created_by_member_id),
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

export function householdServiceFromWire(w: WithVersion<WireHouseholdService>): HouseholdService {
  const bills: Record<string, string> = {};
  if (w.bills && typeof w.bills === 'object') {
    for (const [month, id] of Object.entries(w.bills)) if (typeof id === 'string') bills[month] = lower(id);
  }
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    name: w.name,
    kind: isServiceKind(w.kind) ? w.kind : 'per_unit',
    unit: isServiceUnit(w.unit) ? w.unit : null,
    defaultQty: num(w.default_qty),
    rates: (w.rates ?? []).map((r) => ({ from: r.from, ratePaise: num(r.rate_paise) })),
    weekdays: num(w.weekdays),
    paidLeaves: num(w.paid_leaves),
    startDate: w.start_date,
    endDate: strOrNull(w.end_date),
    bills,
    createdByMemberId: lower(w.created_by_member_id),
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    deletedAt: numOrNull(w.deleted_at),
    version: num(w.version),
  };
}

export function householdMarkFromWire(w: WithVersion<WireHouseholdMark>): HouseholdMark {
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    serviceId: lower(w.service_id),
    date: w.mark_date,
    qty: numOrNull(w.qty),
    markedByMemberId: lower(w.marked_by_member_id),
    createdAt: num(w.created_at),
    updatedAt: num(w.updated_at),
    version: num(w.version),
  };
}

export function activityFromWire(w: WireActivity): ActivityEntry {
  return {
    id: lower(w.id),
    groupId: lower(w.group_id),
    entityType: w.entity_type as EntityType,
    entityId: lower(w.entity_id),
    action: w.action as ActivityAction,
    actorMemberId: w.actor_member_id ? lower(w.actor_member_id) : null,
    before: w.before ?? null,
    after: w.after ?? null,
    createdAt: num(w.created_at),
  };
}

/** The server's group snapshot (snake_case, from get_group / list_groups / api_group_state). */
export interface WireGroupSnapshot {
  rev: string;
  group: WithVersion<WireGroup>;
  members: WithVersion<WireMember>[];
  expenses: WithVersion<WireExpense>[];
  settlements: WithVersion<WireSettlement>[];
  recurring_rules: WithVersion<WireRecurringRule>[];
  currency_locked: boolean;
  rules_with_occurrences: string[];
  /** Absent from servers before household services. */
  household_services?: WithVersion<WireHouseholdService>[];
  household_marks?: WithVersion<WireHouseholdMark>[];
}

export function snapshotFromWire(w: WireGroupSnapshot): GroupSnapshot {
  return {
    rev: String(w.rev),
    group: groupFromWire(w.group),
    members: (w.members ?? []).map(memberFromWire).sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1)),
    expenses: (w.expenses ?? []).map(expenseFromWire).sort(compareExpensesNewestFirst),
    settlements: (w.settlements ?? []).map(settlementFromWire).sort((a, b) => b.settledAt - a.settledAt),
    rules: (w.recurring_rules ?? []).map(ruleFromWire).sort((a, b) => a.createdAt - b.createdAt),
    currencyLocked: w.currency_locked === true,
    rulesWithOccurrences: (w.rules_with_occurrences ?? []).map(lower),
    householdServices: (w.household_services ?? []).map(householdServiceFromWire).sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1)),
    householdMarks: (w.household_marks ?? []).map(householdMarkFromWire),
  };
}

/** A snapshot cached by an older build lacks newer fields: fill them so screens can rely on them. */
export function normalizeSnapshot(s: GroupSnapshot): GroupSnapshot {
  return {
    ...s,
    rules: s.rules ?? [],
    rulesWithOccurrences: s.rulesWithOccurrences ?? [],
    householdServices: s.householdServices ?? [],
    householdMarks: s.householdMarks ?? [],
  };
}
