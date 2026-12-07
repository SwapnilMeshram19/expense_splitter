import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { dataStore } from '@/data';
import { appContext } from '@/db/appContext';
import { methodTitle } from '@/domain/payMethods';
import {
  saveWithGoogle,
  sendEmailCode,
  signOut,
  useAuth,
  verifyEmailCode,
} from '@/features/auth/authStore';
import {
  cleanOtp,
  isValidEmail,
  normalizeEmail,
  OTP_LENGTH,
  RESEND_COOLDOWN_S,
} from '@/features/auth/messages';
import { currencyLabel, formatMoney } from '@/domain/currency';
import { showAdPrivacyOptions, useAdsState } from '@/features/ads/adsRuntime';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { useMyProfile } from '@/features/auth/useMyProfile';
import { SUPPORT_EMAIL } from '@/features/legal/contact';
import { NotificationsCard } from '@/features/notifications/NotificationsCard';
import { chooseHomeCurrency } from '@/features/region/deviceLocales';
import { useRegionPreference } from '@/features/region/regionPreference';
import { getAppVariant } from '@/lib/appVariant';
import { getMyPayDetails } from '@/features/payments/myPayDetails';
import { ScreenGlow } from '@/ui/ScreenGlow';
import { useTabBarSpace } from '@/ui/tabBarSpace';
import { setHapticsEnabled, useHapticsEnabled } from '@/ui/haptics';
import { AppText } from '@/ui/AppText';
import { Avatar } from '@/ui/Avatar';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { CurrencyPicker } from '@/ui/CurrencyPicker';
import { Icon } from '@/ui/Icon';
import { ListRow, listCardStyle } from '@/ui/ListRow';
import { ACCENT_IDS, ACCENTS, type AccentId } from '@/ui/palette';
import { Segmented } from '@/ui/Segmented';
import { TabHeader } from '@/ui/TabHeader';
import { useTheme } from '@/ui/theme';
import { setAccent, setThemeMode, useThemePreference, type ThemeMode } from '@/ui/themePreference';

import { isGoogleSignInAvailable } from '../../../modules/google-credential';


const THEME_OPTIONS: readonly { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function AccountTab() {
  const auth = useAuth();
  const theme = useTheme();
  const tabBarSpace = useTabBarSpace();

  return (
    <View style={styles.container}>
      <ScreenGlow />
      <TabHeader title="Account" hideAvatar />
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        keyboardShouldPersistTaps="handled"
      >
        {auth.status === 'loading' ? (
          <Card style={styles.center}>
            <ActivityIndicator color={theme.primary} />
          </Card>
        ) : auth.status === 'signedIn' ? (
          <ProfileCard />
        ) : (
          <SaveAccountCard notice={auth.notice} offline={auth.status === 'offline'} />
        )}
        <PaymentDetailsCard />
        <NotificationsCard signedIn={auth.status === 'signedIn'} />
        <RegionCard />
        <AppearanceCard />
        <LinksCard signedIn={auth.status === 'signedIn'} />
        <AppText variant="caption" color={theme.muted} style={styles.version}>
          Expense Splitter · version {Constants.expoConfig?.version ?? '—'}
          {getAppVariant() === 'development' ? ' · dev build' : ''} · ssoftapp.in
        </AppText>
      </KeyboardAwareScrollView>
    </View>
  );
}

function ProfileCard() {
  const theme = useTheme();
  const me = useMyProfile();

  return (
    <Card style={styles.card}>
      <View style={styles.profileRow}>
        <Avatar seed={me.id} name={me.name ?? '?'} photoUrl={me.photoUrl} size={60} />
        <View style={styles.grow}>
          <AppText variant="heading" numberOfLines={1}>
            {me.name ?? 'Your account'}
          </AppText>
          {me.email ? (
            <AppText variant="label" color={theme.muted} numberOfLines={1}>
              {me.email}
            </AppText>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

/** Your payment details: one place for every group. */
function PaymentDetailsCard() {
  const [summary, setSummary] = useState<string | null>(null);
  useFocusEffect(
    useCallback(() => {
      const mine = getMyPayDetails(appContext);
      const parts = [...(mine?.vpa ? ['UPI'] : []), ...(mine?.methods ?? []).map(methodTitle)];
      setSummary(parts.length > 0 ? parts.join(' · ') : null);
    }, []),
  );
  return (
    <Card style={listCardStyle}>
      <ListRow
        icon="wallet"
        title="Payment details"
        detail={summary ?? 'Add'}
        onPress={() => router.push('/payment-details')}
        last
      />
    </Card>
  );
}

function RegionCard() {
  const theme = useTheme();
  const region = useRegionPreference();

  return (
    <Card style={styles.card}>
      <AppText variant="heading" accessibilityRole="header">
        Currency
      </AppText>
      <View style={styles.field}>
        <AppText variant="label" color={theme.muted}>
          Home currency
        </AppText>
        <CurrencyPicker
          label="Home currency"
          value={region.homeCurrency}
          onChange={(code) => chooseHomeCurrency(code)}
          pinned={[region.detectedCurrency]}
        />
        <AppText variant="caption" color={theme.muted}>
          {region.homeIsAutomatic
            ? `From your phone (${currencyLabel(region.detectedCurrency)}). Used for new groups.`
            : 'Used for new groups and ≈ conversions.'}
        </AppText>
        {!region.homeIsAutomatic ? (
          <Pressable
            onPress={() => chooseHomeCurrency(null)}
            accessibilityRole="button"
            hitSlop={8}
            style={styles.inlineLink}
          >
            <AppText variant="label" color={theme.onPrimarySoft} style={styles.bold}>
              Use my phone’s currency ({region.detectedCurrency})
            </AppText>
          </Pressable>
        ) : null}
        <AppText variant="caption" color={theme.muted}>
          Rupees shown as {formatMoney(10_000_000, 'INR')}
          {region.indianGrouping ? ' (lakh/crore)' : ''}
        </AppText>
      </View>
    </Card>
  );
}

function AppearanceCard() {
  const theme = useTheme();
  const preference = useThemePreference();
  const hapticsOn = useHapticsEnabled();

  return (
    <Card style={styles.card}>
      <AppText variant="heading" accessibilityRole="header">
        Appearance
      </AppText>
      <View style={styles.field}>
        <AppText variant="label" color={theme.muted}>
          Theme
        </AppText>
        <Segmented
          options={THEME_OPTIONS}
          value={preference.mode}
          onChange={(mode) => setThemeMode(appContext, mode)}
          accessibilityLabel="Theme"
        />
      </View>
      <View style={styles.field}>
        <AppText variant="label" color={theme.muted}>
          Accent colour
        </AppText>
        <View accessibilityRole="radiogroup" accessibilityLabel="Accent colour" style={styles.swatches}>
          {ACCENT_IDS.map((id) => (
            <AccentSwatch key={id} id={id} selected={preference.accent === id} />
          ))}
        </View>
      </View>
      <View style={styles.switchRow}>
        <View style={styles.grow}>
          <AppText variant="body" style={styles.medium}>
            Vibration feedback
          </AppText>
          <AppText variant="caption" color={theme.muted}>
            A light tap when you save, pay or pick an option
          </AppText>
        </View>
        <Switch
          value={hapticsOn}
          onValueChange={(value) => setHapticsEnabled(appContext, value)}
          trackColor={{ true: theme.primary, false: theme.surfaceAlt }}
          thumbColor={theme.surface}
          accessibilityLabel="Vibration feedback"
        />
      </View>
    </Card>
  );
}

function AccentSwatch({ id, selected }: { id: AccentId; selected: boolean }) {
  const theme = useTheme();
  // Show each accent in the current scheme's shade, so the swatch matches what you'll get.
  const color = ACCENTS[id][theme.scheme].primary;
  return (
    <Pressable
      onPress={() => setAccent(appContext, id)}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={ACCENTS[id].label}
      // Selection ring: an outer border in the accent with a gap in the card colour.
      style={[styles.swatchRing, { borderColor: selected ? color : 'transparent' }]}
    >
      <View style={[styles.swatch, { backgroundColor: color, borderColor: theme.surface }]}>
        {selected ? <Icon name="check" color={ACCENTS[id][theme.scheme].onPrimary} size={20} /> : null}
      </View>
    </Pressable>
  );
}

function LinksCard({ signedIn }: { signedIn: boolean }) {
  const [busy, setBusy] = useState(false);
  // Only where the law requires it (EEA/UK): reopen the ad consent form.
  const { privacyOptionsRequired } = useAdsState();

  const confirmSignOut = () => {
    const waiting = dataStore().getStatus().queued;
    if (waiting > 0) {
      Alert.alert(
        'Changes not sent yet',
        `${waiting === 1 ? '1 change hasn’t' : `${waiting} changes haven’t`} reached the server. Connect to the internet first, or they’re lost.`,
      );
      return;
    }
    Alert.alert(
      'Sign out?',
      'Your groups stay in your account. Sign in again to see them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            const result = await signOut();
            setBusy(false);
            if (!result.ok) Alert.alert('Couldn’t sign out', result.error);
          },
        },
      ],
    );
  };

  return (
    <Card style={listCardStyle}>
      <ListRow icon="info" title="About the app" onPress={() => router.push('/intro')} />
      <ListRow icon="sparkle" title="Quick guide" onPress={() => router.push('/welcome')} />
      <ListRow icon="shield" title="Privacy policy" onPress={() => router.push('/privacy')} />
      <ListRow icon="note" title="Terms of use" onPress={() => router.push('/terms')} />
      {privacyOptionsRequired ? (
        <ListRow
          icon="lock"
          title="Ad privacy choices"
          onPress={() =>
            void showAdPrivacyOptions().catch(() =>
              Alert.alert('Couldn’t open ad choices', 'Check your connection and try again.'),
            )
          }
        />
      ) : null}
      <ListRow icon="help" title="Contact & support" detail={SUPPORT_EMAIL} onPress={() => router.push('/contact')} />
      {signedIn ? <ListRow icon="logout" title="Sign out" danger busy={busy} onPress={confirmSignOut} /> : null}
      {/* Google Play: deleting the account must be easy to find in the app. */}
      <ListRow icon="delete" title="Delete my account" danger onPress={() => router.push('/contact')} last />
    </Card>
  );
}

function SaveAccountCard({ notice, offline }: { notice: string | null; offline: boolean }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const google = async () => {
    setBusy(true);
    setError(null);
    const result = await saveWithGoogle();
    setBusy(false);
    // error === null means the user dismissed the chooser: not worth a message.
    if (!result.ok && result.error) setError(result.error);
  };

  const send = async (target: string) => {
    setBusy(true);
    setError(null);
    const result = await sendEmailCode(target);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSentTo(target);
    setCode('');
    setCooldown(RESEND_COOLDOWN_S);
  };

  const submitEmail = () => {
    const normalized = normalizeEmail(email);
    if (!isValidEmail(normalized)) {
      setError('Enter a valid email address.');
      return;
    }
    void send(normalized);
  };

  const verify = async (value: string) => {
    if (!sentTo || value.length !== OTP_LENGTH || busy) return;
    setBusy(true);
    setError(null);
    const result = await verifyEmailCode(sentTo, value);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      setCode('');
    }
    // On success the auth listener switches this card to the profile view.
  };

  const onCodeChange = (raw: string) => {
    const next = cleanOtp(raw);
    setCode(next);
    if (next.length === OTP_LENGTH) void verify(next);
  };

  const input = [
    styles.input,
    { color: theme.text, backgroundColor: theme.surface, borderColor: theme.border, fontFamily: theme.fontFamily },
  ];

  return (
    <Card style={styles.card}>
      {notice ? (
        <View style={[styles.notice, { backgroundColor: theme.warningSoft }]}>
          <AppText variant="label" color={theme.warning}>
            {notice}
          </AppText>
        </View>
      ) : null}

      {sentTo === null ? (
        <>
          <AppText variant="heading" accessibilityRole="header">
            Save your account
          </AppText>
          <AppText variant="label" color={theme.muted}>
            {offline
              ? 'You’re offline. Connect to the internet to start saving.'
              : 'Keep your groups if you change or reset your phone. Already have an account? Sign in to it: your groups here move across.'}
          </AppText>

          {isGoogleSignInAvailable ? (
            <>
              <GoogleButton onPress={() => void google()} busy={busy} />
              <AppText variant="caption" color={theme.muted} style={styles.divider}>
                or use email
              </AppText>
            </>
          ) : null}

          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.muted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={submitEmail}
            maxLength={254}
            editable={!busy}
            accessibilityLabel="Email"
            style={input}
          />
          <Button label="Send code" size="lg" onPress={submitEmail} busy={busy} />
        </>
      ) : (
        <>
          <AppText variant="heading" accessibilityRole="header">
            Enter the code
          </AppText>
          <AppText variant="label" color={theme.muted}>
            Sent to {sentTo}. Check spam if it’s not there.
          </AppText>
          <TextInput
            value={code}
            onChangeText={onCodeChange}
            placeholder={'•'.repeat(OTP_LENGTH)}
            placeholderTextColor={theme.muted}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={OTP_LENGTH + 4} // room for pasted spaces/dashes; cleanOtp trims
            autoFocus
            editable={!busy}
            accessibilityLabel="Sign-in code"
            style={[input, styles.codeInput]}
          />
          <Button
            label="Verify"
            size="lg"
            onPress={() => void verify(code)}
            busy={busy}
            disabled={code.length !== OTP_LENGTH}
          />
          <View style={styles.otpLinks}>
            <Pressable onPress={() => void send(sentTo)} disabled={cooldown > 0 || busy} hitSlop={8}>
              <AppText variant="label" color={cooldown > 0 || busy ? theme.muted : theme.onPrimarySoft}>
                {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => {
                setSentTo(null);
                setCode('');
                setError(null);
              }}
              disabled={busy}
              hitSlop={8}
            >
              <AppText variant="label" color={theme.onPrimarySoft}>
                Use a different email
              </AppText>
            </Pressable>
          </View>
        </>
      )}

      {error ? (
        <AppText variant="label" color={theme.negative} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 14 },
  center: { alignItems: 'center', paddingVertical: 32 },
  card: { gap: 14 },
  grow: { flex: 1, minWidth: 0 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  field: { gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  medium: { fontWeight: '500' },
  inlineLink: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  bold: { fontWeight: '600' },
  swatches: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  swatchRing: { width: 48, height: 48, borderRadius: 24, borderWidth: 2 },
  swatch: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  version: { textAlign: 'center', marginTop: 4 },
  notice: { borderRadius: 12, padding: 12 },
  divider: { textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  codeInput: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
  otpLinks: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
});
