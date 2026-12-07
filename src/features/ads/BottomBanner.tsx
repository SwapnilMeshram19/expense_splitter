import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getAppVariant } from '@/lib/appVariant';
import { useTheme } from '@/ui/theme';

import { bannerAllowedOn, chooseAdUnit } from './adPolicy';
import { useAdsState } from './adsRuntime';

/** After a failed load (offline, no fill), try again this much later rather than never. */
const RETRY_MS = 60_000;

/**
 * Production banner unit (Android). Direct process.env access so Expo inlines it at build time.
 * Not secret: it ships in the APK anyway. iOS has no unit yet, so iOS shows no ads.
 * (The secret keeps its first name, HOME_BANNER: it was the Home banner before the bottom bar.)
 */
const configuredUnit = (): string | undefined =>
  Platform.OS === 'android' ? process.env.EXPO_PUBLIC_ADMOB_HOME_BANNER_ID : undefined;

/**
 * The banner anchored to the bottom of every screen, mounted once in the root layout so it stays
 * put (and keeps its ad) while the person moves between screens. Rules in adPolicy.ts: not on
 * Pay / Settle / the welcome, and not while the keyboard is open.
 *
 * Where it mustn't show it is unmounted, never hidden with opacity or clipping: AdMob treats an
 * ad that is loaded but out of sight as invalid traffic. `onHeight` lets the layout hand the
 * bottom safe area to the banner while it shows (so screens don't pad twice).
 */
export function BottomBanner({ onHeight }: { onHeight: (height: number) => void }) {
  const pathname = usePathname();
  const { ready } = useAdsState();
  const keyboardOpen = useKeyboardState((s) => s.isVisible);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  // A failed load (offline, no fill) tries again a minute later, with a fresh banner.
  useEffect(() => {
    if (!failed) return;
    const timer = setTimeout(() => {
      setFailed(false);
      setAttempt((a) => a + 1);
    }, RETRY_MS);
    return () => clearTimeout(timer);
  }, [failed]);

  const unitId = chooseAdUnit(getAppVariant(), configuredUnit(), TestIds.ADAPTIVE_BANNER);
  if (!ready || unitId === null || failed || keyboardOpen || !bannerAllowedOn(pathname)) {
    return null;
  }
  return (
    <BannerBar key={attempt} unitId={unitId} onHeight={onHeight} onFail={() => setFailed(true)} />
  );
}

/** One mounted banner. Takes no space until an ad arrives: a slow network never shows an empty bar. */
function BannerBar({
  unitId,
  onHeight,
  onFail,
}: {
  unitId: string;
  onHeight: (height: number) => void;
  onFail: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [loaded, setLoaded] = useState(false);

  // Gone (another screen, keyboard, failure): the screens get their bottom safe area back.
  useEffect(() => () => onHeight(0), [onHeight]);

  return (
    <View
      onLayout={(e) => onHeight(loaded ? e.nativeEvent.layout.height : 0)}
      style={
        loaded
          ? [
              styles.bar,
              {
                backgroundColor: theme.surface,
                borderTopColor: theme.border,
                paddingBottom: insets.bottom,
              },
            ]
          : null
      }
      accessibilityLabel={loaded ? 'Advertisement' : undefined}
    >
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        width={Math.floor(width)}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={onFail}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    // A little air between the ad and the floating tab bar / screen buttons above it.
    paddingTop: 4,
  },
});
