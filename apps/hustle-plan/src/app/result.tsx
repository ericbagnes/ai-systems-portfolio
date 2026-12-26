import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { HustleOptionCard } from '@/components/result/hustle-option-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AccentGradient, gradientImage, MaxContentWidth, Spacing } from '@/constants/theme';
import { useProgressStore } from '@/state/progress-store';
import { useResultStore } from '@/state/result-store';

export default function ResultScreen() {
  const result = useResultStore((s) => s.result);
  const lastCountry = useProgressStore((s) => s.lastCountry);

  if (!result) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.centered}>
          <ThemedText type="default">Take the quiz first to see your matches.</ThemedText>
          <PrimaryButton label="Start the quiz" onPress={() => router.replace('/')} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          <View style={styles.glow} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.eyebrow}>
            Your top hustles
          </ThemedText>
          <ThemedText type="title" style={styles.title}>
            This is your shot
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            Pick whichever one you're actually going to pursue — the roadmap is ready either way.
            The only wrong move from here is not starting.
          </ThemedText>

          {result.shortlist.map((entry, index) => (
            <HustleOptionCard
              key={entry.hustle_id}
              entry={entry}
              isBest={entry.hustle_id === result.chosenHustleId}
              rationale={result.rationale}
              index={index}
              countryCode={lastCountry}
              onPress={() => router.push(`/roadmap/${entry.hustle_id}` as never)}
            />
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton label="Retake quiz" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three, paddingHorizontal: Spacing.four },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
    position: 'relative',
  },
  glow: {
    position: 'absolute',
    top: -60,
    left: Spacing.four,
    width: 280,
    height: 200,
    ...gradientImage(`radial-gradient(circle, ${AccentGradient.start}33 0%, ${AccentGradient.end}00 70%)`),
  },
  eyebrow: { textTransform: 'uppercase' },
  title: { marginTop: Spacing.one },
  footer: {
    padding: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
});
