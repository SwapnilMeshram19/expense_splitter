/**
 * Saving days through the real DataStore against a fake server that runs the shared planner, with
 * a slow network: quick taps on the same day must reach the server in order.
 */
import type { Api, CommandRequest, CommandResult } from '@/api/client';
import { configureDataStore, dataStore } from '@/data';
import {
  applyPlan,
  markValue,
  planCommand,
  type Command,
  type CommandInputs,
} from '@/domain/commands';
import { ALL_WEEKDAYS } from '@/domain/household';
import type { GroupSnapshot } from '@/domain/model';

import { saveMark } from '../actions';

const U1 = 'a0000000-0000-4000-8000-000000000001';
const U2 = 'a0000000-0000-4000-8000-000000000002';
const G = '90000000-0000-4000-8000-000000000001';
const ME = 'b0000000-0000-4000-8000-000000000001';
const RIYA = 'b0000000-0000-4000-8000-000000000002';
const MILK = '70000000-0000-4000-8000-000000000001';
const NOW = Date.UTC(2026, 10, 20, 6);
const DAY = '2026-11-20';

function fakeServer() {
  let group: GroupSnapshot | null = null;
  let rev = 0;
  let n = 0;
  const state = {
    /** Each run waits for this before answering (a slow network). */
    gate: null as Promise<void> | null,
    /** Only the next run waits for this one (a slow request overtaken by a later one). */
    gateOnce: null as Promise<void> | null,
    sent: [] as { qty: unknown; expected: unknown }[],
  };
  const apply = <K extends keyof CommandInputs>(userId: string, op: K, input: CommandInputs[K]) => {
    const planned = planCommand(
      group,
      { userId, now: NOW, newId: () => `d0000000-0000-4000-8000-${String(++n).padStart(12, '0')}` },
      { op, input } as Command,
    );
    if (!planned.ok) return planned;
    group = { ...applyPlan(group, planned.plan)!, rev: String(++rev) };
    return planned;
  };
  const api: Api = {
    async run(commands: CommandRequest[]) {
      // Read the command before waiting, like a request already on the wire.
      for (const c of commands)
        if (c.op === 'household.mark')
          state.sent.push({ qty: c.input.qty, expected: c.input.expected });
      const once = state.gateOnce;
      state.gateOnce = null;
      if (once) await once;
      if (state.gate) await state.gate;
      return commands.map((c): CommandResult => {
        const r = apply(U1, c.op as never, c.input as never);
        return r.ok
          ? { requestId: c.requestId, ok: true }
          : { requestId: c.requestId, ok: false, error: r.error };
      });
    },
    async listGroups() {
      return group ? [{ id: G, rev: group.rev, snapshot: group }] : [];
    },
    async getGroup(_id, knownRev) {
      if (!group) return { status: 'FORBIDDEN' };
      return group.rev === knownRev ? { status: 'UNCHANGED' } : { status: 'OK', snapshot: group };
    },
    async listActivity() {
      return { entries: [], more: false };
    },
  };
  return { api, state, apply, group: () => group, setGroup: (g: GroupSnapshot) => (group = g) };
}

let ids = 0;
async function setup() {
  const server = fakeServer();
  server.apply(U1, 'group.create', {
    id: G,
    name: 'Flat',
    myMemberId: ME,
    myName: 'Asha',
    members: [{ id: RIYA, name: 'Riya' }],
  });
  // Riya has joined (as accepting an invite does).
  const g = server.group()!;
  server.setGroup({
    ...g,
    members: g.members.map((m) => (m.id === RIYA ? { ...m, userId: U2 } : m)),
  });
  server.apply(U1, 'household.create', {
    groupId: G,
    id: MILK,
    name: 'Milk',
    kind: 'per_unit',
    unit: 'L',
    defaultQty: 100,
    rates: [{ from: '2026-11-01', ratePaise: 3000 }],
    weekdays: ALL_WEEKDAYS,
    paidLeaves: 0,
    startDate: '2026-11-01',
    endDate: null,
  });
  const store = configureDataStore({
    api: server.api,
    network: { isOnline: () => true },
    newId: () => `c0000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`,
    now: () => NOW,
  });
  store.hydrate();
  store.setUser(U1);
  await store.refreshGroup(G);
  return server;
}

const serverDay = (server: ReturnType<typeof fakeServer>) => markValue(server.group()!, MILK, DAY);
const shownDay = () => markValue(dataStore().group(G)!, MILK, DAY);

function slow(server: ReturnType<typeof fakeServer>) {
  let open!: () => void;
  server.state.gate = new Promise<void>((resolve) => (open = resolve));
  return () => {
    server.state.gate = null;
    open();
  };
}

describe('saveMark on a slow network', () => {
  it('sends quick changes of the same day one after another, each based on the last', async () => {
    const server = await setup();
    // The first request is slow; anything sent next would overtake it.
    let releaseFirst!: () => void;
    server.state.gateOnce = new Promise<void>((resolve) => (releaseFirst = resolve));
    const first = saveMark(G, MILK, DAY, 0); // none today
    await new Promise((r) => setTimeout(r, 0));
    const second = saveMark(G, MILK, DAY, 200); // oh, 2 L after all
    await new Promise((r) => setTimeout(r, 0));
    releaseFirst();
    await expect(first).resolves.toBeNull();
    await expect(second).resolves.toBeNull();
    expect(server.state.sent).toEqual([
      { qty: 0, expected: null },
      { qty: 200, expected: 0 },
    ]);
    expect(serverDay(server)).toBe(200);
    expect(shownDay()).toBe(200);
  });

  it('collapses taps that pile up while one is on its way into the newest', async () => {
    const server = await setup();
    const release = slow(server);
    const saves = [saveMark(G, MILK, DAY, 150)];
    await Promise.resolve();
    saves.push(saveMark(G, MILK, DAY, 200), saveMark(G, MILK, DAY, 250));
    release();
    await expect(Promise.all(saves)).resolves.toEqual([null, null, null]);
    expect(server.state.sent.map((s) => s.qty)).toEqual([150, 250]);
    expect(serverDay(server)).toBe(250);
  });

  it('after someone else’s mark: shows theirs and doesn’t send the taps queued behind', async () => {
    const server = await setup();
    // Riya marks the day on her phone; this phone hasn't seen it.
    const marked = server.apply(U2, 'household.mark', {
      groupId: G,
      serviceId: MILK,
      date: DAY,
      qty: 300,
      expected: null,
    });
    expect(marked.ok).toBe(true);
    const release = slow(server);
    const first = saveMark(G, MILK, DAY, 0);
    await Promise.resolve();
    const second = saveMark(G, MILK, DAY, 50);
    release();
    await expect(first).resolves.toMatch(/Someone just changed this day/);
    await expect(second).resolves.toBeNull();
    expect(server.state.sent).toHaveLength(1);
    // Her 3 L is on screen right away (the refused save refetched the group).
    expect(shownDay()).toBe(300);
    // The next tap starts fresh and builds on her mark.
    await expect(saveMark(G, MILK, DAY, 0)).resolves.toBeNull();
    expect(serverDay(server)).toBe(0);
  });

  it('keeps different days independent', async () => {
    const server = await setup();
    await Promise.all([saveMark(G, MILK, DAY, 0), saveMark(G, MILK, '2026-11-19', 200)]);
    expect(serverDay(server)).toBe(0);
    expect(markValue(server.group()!, MILK, '2026-11-19')).toBe(200);
  });
});

describe('a missing migration', () => {
  it('says so instead of pretending it saved', async () => {
    const server = await setup();
    // What the api function answers when the household tables aren't there.
    jest
      .spyOn(server.api, 'run')
      .mockImplementationOnce(async (commands) =>
        commands.map(
          (c) =>
            ({ requestId: c.requestId, ok: false, error: { code: 'NOT_READY' } }) as CommandResult,
        ),
      );
    await expect(saveMark(G, MILK, DAY, 0)).resolves.toMatch(/switched on/);
  });
});
