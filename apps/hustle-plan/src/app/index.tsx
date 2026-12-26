import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AccentGradient, gradientImage, MaxContentWidth, Spacing } from '@/constants/theme';
import { QUIZ_STEPS } from '@/data/quiz-config';
import { useQuizStore } from '@/state/quiz-store';

export default function WelcomeScreen() {
  const reset = useQuizStore((s) => s.reset);

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.hero}>
          <View style={styles.glow} />
          <Image source={require('@/assets/images/hustle-mark.png')} style={styles.logo} contentFit="contain" />
          <ThemedText type="title" style={styles.title}>
            The Hustle Plan
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary" style={styles.subtitle}>
            You're determined. You're willing to put in the work. You just need to know where to
            push. Answer a few honest questions about your passion, strengths, resources, and
            leverage — get matched to the one hustle worth your time, and a real plan to make it happen.
          </ThemedText>
        </ThemedView>

        <PrimaryButton
          label="Find your hustle"
          onPress={() => {
            reset();
            router.push(`/(quiz)/${QUIZ_STEPS[0].route}` as never);
          }}
        />
        <PrimaryButton
          label="My vision board"
          variant="secondary"
          onPress={() => router.push('/vision-board' as never)}
        />
        {Platform.OS === 'web' && (
          <ThemedText type="small" themeColor="textSecondary" style={styles.comingSoon}>
            iOS and Android apps coming soon
          </ThemedText>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.six,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  hero: { gap: Spacing.three, alignItems: 'center' },
  comingSoon: { textAlign: 'center' },
  logo: { width: 64, height: 60 },
  glow: {
    position: 'absolute',
    top: -140,
    left: '50%',
    marginLeft: -180,
    width: 360,
    height: 360,
    ...gradientImage(`radial-gradient(circle, ${AccentGradient.start}3D 0%, ${AccentGradient.end}00 70%)`),
  },
  title: { textAlign: 'center' },
  subtitle: { textAlign: 'center' },
});
