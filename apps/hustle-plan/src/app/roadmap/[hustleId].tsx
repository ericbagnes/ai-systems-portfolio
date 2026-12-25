import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryPill } from '@/components/category-pill';
import { HustleStats } from '@/components/hustle-stats';
import { PrimaryButton } from '@/components/primary-button';
import { RegionalPlatforms } from '@/components/regional-platforms';
import { AchievementModal } from '@/components/roadmap/achievement-modal';
import { LiveGigsList } from '@/components/roadmap/live-gigs-list';
import { MotivationBanner } from '@/components/roadmap/motivation-banner';
import { RoadmapLockGate } from '@/components/roadmap/roadmap-lock-gate';
import { StepCard } from '@/components/roadmap/step-card';
import { VisionBoardStepCard } from '@/components/roadmap/vision-board-step-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, MaxContentWidth, Spacing, Success } from '@/constants/theme';
import { getPhaseIcon } from '@/data/hustle-labels';
import { useTheme } from '@/hooks/use-theme';
import { getPaceStatus } from '@/lib/pace';
import { supabase } from '@/lib/supabase';
import { useAdsStore } from '@/state/ads-store';
import { usePurchasesStore } from '@/state/purchases-store';
import { stepKey, useProgressStore } from '@/state/progress-store';
import { useStreakStore } from '@/state/streak-store';
import { useVisionBoardStore } from '@/state/vision-board-store';
import { Hustle, RoadmapPhase } from '@/types/hustle';

export default function RoadmapScreen() {
  const { hustleId } = useLocalSearchParams<{ hustleId: string }>();
  const theme = useTheme();
  const [hustle, setHustle] = useState<Hustle | null>(null);
  const [phases, setPhases] = useState<RoadmapPhase[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [showAchievement, setShowAchievement] = useState(false);

  // Subscribe to the unlocked state itself (not the isUnlocked function, whose reference never
  // changes) so the roadmap appears the moment an unlock lands.
  const adUnlocked = useAdsStore((s) => (hustleId ? s.unlockedHustleIds.includes(hustleId) : false));
  const unlock = useAdsStore((s) => s.unlock);
  const hasUnlockedAll = usePurchasesStore((s) => s.hasUnlockedAll);
  const unlockAll = usePurchasesStore((s) => s.unlockAll);
  const unlocked = hasUnlockedAll || adUnlocked;
  const handleAdUnlocked = useCallback(() => {
    if (hustleId) unlock(hustleId);
  }, [hustleId, unlock]);

  const completedByHustle = useProgressStore((s) => s.completedByHustle);
  const startedAtByHustle = useProgressStore((s) => s.startedAtByHustle);
  const lastCountry = useProgressStore((s) => s.lastCountry);
  const visionPhotoUris = useVisionBoardStore((s) => s.photoUris);
  const toggleStep = useProgressStore((s) => s.toggleStep);
  const ensureStarted = useProgressStore((s) => s.ensureStarted);
  const markCompleted = useProgressStore((s) => s.markCompleted);
  const completedKeys = (hustleId && completedByHustle[hustleId]) || [];
  const startedAt = hustleId ? startedAtByHustle[hustleId] : undefined;

  const currentStreak = useStreakStore((s) => s.currentStreak);
  const recordActivity = useStreakStore((s) => s.recordActivity);

  useEffect(() => {
    if (!hustleId) return;
    Promise.all([
      supabase
        .from('hustles')
        .select('id, slug, name, tagline, category, description, startup_cost_range, income_range')
        .eq('id', hustleId)
        .single(),
      supabase
        .from('hustle_roadmap_phases')
        .select('phase_order, phase_title, phase_timeframe, steps')
        .eq('hustle_id', hustleId)
        .order('phase_order', { ascending: true }),
    ]).then(([hustleRes, phasesRes]) => {
      if (hustleRes.error || !hustleRes.data || phasesRes.error) {
        setLoadError(true);
        return;
      }
      setHustle(hustleRes.data);
      setPhases(phasesRes.data as RoadmapPhase[]);
    });
  }, [hustleId]);

  useEffect(() => {
    if (hustleId) ensureStarted(hustleId);
  }, [hustleId, ensureStarted]);

  const totalSteps = useMemo(() => phases?.reduce((sum, p) => sum + p.steps.length, 0) ?? 0, [phases]);
  const completedCount = completedKeys.length;
  const progressFraction = totalSteps > 0 ? Math.min(1, completedCount / totalSteps) : 0;

  const previousCompletedCount = useRef(completedCount);
  useEffect(() => {
    const justCompleted =
      totalSteps > 0 && completedCount === totalSteps && previousCompletedCount.current < totalSteps;
    if (justCompleted && hustleId) {
      markCompleted(hustleId);
      setShowAchievement(true);
    }
    previousCompletedCount.current = completedCount;
  }, [completedCount, totalSteps, hustleId, markCompleted]);

  const pace = useMemo(
    () => (phases ? getPaceStatus(phases, completedKeys, startedAt) : null),
    [phases, completedKeys, startedAt],
  );

  const fillPercent = useSharedValue(progressFraction * 100);
  useEffect(() => {
    fillPercent.value = withSpring(progressFraction * 100, { damping: 18, stiffness: 120 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressFraction]);
  const progressAnimatedStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  if (loadError) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.centered}>
          <ThemedText type="default">We couldn't find that roadmap.</ThemedText>
          <PrimaryButton label="Start over" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (!hustle || !phases) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.centered}>
          <ActivityIndicator size="large" color={Accent} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          <View style={styles.headerRow}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.eyebrow}>
              Roadmap
            </ThemedText>
            <Pressable onPress={() => router.push('/vision-board' as never)} accessibilityRole="button">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Vision board
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText type="title" style={styles.name}>
            {hustle.name}
          </ThemedText>
          <CategoryPill category={hustle.category} />
          <View style={[styles.statsBlock, { backgroundColor: theme.backgroundElement }]}>
            <HustleStats startupCost={hustle.startup_cost_range} incomeRange={hustle.income_range} />
          </View>

          {!unlocked && (
            <RoadmapLockGate onAdUnlocked={handleAdUnlocked} onPurchaseUnlocked={unlockAll} />
          )}

          {unlocked && (
            <>
              {pace?.status === 'complete' && (
                <View style={[styles.completedBadge, { backgroundColor: theme.backgroundElement }]}>
                  <ThemedText type="smallBold" style={{ color: Success }}>
                    ✓ COMPLETED
                  </ThemedText>
                </View>
              )}
              {pace && pace.status !== 'complete' && (
                <MotivationBanner
                  status={pace.status}
                  daysSinceStart={pace.daysSinceStart}
                  hasVisionBoard={visionPhotoUris.length > 0}
                />
              )}

              <RegionalPlatforms countryCode={lastCountry} hustleId={hustle.id} />
              <LiveGigsList slug={hustle.slug} />

              <View style={styles.progressBlock}>
                <View style={styles.progressHeaderRow}>
                  <ThemedText type="data" themeColor="textSecondary">
                    {completedCount} of {totalSteps} steps complete
                  </ThemedText>
                  {currentStreak > 0 && (
                    <ThemedText type="data" style={{ color: Accent }}>
                      🔥 {currentStreak}-day streak
                    </ThemedText>
                  )}
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.backgroundElement }]}>
                  <Animated.View style={[styles.progressFill, progressAnimatedStyle, { backgroundColor: Success }]} />
                </View>
              </View>

              {phases.map((phase) => (
                <View key={phase.phase_order} style={styles.phase}>
                  <View style={styles.phaseHeader}>
                    <ThemedText type="smallBold">
                      {getPhaseIcon(phase.phase_title)} {phase.phase_order}. {phase.phase_title}
                    </ThemedText>
                    <ThemedText type="data" themeColor="textSecondary">
                      {phase.phase_timeframe}
                    </ThemedText>
                  </View>

                  {phase.steps.map((step) => {
                    const key = stepKey(phase.phase_order, step.title);
                    const done = completedKeys.includes(key);
                    return (
                      <StepCard
                        key={step.title}
                        title={step.title}
                        description={step.description}
                        done={done}
                        onToggle={() => {
                          if (!done) recordActivity();
                          toggleStep(hustleId!, key);
                        }}
                      />
                    );
                  })}
                </View>
              ))}

              <VisionBoardStepCard photoUris={visionPhotoUris} />
            </>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Retake quiz" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>

      <AchievementModal
        visible={showAchievement}
        hustleName={hustle.name}
        visionPhotoUris={visionPhotoUris}
        onDismiss={() => setShowAchievement(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: { textTransform: 'uppercase' },
  name: { marginTop: Spacing.one },
  statsBlock: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  completedBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  progressBlock: { gap: Spacing.one },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  phase: { gap: Spacing.two },
  phaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  footer: {
    padding: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
});
