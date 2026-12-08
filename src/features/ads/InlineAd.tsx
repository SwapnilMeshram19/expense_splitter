import { memo, useState } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BannerAd, BannerAdSize, TestIds } from 'react-native-google-mobile-ads';

import { getAppVariant } from '@/lib/appVariant';
import { AppText } from '@/ui/AppText';
import { useTheme } from '@/ui/theme';

import { chooseAdUnit } from './adPolicy';
import { useAdsState } from './adsRuntime';

/** Tallest ad allowed. The space is kept while it loads, so rows don't jump under a finger. */
const MAX_HEIGHT = 100;
/** The screens' side padding, both sides. */
const SIDE_PADDING = 40;

/**
 * Production banner unit (Android). Direct process.env access so Expo inlines it at build time.
 * Not secret: it ships in the APK anyway. iOS has no unit yet, so iOS shows no ads.
 */
const configuredUnit = (): string | undefined =>
  Platform.OS === 'android' ? process.env.EXPO_PUBLIC_ADMOB_HOME_BANNER_ID : undefined;

const adUnit = (): string | null =>
  chooseAdUnit(getAppVariant(), configuredUnit(), TestIds.ADAPTIVE_BANNER);

/** True once ads may load (SDK ready, consent given, a unit configured): lists add ad rows then. */
export function useInlineAds(): boolean {
  return useAdsState().ready && adUnit() !== null;
}

/**
 * An ad in between content (rules: adPolicy.ts). Memoised with no props: a re-rendering list must
 * never make it load a new ad. If there's no ad to show, the space closes.
 */
export const InlineAd = memo(function InlineAd() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const enabled = useInlineAds();
  const [failed, setFailed] = useState(false);
  const unitId = adUnit();
  if (!enabled || unitId === null || failed) return null;

  return (
    <View
      style={[styles.slot, { borderColor: theme.border }]}
      accessibilityLabel="Advertisement"
    >
      <AppText variant="caption" color={theme.muted}>
        Ad
      </AppText>
      <View style={styles.ad}>
        <BannerAd
          unitId={unitId}
          size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
          width={Math.floor(width) - SIDE_PADDING}
          maxHeight={MAX_HEIGHT}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Rules and air above and below: clearly not a row, and no row close enough for a mis-tap.
  slot: {
    marginVertical: 12,
    paddingVertical: 10,
    gap: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  ad: { minHeight: MAX_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
