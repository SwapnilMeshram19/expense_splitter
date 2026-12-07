/**
 * The month as people live it: post mid-month, keep marking, close the month, remind next month.
 */
import { applyPlan, planCommand, type CommandInputs } from '@/domain/commands';
import { ALL_WEEKDAYS, dayState, type ServiceFields } from '@/domain/household';
import type { GroupSnapshot } from '@/domain/model';

import { initialForm, priceChanged, toFields } from '../serviceForm';
import {
  homeServicesOverview,
  householdSummary,
  loadHouseholdList,
  loadServiceMonth,
} from '../view';

const U1 = 'a0000000-0000-4000-8000-000000000001';
const G = '90000000-0000-4000-8000-000000000001';
const ME = 'b0000000-0000-4000-8000-000000000001';
const RIYA = 'b0000000-0000-4000-8000-000000000002';
const MILK = '70000000-0000-4000-8000-000000000001';
const E1 = 'e0000000-0000-4000-8000-000000000001';
const E2 = 'e0000000-0000-4000-8000-000000000002';

let seq = 0;
function run<K extends keyof CommandInputs>(
  s: GroupSnapshot | null,
  op: K,
  input: CommandInputs[K],
  today: string,
): GroupSnapshot {
  const now = Date.parse(`${today}T06:00:00Z`);
  const plan = planCommand(
    s,
    { userId: U1, now, newId: () => `d0000000-0000-4000-8000-${String(++seq).padStart(12, '0')}` },
    { op, input },
  );
  if (!plan.ok) throw new Error(`${op}: ${JSON.stringify(plan.error)}`);
  return applyPlan(s, plan.plan)!;
}

const milk: ServiceFields = {
  name: 'Milk',
  kind: 'per_unit',
  unit: 'L',
  defaultQty: 100,
  rates: [{ from: '2026-10-01', ratePaise: 3000 }],
  weekdays: ALL_WEEKDAYS,
  paidLeaves: 0,
  startDate: '2026-10-01',
  endDate: null,
};

function group(): GroupSnapshot {
  let s = run(
    null,
    'group.create',
    { id: G, name: 'Flat', myMemberId: ME, myName: 'Asha', members: [{ id: RIYA, name: 'Riya' }] },
    '2026-10-01',
  );
  s = run(s, 'household.create', { groupId: G, id: MILK, ...milk }, '2026-10-01');
  return s;
}

const post = (s: GroupSnapshot, today: string, month: string, upTo: string, expenseId: string) => {
  const service = s.householdServices[0]!;
  const postedId = service.bills[month];
  const posted = postedId ? s.expenses.find((e) => e.id === postedId) : undefined;
  return run(
    s,
    'household.postBill',
    {
      groupId: G,
      serviceId: MILK,
      expectedVersion: service.version,
      month,
      upTo,
      expenseId,
      expectedExpenseVersion: posted?.version ?? null,
      paidByMemberId: ME,
      memberIds: [ME, RIYA],
    },
    today,
  );
};

describe('a bill posted mid-month', () => {
  // Posted on 20 Oct: 20 L = ₹600.
  const posted = () => post(group(), '2026-10-20', '2026-10', '2026-10-20', E1);

  it('is "posted till" (not "changed") as the month goes on', () => {
    const m = loadServiceMonth(posted(), MILK, '2026-10', U1, '2026-10-25')!;
    expect(m.bill!.amountPaise).toBe(25 * 3000);
    expect(m.postedState).toBe('behind');
    expect(m.billChanged).toBe(false);
    expect(m.canPost).toBe(true);
    const list = loadHouseholdList(posted(), U1, '2026-10-25')!;
    expect(list.items[0]!.billChanged).toBe(false);
  });

  it('is "changed" when a day it covered changes', () => {
    const s = run(
      posted(),
      'household.mark',
      { groupId: G, serviceId: MILK, date: '2026-10-10', qty: 0, expected: null },
      '2026-10-25',
    );
    expect(loadServiceMonth(s, MILK, '2026-10', U1, '2026-10-25')!.postedState).toBe('changed');
    expect(loadHouseholdList(s, U1, '2026-10-25')!.items[0]!.billChanged).toBe(true);
  });

  it('is not "changed" by a day after it', () => {
    const s = run(
      posted(),
      'household.mark',
      { groupId: G, serviceId: MILK, date: '2026-10-24', qty: 0, expected: null },
      '2026-10-25',
    );
    expect(loadServiceMonth(s, MILK, '2026-10', U1, '2026-10-25')!.postedState).toBe('behind');
  });

  it('is current once updated to today, and the same day is no change', () => {
    const s = post(posted(), '2026-10-25', '2026-10', '2026-10-25', E2);
    const m = loadServiceMonth(s, MILK, '2026-10', U1, '2026-10-25')!;
    expect(m.postedState).toBe('current');
    expect(m.canPost).toBe(false);
    expect(m.posted!.id).toBe(E1); // updated in place
  });
});

describe('last month', () => {
  it('reminds on the list until its bill is posted as it stands', () => {
    let s = group();
    // 1 Nov: October is over and not posted.
    let item = loadHouseholdList(s, U1, '2026-11-01')!.items[0]!;
    expect(item.lastMonth).toEqual({ month: '2026-10', amount: 31 * 3000, posted: false });
    // Posted on 20 Oct only: reminds to update.
    s = post(group(), '2026-10-20', '2026-10', '2026-10-20', E1);
    item = loadHouseholdList(s, U1, '2026-11-01')!.items[0]!;
    expect(item.lastMonth).toEqual({ month: '2026-10', amount: 31 * 3000, posted: true });
    // Posted for the full month: no reminder.
    s = post(s, '2026-11-01', '2026-10', '2026-10-31', E2);
    expect(loadHouseholdList(s, U1, '2026-11-01')!.items[0]!.lastMonth).toBeNull();
    expect(loadServiceMonth(s, MILK, '2026-10', U1, '2026-11-01')!.postedState).toBe('current');
  });

  it('a posted-mid-month bill of a past month offers the full month', () => {
    const s = post(group(), '2026-10-20', '2026-10', '2026-10-20', E1);
    const m = loadServiceMonth(s, MILK, '2026-10', U1, '2026-11-05')!;
    expect(m.bill!.complete).toBe(true);
    expect(m.postedState).toBe('behind');
  });

  it('doesn’t remind for a service started this month', () => {
    let s = group();
    s = run(
      s,
      'household.update',
      {
        groupId: G,
        serviceId: MILK,
        expectedVersion: 1,
        ...milk,
        startDate: '2026-11-01',
        rates: [{ from: '2026-11-01', ratePaise: 3000 }],
      },
      '2026-11-01',
    );
    expect(loadHouseholdList(s, U1, '2026-11-03')!.items[0]!.lastMonth).toBeNull();
  });
});

describe('calendar', () => {
  it('doesn’t offer days the server would refuse (over 366 days back)', () => {
    const s = group();
    const m = loadServiceMonth(s, MILK, '2026-10', U1, '2027-10-10')!;
    expect(m.days.find((d) => d.date === '2026-10-08')!.editable).toBe(false);
    expect(m.days.find((d) => d.date === '2026-10-09')!.editable).toBe(true);
  });
});

describe('switching between per unit and monthly', () => {
  it('uses the new price for every day, with no "applies from"', () => {
    const service = run(
      group(),
      'household.update',
      {
        groupId: G,
        serviceId: MILK,
        expectedVersion: 1,
        ...milk,
        rates: [...milk.rates, { from: '2026-10-15', ratePaise: 3200 }],
      },
      '2026-10-20',
    ).householdServices[0]!;
    const state = {
      ...initialForm(service, '2026-10-20', 'INR'),
      kind: 'monthly' as const,
      priceText: '3000',
    };
    expect(priceChanged(state, service, '2026-10-20', 'INR')).toBe(false);
    const fields = toFields(state, service, '2026-10-20', 'INR');
    expect(fields.ok && fields.fields.rates).toEqual([{ from: '2026-10-01', ratePaise: 300_000 }]);
  });

  it('shows a day with an old quantity as "came" on a monthly service', () => {
    const service = { ...group().householdServices[0]!, kind: 'monthly' as const, unit: null };
    expect(dayState(service, '2026-10-05', 250)).toBe('usual');
    expect(dayState(service, '2026-10-05', 0)).toBe('absent');
  });
});

describe('the Household services row on the group screen', () => {
  it('invites to add a service in a group without one (members only)', () => {
    const s = run(
      null,
      'group.create',
      { id: G, name: 'Flat', myMemberId: ME, myName: 'Asha' },
      '2026-10-01',
    );
    expect(householdSummary(loadHouseholdList(s, U1, '2026-10-05'))).toEqual({
      empty: true,
      text: 'Track milk, maid or newspaper, and post the monthly bill here.',
      warning: null,
    });
    expect(
      householdSummary(loadHouseholdList(s, 'a0000000-0000-4000-8000-000000000009', '2026-10-05')),
    ).toBeNull();
  });

  it('shows today and last month’s unposted bill', () => {
    const summary = householdSummary(loadHouseholdList(group(), U1, '2026-11-02'))!;
    expect(summary).toEqual({
      empty: false,
      text: 'Milk: 1 L as usual',
      warning: 'Oct bill not posted yet',
    });
  });
});

describe('Household services on the Home page', () => {
  const G2 = '90000000-0000-4000-8000-000000000002';
  const emptyGroup = () =>
    run(
      null,
      'group.create',
      { id: G2, name: 'Office', myMemberId: ME, myName: 'Asha' },
      '2026-10-01',
    );

  it('lists groups with services, needing attention first, and where to add one', () => {
    const posted = post(group(), '2026-11-01', '2026-10', '2026-10-31', E1);
    const overview = homeServicesOverview([emptyGroup(), posted], U1, '2026-11-02');
    expect(overview.groups).toEqual([
      { groupId: G, groupName: 'Flat', text: 'Milk: 1 L as usual', warning: null },
    ]);
    expect(overview.addTo).toEqual([{ id: G2, name: 'Office' }]);
  });

  it('puts an unposted bill first', () => {
    const quiet = run(
      run(
        null,
        'group.create',
        { id: G2, name: 'Office', myMemberId: ME, myName: 'Asha' },
        '2026-10-01',
      ),
      'household.create',
      {
        groupId: G2,
        id: '70000000-0000-4000-8000-000000000002',
        ...milk,
        startDate: '2026-11-01',
        rates: [{ from: '2026-11-01', ratePaise: 3000 }],
      },
      '2026-11-01',
    );
    const overview = homeServicesOverview([quiet, group()], U1, '2026-11-02');
    expect(overview.groups.map((g) => [g.groupName, g.warning])).toEqual([
      ['Flat', 'Oct bill not posted yet'],
      ['Office', null],
    ]);
  });

  it('offers nothing in groups I can’t edit', () => {
    expect(
      homeServicesOverview([emptyGroup()], 'a0000000-0000-4000-8000-000000000009', '2026-11-02'),
    ).toEqual({
      groups: [],
      addTo: [],
    });
  });
});
