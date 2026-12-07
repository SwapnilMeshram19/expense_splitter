import { MaterialSymbols_400Regular } from '@expo-google-fonts/material-symbols/400Regular';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';

import { startData } from '@/data/native';
import { appContext } from '@/db/appContext';
import { db } from '@/db/client';
import migrations from '@/db/migrations/migrations';
import { removeLegacySampleGroups } from '@/db/repositories/sampleGroup';
import { startAds } from '@/features/ads/adsRuntime';
import { BottomBanner } from '@/features/ads/BottomBanner';
import { startAuth } from '@/features/auth/authStore';
import { startNotifications } from '@/features/notifications/notifications';
import { deleteLocalReceipt } from '@/features/receipts/receiptFiles';
import { startRegionPreference } from '@/features/region/deviceLocales';
import { startReceiptQueue } from '@/features/receipts/receiptStorage';
import { loadHapticsPreference } from '@/ui/haptics';
import { applyNativeColorScheme, useTheme } from '@/ui/theme';
import { loadThemePreference, subscribeThemePreference, useThemePreference } from '@/ui/themePreference';

export default function RootLayout() {
  const theme = useTheme();
  const preference = useThemePreference();
  const { success, error } = useMigrations(db, migrations);
  const insets = useSafeAreaInsets();
  // While the bottom banner shows, it sits on the bottom safe area itself; screens above it then
  // see no bottom inset, so nothing pads twice (tab bar, sheets, scroll content).
  const [bannerHeight, setBannerHeight] = useState(0);
  const onBannerHeight = useCallback((h: number) => setBannerHeight(h), []);
  const screenInsets = useMemo(
    () => (bannerHeight > 0 ? { ...insets, bottom: 0 } : insets),
    [insets, bannerHeight],
  );
  // Start loading the Android icon font while migrations run, so icons don't pop in later.
  useFonts({ MaterialSymbols_400Regular });

  // Order matters: the saved theme first (it gates the first real render), then the data store
  // loads its cache (screens show it at once), then auth starts and fetches fresh data.
  useEffect(() => {
    if (!success) return;
    applyNativeColorScheme(loadThemePreference(appContext).mode);
    loadHapticsPreference(appContext);
    const unsubscribe = subscribeThemePreference((pref) => applyNativeColorScheme(pref.mode));
    // Home currency and rupee grouping, before the first screen formats any amount.
    const stopRegion = startRegionPreference();
    // Builds up to 1.0.0 seeded an example group (this phone only). Delete any left over before
    // the one-time hand-over of old local data; the legacy engine skips it anyway.
    try {
      for (const receiptId of removeLegacySampleGroups(appContext)) deleteLocalReceipt(receiptId);
    } catch {
      // Best effort: a leftover stays hidden and never syncs.
    }
    const stopData = startData();
    startAuth();
    // Receipt photos follow their expenses: upload/clean up after each refresh.
    const stopReceipts = startReceiptQueue();
    // Push registration, the weekly reminder, and opening a tapped notification.
    const stopNotifications = startNotifications();
    // Ad consent + SDK, deferred until the first screen has settled (see adsRuntime.ts).
    const stopAds = startAds();
    return () => {
      stopAds();
      stopNotifications();
      unsubscribe();
      stopRegion();
      stopReceipts();
      stopData();
    };
  }, [success]);

  // The window background shows during transitions and behind the keyboard: keep it on-theme.
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  const statusBar = <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />;

  if (error) {
    // Never auto-delete the DB here: it may hold unsynced expenses.
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {statusBar}
        <Text style={{ color: theme.negative, textAlign: 'center' }}>
          Could not update local data: {error.message}
        </Text>
      </View>
    );
  }

  if (!success || !preference.loaded) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        {statusBar}
        <ActivityIndicator color={theme.primary} />
      </View>
    );
  }

  return (
    <KeyboardProvider>
      {statusBar}
      <View style={[styles.fill, { backgroundColor: theme.background }]}>
        <SafeAreaInsetsContext.Provider value={screenInsets}>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerTitleStyle: { fontFamily: theme.fontFamily, fontWeight: '600', fontSize: 18 },
          contentStyle: { backgroundColor: theme.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
        <Stack.Screen name="pick-group" options={{ title: 'Add expense to', presentation: 'modal' }} />
        <Stack.Screen name="pending" options={{ title: 'Not saved yet' }} />
        <Stack.Screen name="intro" options={{ title: 'About the app' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="terms" options={{ title: 'Terms of use' }} />
        <Stack.Screen name="contact" options={{ title: 'Contact & support' }} />
        <Stack.Screen
          name="welcome"
          options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
        />
      </Stack>
        </SafeAreaInsetsContext.Provider>
      </View>
      <BottomBanner onHeight={onBannerHeight} />
    </KeyboardProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  fill: { flex: 1 },
});
