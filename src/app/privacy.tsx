import * as WebBrowser from 'expo-web-browser';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PRIVACY_URL } from '@/features/legal/contact';
import {
  PRIVACY_EFFECTIVE,
  PRIVACY_SECTIONS,
  PRIVACY_SUMMARY,
  type PrivacyBlock,
} from '@/features/legal/privacy';
import { RichText } from '@/features/legal/RichText';
import { AppText } from '@/ui/AppText';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/Icon';
import { useTheme, type Theme } from '@/ui/theme';

/**
 * The privacy policy inside the app (Account → Privacy policy): readable offline, same text as
 * the web page Google Play links to (src/features/legal/privacy.ts).
 */
export default function PrivacyScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
      <View style={styles.head}>
        <AppText variant="title" accessibilityRole="header">
          Privacy policy
        </AppText>
        <AppText variant="caption" color={theme.muted}>
          Effective {PRIVACY_EFFECTIVE}
        </AppText>
      </View>

      <Card style={[styles.summary, { backgroundColor: theme.primarySoft }]}>
        <View style={styles.summaryHead}>
          <Icon name="shield" color={theme.onPrimarySoft} size={20} />
          <AppText variant="heading" color={theme.onPrimarySoft}>
            In short
          </AppText>
        </View>
        {PRIVACY_SUMMARY.map((line) => (
          <View key={line} style={styles.bullet}>
            <Icon name="check" color={theme.onPrimarySoft} size={16} />
            <AppText variant="label" color={theme.onPrimarySoft} style={styles.grow}>
              {line}
            </AppText>
          </View>
        ))}
      </Card>

      {PRIVACY_SECTIONS.map((section) => (
        <View key={section.id} style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">
            {section.heading}
          </AppText>
          {section.blocks.map((block, i) => (
            <Block key={i} block={block} theme={theme} />
          ))}
        </View>
      ))}

      <Button
        label="Open on the web"
        icon="openExternal"
        variant="secondary"
        onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}
      />
    </ScrollView>
  );
}

function Block({ block, theme }: { block: PrivacyBlock; theme: Theme }) {
  if ('p' in block) return <RichText text={block.p} color={theme.muted} />;
  return (
    <View style={styles.list}>
      {block.ul.map((item) => (
        <View key={item} style={styles.bullet}>
          <AppText color={theme.muted}>•</AppText>
          <RichText text={item} color={theme.muted} style={styles.grow} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 18 },
  head: { gap: 4 },
  summary: { gap: 8 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  section: { gap: 8 },
  list: { gap: 8 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
});
