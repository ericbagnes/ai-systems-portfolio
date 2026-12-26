import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useRewardedAd } from 'react-native-google-mobile-ads';
import { useIAP } from 'expo-iap';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { REWARDED_AD_UNIT_ID } from '@/lib/ads';
import { UNLOCK_ALL_SKU } from '@/lib/iap';

interface RoadmapLockGateProps {
  /** One hustle's roadmap unlocked via a single rewarded-ad watch. */
  onAdUnlocked: () => void;
  /** Every hustle's roadmap unlocked permanently via the one-time purchase. */
  onPurchaseUnlocked: () => void;
}

/**
 * Gates the full phase-by-phase roadmap behind either a rewarded-ad watch (per-hustle,
 * free) or a one-time purchase (all hustles, permanent) — per the product decision to
 * offer both rather than a hard paywall. The result screen (matched hustle + why) stays
 * free either way.
 */
export function RoadmapLockGate({ onAdUnlocked, onPurchaseUnlocked }: RoadmapLockGateProps) {
  const theme = useTheme();
  const { isLoaded, isEarnedReward, isClosed, error, load, show } = useRewardedAd(REWARDED_AD_UNIT_ID);

  const {
    connected,
    products,
    fetchProducts,
    requestPurchase,
    restorePurchases,
    availablePurchases,
    finishTransaction,
  } = useIAP({
    onPurchaseSuccess: (purchase) => {
      if (purchase.productId !== UNLOCK_ALL_SKU) return;
      onPurchaseUnlocked();
      finishTransaction({ purchase, isConsumable: false });
    },
  });
  const unlockProduct = products.find((p) => p.id === UNLOCK_ALL_SKU);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isEarnedReward) onAdUnlocked();
  }, [isEarnedReward, onAdUnlocked]);

  useEffect(() => {
    if (isClosed && !isEarnedReward) load();
  }, [isClosed, isEarnedReward, load]);

  useEffect(() => {
    if (connected) fetchProducts({ skus: [UNLOCK_ALL_SKU], type: 'in-app' });
  }, [connected, fetchProducts]);

  useEffect(() => {
    if (availablePurchases.some((p) => p.productId === UNLOCK_ALL_SKU)) onPurchaseUnlocked();
  }, [availablePurchases, onPurchaseUnlocked]);

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={styles.lockIcon}>🔒</ThemedText>
      <ThemedText type="smallBold" style={styles.title}>
        Unlock your roadmap
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
        Watch a short video to unlock this hustle&apos;s plan, or unlock every hustle for good.
      </ThemedText>

      {error && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.body}>
          The ad couldn&apos;t load. Trying again…
        </ThemedText>
      )}

      {isLoaded ? (
        <PrimaryButton label="Watch video to unlock" onPress={() => show()} />
      ) : (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={Accent} />
          <ThemedText type="small" themeColor="textSecondary">
            Loading video…
          </ThemedText>
        </View>
      )}

      {unlockProduct ? (
        <PrimaryButton
          label={`Unlock everything — ${unlockProduct.displayPrice}`}
          onPress={() =>
            requestPurchase({
              request: { apple: { sku: UNLOCK_ALL_SKU }, google: { skus: [UNLOCK_ALL_SKU] } },
              type: 'in-app',
            })
          }
        />
      ) : null}

      <Pressable onPress={() => restorePurchases()} accessibilityRole="button">
        <ThemedText type="small" themeColor="textSecondary" style={styles.restoreLink}>
          Restore purchase
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.four,
    borderRadius: Spacing.three,
    alignItems: 'center',
    gap: Spacing.two,
  },
  lockIcon: { fontSize: 32 },
  title: { textAlign: 'center' },
  body: { textAlign: 'center' },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  restoreLink: {
    textDecorationLine: 'underline',
    paddingTop: Spacing.one,
  },
});
