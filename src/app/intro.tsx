import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import {
  INTRO_LEAD,
  INTRO_SECTIONS,
  INTRO_TITLE,
  type IntroKey,
  type IntroSection,
} from '@/features/onboarding/introSections';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon, type IconName } from '@/ui/Icon';
import { useTheme, type Theme } from '@/ui/theme';

const ICONS: Record<IntroKey, IconName> = {
  groups: 'groups',
  expenses: 'receipt',
  splits: 'check',
  balances: 'settle',
  settle: 'upiPay',
  home: 'home',
  currency: 'currency',
  extras: 'insights',
  account: 'login',
  online: 'cloudDone',
  web: 'openExternal',
};

/**
 * Everything the app does, on one scrolling page (Home and Account → About the app; the web has
 * the same page at /intro). The short swipe guide (/welcome) stays the first-run welcome; this is
 * the full tour, for whenever someone wants it.
 */
export default function IntroScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const hasGroups = useData(() => dataStore().groups().length > 0);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
      <View style={styles.head}>
        <AppText variant="title" accessibilityRole="header">
          {INTRO_TITLE}
        </AppText>
        <AppText color={theme.muted}>{INTRO_LEAD}</AppText>
      </View>
      {INTRO_SECTIONS.map((section) => (
        <SectionCard key={section.key} section={section} theme={theme} />
      ))}
      {hasGroups ? null : (
        <View style={styles.actions}>
          <Button
            label="Create a group"
            icon="add"
            size="lg"
            onPress={() => router.replace('/groups/new')}
          />
          <Button
            label="Join with a code"
            icon="link"
            variant="secondary"
            onPress={() => router.replace('/join')}
          />
        </View>
      )}
    </ScrollView>
  );
}

function SectionCard({ section, theme }: { section: IntroSection; theme: Theme }) {
  return (
    <Card style={styles.card}>
      <View style={styles.titleRow}>
        <View style={[styles.tile, { backgroundColor: theme.primarySoft }]}>
          <Icon name={ICONS[section.key]} color={theme.onPrimarySoft} size={20} />
        </View>
        <AppText variant="heading" accessibilityRole="header" style={styles.grow}>
          {section.title}
        </AppText>
      </View>
      <AppText color={theme.muted}>{section.body}</AppText>
      <View style={styles.points}>
        {section.points.map((p) => (
          <View key={p.text} style={styles.point}>
            <Icon name="check" color={theme.positive} size={16} />
            <AppText variant="label" style={styles.grow}>
              {p.text}
            </AppText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  head: { gap: 6, paddingBottom: 4 },
  card: { gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 0 },
  points: { gap: 8 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  actions: { gap: 10, paddingTop: 8 },
});
