import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { currentUserId, dataStore } from '@/data';
import { useData } from '@/data/hooks';
import { todayIsoDate } from '@/lib/dates';
import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';
import { useTheme } from '@/ui/theme';

import { householdSummary, loadHouseholdList } from './view';

/**
 * The Household services row on the group screen, right under the balance card: today's services
 * ("Milk: 1 L as usual · Maid: Came today") and last month's bill if it still needs posting, or,
 * before the first service, an invitation to add one. Same text as the web (householdSummary).
 */
export function HouseholdStrip({ groupId }: { groupId: string }) {
  const theme = useTheme();
  const today = todayIsoDate();
  const summary = useData(
    () => householdSummary(loadHouseholdList(dataStore().group(groupId), currentUserId(), today)),
    [groupId, today],
  );
  if (!summary) return null;

  const open = () =>
    router.push(
      summary.empty
        ? { pathname: '/groups/[groupId]/household/edit', params: { groupId } }
        : { pathname: '/groups/[groupId]/household', params: { groupId } },
    );

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={
        summary.empty
          ? `Household services. ${summary.text} Add a service`
          : `Household services today. ${summary.text}.${summary.warning ? ` ${summary.warning}.` : ''} Open`
      }
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.surfaceAlt, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <View style={[styles.tile, { backgroundColor: theme.primarySoft }]}>
        <Icon name="household" color={theme.onPrimarySoft} size={20} />
      </View>
      <View style={styles.grow}>
        <AppText variant="label" style={styles.title}>
          Household services
        </AppText>
        <AppText variant="caption" color={theme.muted} numberOfLines={2}>
          {summary.text}
        </AppText>
        {summary.warning ? (
          <AppText variant="caption" color={theme.warning} numberOfLines={1}>
            {summary.warning}
          </AppText>
        ) : null}
      </View>
      {summary.empty ? (
        <AppText variant="label" color={theme.primary}>
          Add
        </AppText>
      ) : (
        <Icon name="chevronRight" color={theme.muted} size={18} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingHorizontal: 14,
    minHeight: 56,
    paddingVertical: 10,
  },
  tile: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 0 },
  title: { fontWeight: '600' },
});
