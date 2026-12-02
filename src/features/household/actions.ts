import { dataStore } from '@/data';
import { runCommand } from '@/data/hooks';
import { markValue } from '@/domain/commands';

import { describeHouseholdError } from './messages';

const nameIn = (groupId: string) => (memberId: string) =>
  dataStore()
    .group(groupId)
    ?.members.find((m) => m.id === memberId)?.displayName ?? 'Someone';

/** One chain per day: changes to the same day go out one after another, never side by side. */
interface DayChain {
  /** The last save started for this day; the next one waits for it. */
  tail: Promise<string | null>;
  /** Increases with every change; a waiting save that isn't the newest is skipped. */
  latest: number;
  /** A save in this burst was refused: the ones queued behind it aren't sent. */
  refused: boolean;
}
const chains = new Map<string, DayChain>();

/**
 * Set one day (null = back to usual). Returns an error text (offline included), or null when saved
 * or replaced by a newer change to the same day.
 *
 * `expected` (what the day was, so a flatmate's mark is never silently overwritten) is read only
 * when this save's turn comes, after the previous save of the same day has settled. Read earlier,
 * it would include our own change still on its way, and two quick taps could reach the server in
 * the wrong order: a false "someone changed this day", and the day left at the older value.
 * Taps that pile up while one is in flight collapse into the newest.
 */
export function saveMark(
  groupId: string,
  serviceId: string,
  date: string,
  qty: number | null,
): Promise<string | null> {
  const key = `${groupId}/${serviceId}/${date}`.toLowerCase();
  const chain = chains.get(key) ?? { tail: Promise.resolve(null), latest: 0, refused: false };
  const turn = ++chain.latest;

  const run = async (): Promise<string | null> => {
    // A newer change to this day is waiting: it replaces this one.
    if (turn !== chain.latest) return null;
    // An earlier tap was refused (someone else changed the day): its alert already says to check
    // the day; sending this one on top of their mark would overwrite it unseen.
    if (chain.refused) return null;
    const snapshot = dataStore().group(groupId);
    const expected = snapshot ? markValue(snapshot, serviceId, date) : null;
    const result = await runCommand('household.mark', { groupId, serviceId, date, qty, expected });
    if (result.ok) return null;
    chain.refused = true;
    return describeHouseholdError(result.error, nameIn(groupId), snapshot?.group.currency ?? 'INR');
  };

  const tail = chain.tail.then(run, run);
  chain.tail = tail;
  chains.set(key, chain);
  const forget = () => {
    // The burst is over: forget the chain (a later tap starts fresh, refused or not).
    if (chains.get(key) === chain && chain.tail === tail) chains.delete(key);
  };
  void tail.then(forget, forget);
  return tail;
}

export { nameIn };
