/**
 * What the home-services screens show, computed from a group snapshot (plain TypeScript: the web
 * app can reuse it). Money in minor units of the group currency; quantities in hundredths.
 */
import { markValue } from '@/domain/commands';
import {
  addMonths,
  billLines,
  billableMonths,
  computeBill,
  datesOfMonth,
  dayState,
  formatQtyWithUnit,
  isActiveOn,
  isScheduled,
  marksByDate,
  MARK_FUTURE_DAYS,
  MARK_PAST_DAYS,
  addDays,
  monthEnd,
  monthLabel,
  monthOf,
  unitWord,
  usualQty,
  weekdayOf,
  type Bill,
  type DayState,
} from '@/domain/household';
import type { Expense, GroupSnapshot, HouseholdService } from '@/domain/model';
import { selfMember } from '@/domain/model';

export interface ServiceToday {
  service: HouseholdService;
  /** Inside its start/end dates today. */
  active: boolean;
  /** A usual day (scheduled weekday). */
  scheduled: boolean;
  /** What counts today. */
  qty: number;
  usual: number;
  /** The stored mark (null = as usual): sent as `expected` with the next change. */
  stored: number | null;
  status: string;
  /** This month so far. */
  monthAmount: number;
  /** Days already covered by this month's posted bill were changed since it was posted. */
  billChanged: boolean;
  /** Last month's bill, while it still needs posting (or re-posting): the month-end reminder. */
  lastMonth: { month: string; amount: number; posted: boolean } | null;
}

export interface HouseholdList {
  currency: string;
  /** My member id, or null when I'm not in the group (read-only). */
  me: string | null;
  items: ServiceToday[];
}

/** One-line status for today ("1 L as usual", "Absent today"…). */
export function statusFor(
  service: HouseholdService,
  date: string,
  qty: number,
  today: string,
): string {
  const when = date === today ? 'today' : '';
  if (!isActiveOn(service, date)) return date < service.startDate ? 'Not started yet' : 'Stopped';
  const usual = usualQty(service, date);
  if (service.kind === 'monthly') {
    if (usual === 0) return 'Day off';
    return qty === 0 ? `Absent ${when}`.trim() : `Came ${when}`.trim();
  }
  if (qty === usual)
    return usual === 0 ? `None ${when}`.trim() : `${formatQtyWithUnit(qty, service.unit)} as usual`;
  if (qty === 0) return `Skipped ${when}`.trim();
  return `${formatQtyWithUnit(qty, service.unit)} ${when}`.trim();
}

/** The expense a month's bill was posted as, if it still exists. */
export const postedExpense = (
  snapshot: GroupSnapshot,
  service: HouseholdService,
  month: string,
): Expense | null => {
  const id = service.bills[month];
  return id ? (snapshot.expenses.find((e) => e.id === id) ?? null) : null;
};

export type PostedState =
  /** Not posted (or the posted expense was deleted). */
  | 'none'
  /** Matches the bill. */
  | 'current'
  /** Matches the days it covered; more days have passed since (posted mid-month). */
  | 'behind'
  /** Days it already covered were changed, or the expense was edited by hand. */
  | 'changed';

/**
 * How a posted bill compares with the marks. A bill posted mid-month covers the days up to its
 * date, so the next day isn't a "change": only an edit to a day it already counted is.
 */
export function postedState(
  service: HouseholdService,
  marks: ReadonlyMap<string, number>,
  posted: Expense | null,
  bill: Bill,
): PostedState {
  if (!posted) return 'none';
  if (posted.amountPaise === bill.amountPaise) return 'current';
  const covered = posted.expenseDate < bill.upTo ? posted.expenseDate : bill.upTo;
  const atPosting = computeBill(service, marks, bill.month, covered);
  if (posted.amountPaise !== atPosting.amountPaise) return 'changed';
  return covered < bill.upTo ? 'behind' : 'changed';
}

/** Days counted for a month's bill: up to today in the current month. */
export const billUpTo = (month: string, today: string): string =>
  month === monthOf(today) ? today : monthEnd(month);

export function loadHouseholdList(
  snapshot: GroupSnapshot | null,
  userId: string,
  today: string,
): HouseholdList | null {
  if (!snapshot) return null;
  const month = monthOf(today);
  const items = snapshot.householdServices.map((service): ServiceToday => {
    const marks = marksByDate(snapshot.householdMarks, service.id);
    const mark = marks.get(today);
    const usual = usualQty(service, today);
    const qty = isActiveOn(service, today) ? (mark ?? usual) : 0;
    const bill = computeBill(service, marks, month, today);
    const posted = postedExpense(snapshot, service, month);
    return {
      lastMonth: lastMonthReminder(snapshot, service, marks, today),
      service,
      active: isActiveOn(service, today),
      scheduled: isScheduled(service, today),
      qty,
      usual,
      stored: markValue(snapshot, service.id, today),
      status: statusFor(service, today, qty, today),
      monthAmount: bill.amountPaise,
      billChanged: postedState(service, marks, posted, bill) === 'changed',
    };
  });
  return { currency: snapshot.group.currency, me: selfMember(snapshot, userId)?.id ?? null, items };
}

/** Last month's complete bill when it is > 0 and not posted as it stands. */
function lastMonthReminder(
  snapshot: GroupSnapshot,
  service: HouseholdService,
  marks: ReadonlyMap<string, number>,
  today: string,
): ServiceToday['lastMonth'] {
  const month = addMonths(monthOf(today), -1);
  if (!billableMonths(service, today).includes(month)) return null;
  const bill = computeBill(service, marks, month);
  if (bill.amountPaise <= 0) return null;
  const posted = postedExpense(snapshot, service, month);
  if (posted?.amountPaise === bill.amountPaise) return null;
  return { month, amount: bill.amountPaise, posted: posted !== null };
}

export interface CalendarDay {
  date: string;
  day: number;
  state: DayState;
  qty: number;
  isToday: boolean;
  /** Can be changed (inside the service's dates, not too far ahead). */
  editable: boolean;
}

export interface ServiceMonth {
  service: HouseholdService;
  currency: string;
  me: string | null;
  month: string;
  /** Blank cells before the 1st in a Monday-first week. */
  leadingBlanks: number;
  days: CalendarDay[];
  /** null for a month that hasn't started. */
  bill: Bill | null;
  billText: string[];
  posted: Expense | null;
  /** How the posted expense compares with the marks (see postedState). */
  postedState: PostedState;
  /** Kept for callers: postedState === 'changed'. */
  billChanged: boolean;
  canPost: boolean;
  prevMonth: string | null;
  nextMonth: string | null;
  unit: string;
}

export function loadServiceMonth(
  snapshot: GroupSnapshot | null,
  serviceId: string,
  month: string,
  userId: string,
  today: string,
): ServiceMonth | null {
  const service = snapshot?.householdServices.find((h) => h.id === serviceId.toLowerCase());
  if (!snapshot || !service) return null;
  const marks = marksByDate(snapshot.householdMarks, service.id);
  const lastEditable = addDays(today, MARK_FUTURE_DAYS);
  const firstEditable = addDays(today, -MARK_PAST_DAYS);
  const days = datesOfMonth(month).map((date): CalendarDay => {
    const mark = marks.get(date);
    return {
      date,
      day: Number(date.slice(8)),
      state: isActiveOn(service, date) ? dayState(service, date, mark) : 'off',
      qty: isActiveOn(service, date) ? (mark ?? usualQty(service, date)) : 0,
      isToday: date === today,
      editable:
        isActiveOn(service, date) &&
        date >= firstEditable &&
        date <= lastEditable &&
        (service.kind === 'per_unit' || isScheduled(service, date)),
    };
  });

  const billable = billableMonths(service, today);
  const started = month <= monthOf(today);
  const bill =
    started && billable.includes(month)
      ? computeBill(service, marks, month, billUpTo(month, today))
      : null;
  const posted = postedExpense(snapshot, service, month);
  const state = bill ? postedState(service, marks, posted, bill) : posted ? 'current' : 'none';
  const firstMonth = billable[0] ?? monthOf(service.startDate);
  const lastMonth = monthOf(lastEditable);
  const me = selfMember(snapshot, userId)?.id ?? null;
  return {
    service,
    currency: snapshot.group.currency,
    me,
    month,
    leadingBlanks: (weekdayOf(`${month}-01`) + 6) % 7,
    days,
    bill,
    billText: bill ? billLines(service, bill, snapshot.group.currency) : [],
    posted,
    postedState: state,
    billChanged: state === 'changed',
    canPost: me !== null && bill !== null && bill.amountPaise > 0 && state !== 'current',
    prevMonth: month > firstMonth ? addMonths(month, -1) : null,
    nextMonth: month < lastMonth ? addMonths(month, 1) : null,
    unit: service.kind === 'monthly' ? 'day' : unitWord(service.unit),
  };
}

/** Who pays and who shares a bill by default: the posted bill's people, else me and everyone. */
export function defaultBillPeople(
  snapshot: GroupSnapshot,
  posted: Expense | null,
  me: string | null,
) {
  const active = snapshot.members.filter((m) => m.deletedAt === null).map((m) => m.id);
  if (posted) {
    const payer = posted.payers[0]?.memberId;
    const sharers = posted.shares.map((s) => s.memberId).filter((id) => active.includes(id));
    return {
      paidBy: payer && active.includes(payer) ? payer : (me ?? active[0] ?? ''),
      memberIds: sharers.length > 0 ? sharers : active,
    };
  }
  return { paidBy: me ?? active[0] ?? '', memberIds: active };
}

export interface HouseholdSummary {
  /** No services yet: the row invites to add one. */
  empty: boolean;
  text: string;
  /** Needs attention: last month's bill not posted, or a posted bill changed. */
  warning: string | null;
}

/**
 * The Household services row on the group screen (app and web). Shown in every group the person can
 * edit, so the feature is easy to find; read-only viewers see it only once there are services.
 */
export function householdSummary(list: HouseholdList | null): HouseholdSummary | null {
  if (!list) return null;
  if (list.items.length === 0) {
    return list.me === null
      ? null
      : { empty: true, text: 'Track milk, maid or newspaper, and post the monthly bill here.', warning: null };
  }
  const active = list.items.filter((i) => i.active);
  const due = list.items.find((i) => i.lastMonth !== null)?.lastMonth ?? null;
  return {
    empty: false,
    text: (active.length > 0 ? active : list.items)
      .slice(0, 3)
      .map((i) => `${i.service.name}: ${i.status}`)
      .join(' · '),
    warning: due
      ? `${monthLabel(due.month).split(' ')[0]} bill ${due.posted ? 'changed since posting' : 'not posted yet'}`
      : list.items.some((i) => i.billChanged)
        ? 'A posted bill changed'
        : null,
  };
}

export interface HomeServicesGroup {
  groupId: string;
  groupName: string;
  text: string;
  warning: string | null;
}

export interface HomeServicesOverview {
  /** Groups with services: today's line each, the ones needing attention first. */
  groups: HomeServicesGroup[];
  /** Groups I can edit that have no service yet (where "Add" can go). */
  addTo: { id: string; name: string }[];
}

/**
 * Household services across all my groups, for the Home page (app and web). Same lines as each
 * group's row (householdSummary), so the two never disagree.
 */
export function homeServicesOverview(
  snapshots: readonly GroupSnapshot[],
  userId: string,
  today: string,
): HomeServicesOverview {
  const groups: HomeServicesGroup[] = [];
  const addTo: HomeServicesOverview['addTo'] = [];
  for (const snapshot of snapshots) {
    const summary = householdSummary(loadHouseholdList(snapshot, userId, today));
    if (!summary) continue;
    if (summary.empty) addTo.push({ id: snapshot.group.id, name: snapshot.group.name });
    else
      groups.push({
        groupId: snapshot.group.id,
        groupName: snapshot.group.name,
        text: summary.text,
        warning: summary.warning,
      });
  }
  // Stable sort: needing attention first, otherwise the order Home lists the groups in.
  groups.sort((a, b) => Number(b.warning !== null) - Number(a.warning !== null));
  return { groups, addTo };
}
