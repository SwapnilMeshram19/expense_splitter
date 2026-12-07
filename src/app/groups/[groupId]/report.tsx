import Constants from 'expo-constants';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dataStore } from '@/data';
import { useData } from '@/data/hooks';
import { useAuth } from '@/features/auth/authStore';
import { SUPPORT_EMAIL } from '@/features/legal/contact';
import {
  REPORT_INTRO,
  REPORT_REASONS,
  reportMailto,
  reportText,
  type ReportReason,
} from '@/features/legal/report';
import { copyText } from '@/features/share/copyText';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { CopyField } from '@/ui/CopyField';
import { ListRow, listCardStyle } from '@/ui/ListRow';
import { useTheme } from '@/ui/theme';

/** Report a group, its content or a person in it (Group settings → Report). Web: same path. */
export default function ReportScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const name = useData(() => dataStore().group(groupId)?.group.name ?? null, [groupId]);

  const report = async (reason: ReportReason) => {
    const group = { id: groupId, name: name ?? 'Unknown' };
    const ctx = {
      platform: `Android app ${Constants.expoConfig?.version ?? ''}`.trim(),
      accountId: 'userId' in auth ? auth.userId : null,
    };
    try {
      await Linking.openURL(reportMailto(reason, group, ctx));
    } catch {
      Alert.alert('No email app found', `Copy the report and send it to ${SUPPORT_EMAIL}.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Copy report',
          onPress: () => void copyText(reportText(reason, group, ctx), 'Report copied'),
        },
      ]);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
      <Stack.Screen options={{ title: 'Report' }} />
      <View style={styles.intro}>
        {name ? <AppText variant="heading">What’s wrong in “{name}”?</AppText> : null}
        <AppText color={theme.muted}>{REPORT_INTRO}</AppText>
      </View>

      {REPORT_REASONS.map((reason) => (
        <Card key={reason.key} style={listCardStyle}>
          <ListRow icon="flag" title={reason.title} onPress={() => void report(reason)} last />
          <AppText variant="caption" color={theme.muted} style={styles.hint}>
            {reason.text}
          </AppText>
        </Card>
      ))}

      <CopyField label="Support email" value={SUPPORT_EMAIL} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 12 },
  intro: { gap: 6, marginBottom: 4 },
  hint: { paddingLeft: 44, paddingBottom: 10 },
});
