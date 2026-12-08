import { Fragment, useState } from 'react';
import { Link } from 'wouter';

import { dataStore } from '@/data';
import { useData, useDataStatus } from '@/data/hooks';
import { formatMoney, formatMoneyList } from '@/domain/currency';
import { homeAdAfter } from '@/features/ads/adPolicy';
import { describeMyBalance } from '@/features/balances/describe';
import { homeServicesOverview } from '@/features/household/view';
import { loadOverview } from '@/features/overview/loadOverview';
import { todayIsoDate } from '@/lib/dates';

import { InlineAd } from '../ads/InlineAd';
import { hasAccount, useAuth } from '../platform/auth';
import { refreshNow } from '../platform/data';
import { hideHomeServicesHint, homeServicesHintHidden } from '../platform/prefs';
import { useScreenOpen } from '../ui/hooks';
import { Avatar, Card, CardHead, Icon, Spinner } from '../ui/kit';
import { Landing } from './Landing';

export function HomeScreen() {
  useScreenOpen('');
  const auth = useAuth();
  const status = useDataStatus();
  const overview = useData(() => loadOverview(dataStore().groups(), dataStore().planningUserId()));

  if (auth.status === 'loading') return <Spinner />;
  if (overview.groups.length === 0) {
    if (hasAccount(auth) && !status.loadedFromServer && status.refreshing) {
      return <Spinner label="Loading your groups…" />;
    }
    return <Landing />;
  }

  const owedToMe = formatMoneyList(
    overview.totals.map((t) => ({ currency: t.currency, minor: t.owedToMe })),
  );
  const iOwe = formatMoneyList(
    overview.totals.map((t) => ({ currency: t.currency, minor: t.iOwe })),
  );
  const firstCurrency = overview.totals[0]?.currency ?? overview.groups[0]!.group.currency;

  return (
    <>
      <div className="bill">
        {overview.totals.length === 0 ? (
          <>
            <span className="bill-label">Across all your groups</span>
            <span className="bill-amount">All settled up</span>
          </>
        ) : (
          <>
            <span className="bill-label">You are owed</span>
            <span className="bill-amount">{owedToMe || formatMoney(0, firstCurrency)}</span>
          </>
        )}
        <hr className="perforation" />
        <div className="bill-foot">
          <span>
            {overview.groups.length} {overview.groups.length === 1 ? 'group' : 'groups'}
          </span>
          {iOwe ? <strong>You owe {iOwe}</strong> : null}
        </div>
      </div>

      <HomeServices />

      <div className="page-head">
        <h2 className="grow">Your groups</h2>
        <button
          type="button"
          className="icon-btn"
          aria-label="Refresh"
          disabled={status.refreshing}
          onClick={() => void refreshNow()}
        >
          <Icon name="refresh" />
        </button>
        <Link href="/groups/new" className="btn small">
          <Icon name="plus" size={16} /> New group
        </Link>
      </div>

      <div className="group-grid">
        {overview.groups.map((g, i) => {
          const balance = describeMyBalance(g.myBalance, g.group.currency);
          const pending = dataStore().pendingStatus(g.group.id);
          return (
            <Fragment key={g.group.id}>
              <Link href={`/groups/${g.group.id}`} className="group-tile">
                <Avatar name={g.group.name} seed={g.group.id} size="lg" />
                <div className="grow">
                  <div className="row-title ellipsis">{g.group.name}</div>
                  <div className="row-sub">
                    {g.activeMemberCount} {g.activeMemberCount === 1 ? 'person' : 'people'}{' '}
                    {pending ? (
                      <span className="chip">
                        {pending === 'failed' ? 'Not saved' : 'Not sent yet'}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className={`row-end ${balance.tone}`}>
                  <div>{balance.lead}</div>
                  {balance.amount ? <div className="amount">{balance.amount}</div> : null}
                </div>
              </Link>
              {i + 1 === homeAdAfter(overview.groups.length) ? <InlineAd /> : null}
            </Fragment>
          );
        })}
      </div>

      <div className="row wrap">
        <Link href="/join" className="btn ghost">
          Join a group with a code
        </Link>
        <Link href="/intro" className="btn ghost">
          <Icon name="info" size={18} /> About the app
        </Link>
      </div>
    </>
  );
}

/**
 * Today's household services across my groups (same lines as each group's row and the app's Home),
 * or, before the first service, a dismissible invitation with a link per group.
 */
function HomeServices() {
  const today = todayIsoDate();
  const overview = useData(
    () => homeServicesOverview(dataStore().groups(), dataStore().planningUserId(), today),
    [today],
  );
  const [hidden, setHidden] = useState(homeServicesHintHidden);

  if (overview.groups.length > 0) {
    return (
      <Card flush>
        <CardHead title="Household services today" />
        {overview.groups.map((g) => (
          <Link key={g.groupId} href={`/groups/${g.groupId}/home`} className="list-row">
            <span className="tile sw-2" aria-hidden="true">
              <Icon name="household" />
            </span>
            <div className="grow">
              <div className="row-title ellipsis">{g.groupName}</div>
              <div className="row-sub">{g.text}</div>
              {g.warning ? <div className="row-sub warning">{g.warning}</div> : null}
            </div>
            <Icon name="forward" size={18} />
          </Link>
        ))}
      </Card>
    );
  }

  if (overview.addTo.length === 0 || hidden) return null;
  return (
    <Card>
      <div className="row">
        <span className="tile sw-2" aria-hidden="true">
          <Icon name="household" />
        </span>
        <div className="grow">
          <div className="row-title">Household services</div>
          <div className="row-sub">
            Track milk, maid or newspaper, and post the monthly bill to a group.
          </div>
        </div>
      </div>
      <div className="row wrap">
        {overview.addTo.slice(0, 3).map((g) => (
          <Link key={g.id} href={`/groups/${g.id}/home/new`} className="btn small secondary">
            <Icon name="plus" size={16} /> Add to {g.name}
          </Link>
        ))}
        <button
          type="button"
          className="btn small ghost"
          onClick={() => {
            hideHomeServicesHint();
            setHidden(true);
          }}
        >
          Not now
        </button>
      </div>
    </Card>
  );
}
