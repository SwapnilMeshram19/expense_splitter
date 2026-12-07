import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/AppText';
import { Icon } from '@/ui/Icon';
import { useTheme } from '@/ui/theme';

/** "I agree to the Terms of use": starts unticked, and the link is separate from the tick. */
export function TermsCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel="I agree to the Terms of use"
        style={styles.tick}
      >
        <Icon
          name={checked ? 'checkCircle' : 'radioOff'}
          color={checked ? theme.primary : theme.muted}
          size={24}
        />
        <AppText>I agree to the</AppText>
      </Pressable>
      <Pressable
        onPress={() => router.push('/terms')}
        accessibilityRole="link"
        accessibilityLabel="Read the Terms of use"
        style={styles.link}
      >
        <AppText color={theme.primary} style={styles.linkText}>
          Terms of use
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 5 },
  linkText: { textDecorationLine: 'underline', fontWeight: '600' },
});
