import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { CategoryPill } from '@/components/category-pill';
import { HustleStats } from '@/components/hustle-stats';
import { RegionalPlatforms } from '@/components/regional-platforms';
import { ScoreMeter } from '@/components/result/score-meter';
import { ThemedText } from '@/components/themed-text';
import { Accent, AccentGradient, gradientImage, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ShortlistEntry } from '@/state/result-store';

interface HustleOptionCardProps {
  entry: ShortlistEntry;
  isBest: boolean;
  rationale: string;
  index: number;
  countryCode: string | null;
  onPress: () => void;
}

const STAGGER_MS = 70;
const WASH_DELAY_MS = 260;

export function HustleOptionCard({ entry, isBest, rationale, index, countryCode, onPress }: HustleOptionCardProps) {
  const theme = useTheme();
  const entryProgress = useSharedValue(0);
  const washOpacity = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    entryProgress.value = withDelay(index * STAGGER_MS, withSpring(1, { damping: 16, stiffness: 140 }));
    if (isBest) {
      washOpacity.value = withDelay(index * STAGGER_MS + WASH_DELAY_MS, withTiming(1, { duration: 320 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entryStyle = useAnimatedStyle(() => ({
    opacity: entryProgress.value,
    transform: [{ translateY: (1 - entryProgress.value) * 16 }],
  }));
  const washStyle = useAnimatedStyle(() => ({ opacity: washOpacity.value }));
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.value }] }));

  return (
    <Animated.View style={entryStyle}>
      <Animated.View style={pressStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={() => (pressScale.value = withSpring(0.98, { damping: 16, stiffness: 400 }))}
          onPressOut={() => (pressScale.value = withSpring(1, { damping: 12, stiffness: 300 }))}
          style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
          {isBest && (
            <Animated.View style={[StyleSheet.absoluteFill, styles.wash, washStyle, { pointerEvents: 'none' }]} />
          )}
          <View style={styles.cardHeader}>
            <ThemedText
              type="small"
              themeColor={isBest ? undefined : 'textSecondary'}
              style={[styles.badge, isBest && { color: Accent }]}>
              {isBest ? 'BEST MATCH' : 'ALSO WORTH CONSIDERING'}
            </ThemedText>
            <View style={styles.scoreBlock}>
              <ScoreMeter score={entry.score} accent={isBest} delay={index * STAGGER_MS + 150} />
              <ThemedText type="data" themeColor="textSecondary">
                {entry.score}%
              </ThemedText>
            </View>
          </View>
          <ThemedText type="subtitle" style={styles.cardName}>
            {entry.name}
          </ThemedText>
          <CategoryPill category={entry.category} />
          <ThemedText type="default" themeColor="textSecondary">
            {entry.tagline}
          </ThemedText>
          <View style={[styles.statsWrap, { borderTopColor: theme.backgroundSelected }]}>
            <HustleStats startupCost={entry.startup_cost_range} incomeRange={entry.income_range} />
          </View>
          {isBest && (
            <View style={[styles.rationale, { borderTopColor: theme.backgroundSelected }]}>
              <ThemedText type="smallBold">Why this fits you</ThemedText>
              <ThemedText type="default">{rationale}</ThemedText>
            </View>
          )}
          {isBest && (
            <View style={styles.platformsWrap}>
              <RegionalPlatforms countryCode={countryCode} hustleId={entry.hustle_id} />
            </View>
          )}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
    overflow: 'hidden',
  },
  wash: {
    borderWidth: 1,
    borderColor: Accent,
    borderRadius: Spacing.three,
    ...gradientImage(`linear-gradient(135deg, ${AccentGradient.start}29, ${AccentGradient.end}14)`),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scoreBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  cardName: { marginTop: Spacing.half },
  statsWrap: {
    marginTop: Spacing.one,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  rationale: {
    marginTop: Spacing.two,
    gap: Spacing.one,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  platformsWrap: {
    marginTop: Spacing.two,
  },
});
