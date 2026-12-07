import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { currentUserId, dataStore } from '@/data';
import { useData } from '@/data/hooks';
import { appContext } from '@/db/appContext';
import { getSetting, setSetting } from '@/db/repositories/profile';
import { todayIsoDate } from '@/lib/dates';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { useTheme } from '@/ui/theme';

import { homeServicesOverview } from './view';

/** Set when "Not now" is tapped on the invitation (it never comes back on this phone). */
export const HOME_SERVICES_HINT_KEY = 'home_services_hint_hidden';

/**
 * Household services on the Home tab: today's line for each group that has services (bills needing
 * posting first). With none yet, a one-time invitation to add one, which can be dismissed.
 * Same text as the group screen's row and the web Home page.
 */
export function HomeServicesCard() {
  const theme = useTheme();
  const today = todayIsoDate();
  const overview = useData(
    () => homeServicesOverview(dataStore().groups(), currentUserId(), today),
    [today],
  );
  const [hintHidden, setHintHidden] = useState(
    () => getSetting(appContext, HOME_SERVICES_HINT_KEY) === '1',
  );

  if (overview.groups.length > 0) {
    return (
      <Card style={styles.card}>
        <View style={styles.titleRow}>
          <View style={[styles.tile, { backgroundColor: theme.primarySoft }]}>
            <Icon name="household" color={theme.onPrimarySoft} size={20} />
          </View>
          <AppText variant="heading" accessibilityRole="header" style={styles.grow}>
            Household services today
          </AppText>
        </View>
        {overview.groups.map((g) => (
          <Pressable
            key={g.groupId}
            accessibilityRole="button"
            accessibilityLabel={`${g.groupName}. ${g.text}.${g.warning ? ` ${g.warning}.` : ''} Open`}
            onPress={() =>
              router.push({
                pathname: '/groups/[groupId]/household',
                params: { groupId: g.groupId },
              })
            }
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: theme.surfaceAlt, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <View style={styles.grow}>
              <AppText variant="label" style={styles.bold} numberOfLines={1}>
                {g.groupName}
              </AppText>
              <AppText variant="caption" color={theme.muted} numberOfLines={2}>
                {g.text}
              </AppText>
              {g.warning ? (
                <AppText variant="caption" color={theme.warning} numberOfLines={1}>
                  {g.warning}
                </AppText>
              ) : null}
            </View>
            <Icon name="chevronRight" color={theme.muted} size={18} />
          </Pressable>
        ))}
      </Card>
    );
  }

  if (overview.addTo.length === 0 || hintHidden) return null;

  const add = () => {
    const only = overview.addTo.length === 1 ? overview.addTo[0]! : null;
    if (only)
      router.push({ pathname: '/groups/[groupId]/household/edit', params: { groupId: only.id } });
    else router.push({ pathname: '/pick-group', params: { for: 'home' } });
  };
  const hide = () => {
    setSetting(appContext, HOME_SERVICES_HINT_KEY, '1');
    setHintHidden(true);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.titleRow}>
        <View style={[styles.tile, { backgroundColor: theme.primarySoft }]}>
          <Icon name="household" color={theme.onPrimarySoft} size={20} />
        </View>
        <View style={styles.grow}>
          <AppText variant="label" style={styles.bold}>
            Household services
          </AppText>
          <AppText variant="caption" color={theme.muted}>
            Track milk, maid or newspaper, and post the monthly bill to a group.
          </AppText>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={hide} hitSlop={8} accessibilityRole="button">
          <AppText variant="label" color={theme.muted}>
            Not now
          </AppText>
        </Pressable>
        <Pressable
          onPress={add}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Add a home service"
        >
          <AppText variant="label" color={theme.primary}>
            Add a service
          </AppText>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 52,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
});
