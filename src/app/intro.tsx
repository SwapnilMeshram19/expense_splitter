import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import {
  INTRO_HIGHLIGHTS,
  INTRO_LEAD,
  INTRO_SECTIONS,
  INTRO_STEPS,
  INTRO_TITLE,
  type IntroKey,
  type IntroSection,
} from '@/features/onboarding/introSections';
import { AppText } from '@/ui/AppText';
import { AVATAR_SWATCHES } from '@/ui/avatarColors';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { GradientSurface } from '@/ui/GradientSurface';
import { Icon, type IconName } from '@/ui/Icon';
import { useTheme, type Theme } from '@/ui/theme';

/** Icon and colour (index into the avatar swatches, as category tiles do) per section. */
const LOOK: Record<IntroKey, { icon: IconName; swatch: number }> = {
  groups: { icon: 'groups', swatch: 1 },
  expenses: { icon: 'receipt', swatch: 0 },
  splits: { icon: 'check', swatch: 2 },
  balances: { icon: 'settle', swatch: 6 },
  settle: { icon: 'upiPay', swatch: 2 },
  home: { icon: 'household', swatch: 0 },
  currency: { icon: 'currency', swatch: 1 },
  extras: { icon: 'insights', swatch: 6 },
  account: { icon: 'login', swatch: 4 },
  online: { icon: 'cloudDone', swatch: 2 },
  web: { icon: 'openExternal', swatch: 1 },
};

/**
 * About the app: everything it does on one page (Home, Account → About the app, end of the quick
 * guide; the web has the same page at /intro). A hero, three steps to start, chips that jump to a
 * section, then one card per feature. Plain views, no animation: smooth on low-end phones.
 */
export default function IntroScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const hasGroups = useData(() => dataStore().groups().length > 0);
  const scroll = useRef<ScrollView>(null);
  const offsets = useRef(new Map<IntroKey, number>());

  const jump = (key: IntroKey) => {
    const y = offsets.current.get(key);
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
  };

  return (
    <ScrollView
      ref={scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
    >
      <GradientSurface style={[styles.hero, { borderColor: theme.heroBorder }]}>
        <View style={[styles.heroIcon, { borderColor: theme.heroBorder }]}>
          <Icon name="sparkle" color={theme.onGradient} size={26} />
        </View>
        <AppText variant="title" color={theme.onGradient} accessibilityRole="header">
          {INTRO_TITLE}
        </AppText>
        <AppText color={theme.onGradient} style={styles.soft}>
          {INTRO_LEAD}
        </AppText>
        <View style={styles.pills}>
          {INTRO_HIGHLIGHTS.map((h) => (
            <View key={h} style={[styles.pill, { borderColor: theme.heroBorder }]}>
              <Icon name="check" color={theme.onGradient} size={14} />
              <AppText variant="caption" color={theme.onGradient} style={styles.bold}>
                {h}
              </AppText>
            </View>
          ))}
        </View>
      </GradientSurface>

      <View style={styles.steps}>
        {INTRO_STEPS.map((step, i) => (
          <View
            key={step.title}
            style={[styles.step, { backgroundColor: theme.surface, borderColor: theme.border }]}
            accessible
            accessibilityLabel={`Step ${i + 1}: ${step.title}. ${step.text}`}
          >
            <View style={[styles.stepNo, { backgroundColor: theme.primary }]}>
              <AppText variant="caption" color={theme.onPrimary} style={styles.bold}>
                {i + 1}
              </AppText>
            </View>
            <AppText variant="label" style={styles.bold}>
              {step.title}
            </AppText>
            <AppText variant="caption" color={theme.muted}>
              {step.text}
            </AppText>
          </View>
        ))}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipStrip}
      >
        {INTRO_SECTIONS.map((s) => (
          <Pressable
            key={s.key}
            onPress={() => jump(s.key)}
            accessibilityRole="button"
            accessibilityLabel={`Jump to ${s.title}`}
            style={({ pressed }) => [
              styles.chip,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Icon name={LOOK[s.key].icon} color={theme.primary} size={14} />
            <AppText variant="caption" style={styles.bold}>
              {s.short}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>

      {INTRO_SECTIONS.map((section) => (
        <View
          key={section.key}
          onLayout={(e) => offsets.current.set(section.key, e.nativeEvent.layout.y)}
        >
          <SectionCard section={section} theme={theme} />
        </View>
      ))}

      <Card style={styles.help}>
        <AppText variant="heading">Questions or ideas?</AppText>
        <AppText color={theme.muted}>
          We read every message. Your privacy matters too: see what we keep and why.
        </AppText>
        <View style={styles.row}>
          <Button
            label="Contact us"
            icon="chat"
            size="sm"
            variant="soft"
            onPress={() => router.push('/contact')}
          />
          <Button
            label="Privacy"
            icon="shield"
            size="sm"
            variant="secondary"
            onPress={() => router.push('/privacy')}
          />
        </View>
      </Card>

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
  const look = LOOK[section.key];
  const { bg, fg } = AVATAR_SWATCHES[theme.scheme][look.swatch]!;
  return (
    <Card style={styles.card}>
      <View style={styles.titleRow}>
        <View style={[styles.tile, { backgroundColor: bg }]}>
          <Icon name={look.icon} color={fg} size={22} />
        </View>
        <AppText variant="heading" accessibilityRole="header" style={styles.grow}>
          {section.title}
        </AppText>
      </View>
      <AppText color={theme.muted}>{section.body}</AppText>
      <View style={styles.points}>
        {section.points.map((p) => (
          <View key={p.text} style={styles.point}>
            <View style={[styles.tick, { backgroundColor: theme.primarySoft }]}>
              <Icon name="check" color={theme.onPrimarySoft} size={12} />
            </View>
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
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 14 },
  hero: { borderRadius: 28, borderWidth: 1, padding: 22, gap: 10 },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  soft: { opacity: 0.88 },
  bold: { fontWeight: '600' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  steps: { flexDirection: 'row', gap: 8 },
  step: {
    flex: 1,
    minWidth: 0,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 4,
  },
  stepNo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  chipStrip: { marginHorizontal: -20 },
  chips: { paddingHorizontal: 20, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  card: { gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 0 },
  points: { gap: 10 },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tick: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  help: { gap: 10 },
  row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  actions: { gap: 10, paddingTop: 4 },
});
