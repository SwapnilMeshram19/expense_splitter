import Database from 'better-sqlite3';

import { ApiError, type Api, type CommandRequest, type CommandResult } from '@/api/client';
import { applyPlan, planCommand, type Command } from '@/domain/commands';
import type { GroupSnapshot } from '@/domain/model';

import { createSqlitePersistence, type SyncSqlite } from '../sqlitePersistence';
import { DataStore, PENDING_USER } from '../store';

const U1 = 'a0000000-0000-4000-8000-000000000001';
const U2 = 'a0000000-0000-4000-8000-000000000002';
const G = '90000000-0000-4000-8000-000000000001';
const ME = 'b0000000-0000-4000-8000-000000000001';
const MOM = 'b0000000-0000-4000-8000-000000000002';

const dinner = (id: string) => ({
  groupId: G,
  id,
  description: 'Dinner',
  amountPaise: 600,
  expenseDate: '2026-10-01',
  payers: [{ memberId: ME, amountPaise: 600 }],
  splitInput: { type: 'equal' as const, memberIds: [ME, MOM] },
});
const eid = (n: number) => `e0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

/** A fake server: applies commands with the shared planner, like the real `api` function. */
function fakeServer() {
  let groups = new Map<string, GroupSnapshot>();
  let rev = 0;
  const state = {
    online: true,
    calls: [] as string[],
    refuse: null as null | { code: string },
    /** Apply the next N runs, then lose the answer (the connection drops on the way back). */
    loseAnswers: 0,
    /** Fail the next N runs before they arrive (a server hiccup). */
    hiccups: 0,
    requestIds: [] as string[],
  };
  /** Like the real api: a repeated request id gets its first answer, never a second write. */
  const answers = new Map<string, CommandResult>();
  const bump = (s: GroupSnapshot): GroupSnapshot => ({ ...s, rev: String(++rev) });
  const answer = (c: CommandRequest): CommandResult => {
    if (state.refuse) return { requestId: c.requestId, ok: false, error: state.refuse as never };
    const cmd = c as Command;
    const gid = (cmd.op === 'group.create' ? cmd.input.id : cmd.input.groupId).toLowerCase();
    const planned = planCommand(groups.get(gid) ?? null, { userId: U1, now: 5, newId: () => 'x' }, cmd);
    if (!planned.ok) return { requestId: c.requestId, ok: false, error: planned.error };
    groups.set(gid, bump(applyPlan(groups.get(gid) ?? null, planned.plan)!));
    return { requestId: c.requestId, ok: true };
  };

  const api: Api = {
    async run(commands: CommandRequest[]) {
      state.calls.push(`run:${commands.map((c) => c.op).join(',')}`);
      state.requestIds.push(...commands.map((c) => c.requestId));
      if (!state.online) throw new ApiError('OFFLINE');
      if (state.hiccups > 0) {
        state.hiccups--;
        throw new ApiError('SERVER');
      }
      const results = commands.map((c): CommandResult => {
        const seen = answers.get(c.requestId);
        if (seen) return seen;
        const result = answer(c);
        answers.set(c.requestId, result);
        return result;
      });
      if (state.loseAnswers > 0) {
        state.loseAnswers--;
        throw new ApiError('OFFLINE');
      }
      return results;
    },
    async listGroups(known) {
      state.calls.push('listGroups');
      if (!state.online) throw new ApiError('OFFLINE');
      return [...groups.values()].map((s) => ({ id: s.group.id, rev: s.rev, ...(known[s.group.id] === s.rev ? {} : { snapshot: s }) }));
    },
    async getGroup(id, knownRev) {
      state.calls.push('getGroup');
      if (!state.online) throw new ApiError('OFFLINE');
      const s = groups.get(id);
      if (!s) return { status: 'FORBIDDEN' };
      return s.rev === knownRev ? { status: 'UNCHANGED' } : { status: 'OK', snapshot: s };
    },
    async listActivity() {
      return { entries: [], more: false };
    },
  };
  return { api, state, groups: () => groups, reset: () => (groups = new Map()) };
}

function sqlite(): SyncSqlite {
  const db = new Database(':memory:');
  return {
    execSync: (sql) => db.exec(sql),
    runSync: (sql, ...params) => db.prepare(sql).run(...params),
    getAllSync: <T,>(sql: string, ...params: (string | number | null)[]) => db.prepare(sql).all(...params) as T[],
  };
}

let ids = 0;
function setup(options: { persistence?: boolean } = {}) {
  const server = fakeServer();
  const db = sqlite();
  const persistence = options.persistence === false ? undefined : createSqlitePersistence(db);
  const store = new DataStore({
    api: server.api,
    persistence,
    network: { isOnline: () => server.state.online },
    newId: () => `c0000000-0000-4000-8000-${String(++ids).padStart(12, '0')}`,
    now: () => 1_000,
    retryDelaysMs: [0, 0],
  });
  store.hydrate();
  return { server, store, db, persistence };
}

async function withGroup() {
  const t = setup();
  t.store.setUser(U1);
  const created = await t.store.run('group.create', { id: G, name: 'Goa', myMemberId: ME, myName: 'Asha', members: [{ id: MOM, name: 'Mom' }] });
  expect(created).toEqual({ ok: true, entityId: G });
  return t;
}

describe('DataStore', () => {
  it('saves online: shows the server copy once confirmed', async () => {
    const { store, server } = await withGroup();
    const res = await store.run('expense.add', dinner(eid(1)));
    expect(res).toEqual({ ok: true, entityId: eid(1) });
    expect(store.group(G)!.expenses.map((e) => e.id)).toEqual([eid(1)]);
    expect(store.pendingStatus(eid(1))).toBeNull();
    expect(server.state.calls).toContain('getGroup');
  });

  it('returns validation errors without sending anything', async () => {
    const { store, server } = await withGroup();
    const before = server.state.calls.length;
    expect(await store.run('expense.add', { ...dinner(eid(1)), description: ' ' })).toEqual({
      ok: false,
      error: { code: 'DESCRIPTION_REQUIRED' },
    });
    expect(server.state.calls.length).toBe(before);
  });

  it('offline: refuses every save at once, shows and keeps nothing; cached groups stay readable', async () => {
    const t = await withGroup();
    t.server.state.online = false;
    t.store.setOnline(false);
    const callsBefore = t.server.state.calls.length;
    expect(await t.store.run('expense.add', dinner(eid(1)))).toEqual({ ok: false, error: { code: 'OFFLINE' } });
    expect(await t.store.run('group.update', { groupId: G, expectedVersion: 1, name: 'Goa!' })).toEqual({ ok: false, error: { code: 'OFFLINE' } });
    expect(t.server.state.calls.length).toBe(callsBefore); // nothing went out
    expect(t.store.group(G)!.expenses).toEqual([]);
    expect(t.store.pendingOps()).toEqual([]);
    expect(t.store.getStatus()).toEqual(expect.objectContaining({ online: false, queued: 0 }));

    // Next launch, still offline: the group is there to look at, nothing waits to send.
    const again = new DataStore({ api: t.server.api, persistence: t.persistence, network: { isOnline: () => false } });
    again.hydrate();
    expect(again.getUserId()).toBe(U1);
    expect(again.group(G)!.group.name).toBe('Goa');
    expect(again.getStatus()).toEqual(expect.objectContaining({ online: false, queued: 0, failed: 0 }));
  });

  it('a lost answer is resent with the same request id: saved once', async () => {
    const { store, server } = await withGroup();
    server.state.loseAnswers = 1; // applied, but the answer never comes back
    const callsBefore = server.state.requestIds.length;
    expect(await store.run('expense.add', dinner(eid(1)))).toEqual({ ok: true, entityId: eid(1) });
    const sent = server.state.requestIds.slice(callsBefore);
    expect(sent).toHaveLength(2);
    expect(sent[0]).toBe(sent[1]);
    expect(server.groups().get(G)!.expenses).toHaveLength(1);
    expect(store.group(G)!.expenses.map((e) => e.id)).toEqual([eid(1)]);
  });

  it('retries a server hiccup', async () => {
    const { store, server } = await withGroup();
    server.state.hiccups = 2;
    expect(await store.run('expense.add', dinner(eid(1)))).toEqual({ ok: true, entityId: eid(1) });
    expect(server.groups().get(G)!.expenses).toHaveLength(1);
  });

  it('Save tapped again after the connection dropped mid-save: no duplicate', async () => {
    const { store, server } = await withGroup();
    // Arrives, but every answer is lost: the person sees "You're offline".
    server.state.loseAnswers = 3;
    expect(await store.run('expense.add', dinner(eid(1)))).toEqual({ ok: false, error: { code: 'OFFLINE' } });
    expect(store.pendingOps()).toEqual([]);
    // Back online, the same form (same expense id) saves again: recognised as already saved.
    expect(await store.run('expense.add', dinner(eid(1)))).toEqual({ ok: true, entityId: eid(1) });
    expect(server.groups().get(G)!.expenses).toHaveLength(1);
    expect(store.group(G)!.expenses).toHaveLength(1);
    // And once the group is refetched, the local check alone says so (nothing is sent).
    const runs = server.state.calls.filter((c) => c.startsWith('run:')).length;
    expect(await store.run('expense.add', dinner(eid(1)))).toEqual({ ok: true, entityId: eid(1) });
    expect(server.state.calls.filter((c) => c.startsWith('run:')).length).toBe(runs);
  });

  it('a new group made again after a lost answer is the same group', async () => {
    const t = setup();
    t.store.setUser(U1);
    t.server.state.loseAnswers = 3;
    const create = { id: G, name: 'Goa', myMemberId: ME, myName: 'Asha' };
    expect(await t.store.run('group.create', create)).toEqual({ ok: false, error: { code: 'OFFLINE' } });
    expect(await t.store.run('group.create', create)).toEqual({ ok: true, entityId: G });
    expect(t.server.groups().size).toBe(1);
  });

  it('first launch offline (no account yet): nothing can be saved', async () => {
    const t = setup();
    t.server.state.online = false;
    expect(t.store.planningUserId()).toBe(PENDING_USER);
    expect(await t.store.run('group.create', { id: G, name: 'Goa', myMemberId: ME, myName: 'Asha' })).toEqual({
      ok: false,
      error: { code: 'OFFLINE' },
    });
    expect(t.store.groups()).toEqual([]);
  });

  it('sends changes left in an older version’s offline queue once, and keeps refused ones to retry', async () => {
    const t = await withGroup();
    // What an older build left on the phone: two offline expenses.
    const left = (n: number) => ({
      requestId: `f0000000-0000-4000-8000-00000000000${n}`,
      groupId: G,
      cmd: { op: 'expense.add', input: dinner(eid(n)) } as Command,
      at: 900,
      status: 'queued' as const,
    });
    t.persistence!.putOp(left(1));
    t.persistence!.putOp(left(2));

    const again = new DataStore({ api: t.server.api, persistence: t.persistence, network: { isOnline: () => true } });
    again.hydrate();
    expect(again.getStatus().queued).toBe(2);
    expect(again.group(G)!.expenses).toHaveLength(2); // shown as not sent yet
    t.server.state.refuse = { code: 'UNKNOWN_MEMBER' };
    await again.flush();
    expect(again.getStatus()).toEqual(expect.objectContaining({ queued: 0, failed: 2 }));
    expect(again.group(G)!.expenses).toHaveLength(0); // not shown as if saved

    t.server.state.refuse = null;
    again.pendingOps(G).forEach((op) => again.retryOp(op.requestId));
    await again.flush();
    expect(again.getStatus().failed).toBe(0);
    expect(t.server.groups().get(G)!.expenses).toHaveLength(2);

    // Sent and gone from the phone: a third launch has nothing left.
    const third = new DataStore({ api: t.server.api, persistence: t.persistence, network: { isOnline: () => true } });
    third.hydrate();
    expect(third.pendingOps()).toEqual([]);
  });

  it('drops groups the server no longer shows me, and clears everything for another account', async () => {
    const t = await withGroup();
    t.server.reset();
    await t.store.refreshAll();
    expect(t.store.groups()).toEqual([]);

    const u = await withGroup();
    u.store.setUser(U2);
    expect(u.store.groups()).toEqual([]);
  });

  it('only refetches what changed', async () => {
    const t = await withGroup();
    await t.store.refreshAll();
    const before = t.store.group(G);
    await t.store.refreshAll();
    expect(t.store.group(G)).toBe(before);
  });

});
