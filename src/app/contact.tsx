import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/authStore';
import {
  CONTACT_TOPICS,
  PUBLISHER,
  SUPPORT_EMAIL,
  WEBSITE_URL,
  supportMailto,
  type ContactTopic,
  type ContactTopicKey,
} from '@/features/legal/contact';
import { AppText } from '@/ui/AppText';
import { Card } from '@/ui/Card';
import { CopyField } from '@/ui/CopyField';
import { GradientSurface } from '@/ui/GradientSurface';
import { Icon, type IconName } from '@/ui/Icon';
import { useTheme } from '@/ui/theme';

const TOPIC_ICONS: Record<ContactTopicKey, IconName> = {
  problem: 'warning',
  idea: 'sparkle',
  payment: 'upiPay',
  privacy: 'shield',
  delete: 'delete',
};

/**
 * Contact & support (Account → Contact & support, and Account → Delete my account). Each topic
 * opens the mail app with the subject, a short prompt, the app version and the account id filled
 * in, so a reply never starts with "which account?". Same topics as the web page (/contact).
 */
export default function ContactScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const accountId = 'userId' in auth ? auth.userId : null;
  const platform = `Android app ${Constants.expoConfig?.version ?? ''}`.trim();

  const write = async (topic: ContactTopic) => {
    const href = supportMailto(topic, { platform, accountId });
    try {
      await Linking.openURL(href);
    } catch {
      Alert.alert('No email app found', `Write to ${SUPPORT_EMAIL} from any email app.`);
    }
  };

  const open = (topic: ContactTopic) => {
    if (topic.key !== 'delete') return void write(topic);
    Alert.alert(
      'Delete your account?',
      'We’ll delete your account and personal data within 30 days and confirm by email. Expenses you added to shared groups stay for the other members.\n\nYour email app opens with the request filled in: just send it.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Write the request', style: 'destructive', onPress: () => void write(topic) },
      ],
    );
  };

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
      <GradientSurface style={[styles.hero, { borderColor: theme.heroBorder }]}>
        <Icon name="chat" color={theme.onGradient} size={32} />
        <AppText variant="title" color={theme.onGradient} accessibilityRole="header">
          We’re here to help
        </AppText>
        <AppText color={theme.onGradient} style={styles.soft}>
          Pick a topic and your email app opens with the details filled in. A real person reads
          every message.
        </AppText>
        <Pressable
          accessibilityRole="link"
          onPress={() => void write(CONTACT_TOPICS[0]!)}
          style={({ pressed }) => [
            styles.emailPill,
            { borderColor: theme.heroBorder, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Icon name="send" color={theme.onGradient} size={16} />
          <AppText variant="label" color={theme.onGradient}>
            {SUPPORT_EMAIL}
          </AppText>
        </Pressable>
      </GradientSurface>

      <View style={styles.topics}>
        {CONTACT_TOPICS.map((topic) => {
          const danger = topic.key === 'delete';
          return (
            <Pressable
              key={topic.key}
              accessibilityRole="button"
              accessibilityLabel={`${topic.title}. ${topic.text}`}
              onPress={() => open(topic)}
              style={({ pressed }) => [
                styles.topic,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.tile,
                  { backgroundColor: danger ? theme.warningSoft : theme.primarySoft },
                ]}
              >
                <Icon
                  name={TOPIC_ICONS[topic.key]}
                  color={danger ? theme.negative : theme.onPrimarySoft}
                  size={20}
                />
              </View>
              <View style={styles.grow}>
                <AppText
                  variant="label"
                  color={danger ? theme.negative : undefined}
                  style={styles.bold}
                >
                  {topic.title}
                </AppText>
                <AppText variant="caption" color={theme.muted}>
                  {topic.text}
                </AppText>
              </View>
              <Icon name="chevronRight" color={theme.muted} size={18} />
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.card}>
        {accountId ? (
          <CopyField label="Your account id (not a password)" value={accountId} />
        ) : null}
        <CopyField label="Support email" value={SUPPORT_EMAIL} />
        <View style={styles.links}>
          <AppText
            variant="label"
            color={theme.primary}
            accessibilityRole="link"
            onPress={() => router.push('/privacy')}
          >
            Privacy policy
          </AppText>
          <AppText
            variant="label"
            color={theme.primary}
            accessibilityRole="link"
            onPress={() => router.push('/terms')}
          >
            Terms of use
          </AppText>
          <AppText
            variant="label"
            color={theme.primary}
            accessibilityRole="link"
            onPress={() => void WebBrowser.openBrowserAsync(WEBSITE_URL)}
          >
            Website
          </AppText>
        </View>
      </Card>

      <AppText variant="caption" color={theme.muted} style={styles.center}>
        Expense Splitter by {PUBLISHER} · {platform}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 16 },
  hero: { borderRadius: 24, borderWidth: 1, padding: 20, gap: 10 },
  soft: { opacity: 0.85 },
  emailPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 4,
  },
  topics: { gap: 10 },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 64,
  },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 0 },
  bold: { fontWeight: '600' },
  card: { gap: 12 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  center: { textAlign: 'center' },
});
