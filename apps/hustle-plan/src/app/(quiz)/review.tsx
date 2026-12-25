import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { QUIZ_STEPS } from '@/data/quiz-config';
import { useTheme } from '@/hooks/use-theme';
import { getQuizValue, useQuizStore } from '@/state/quiz-store';

export default function ReviewScreen() {
  const answers = useQuizStore((s) => s.answers);
  const theme = useTheme();

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          <ThemedText type="subtitle">Review your answers</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            Everything look right? Tap any section to change it before we match you.
          </ThemedText>

          {QUIZ_STEPS.map((step) => (
            <Pressable
              key={step.route}
              onPress={() => router.push(`/(quiz)/${step.route}` as never)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${step.title}`}
              style={[styles.stepBlock, { backgroundColor: theme.backgroundElement }]}>
              <View style={styles.stepHeader}>
                <ThemedText type="smallBold">{step.title}</ThemedText>
                <ThemedText type="small" style={{ color: Accent }}>
                  Edit
                </ThemedText>
              </View>
              {step.fields.map((field) => {
                const value = getQuizValue(answers, field.path);
                const labels = field.options
                  .filter((o) => (Array.isArray(value) ? value.includes(o.value) : value === o.value))
                  .map((o) => o.label);
                return (
                  <ThemedText key={field.path} type="small" themeColor="textSecondary">
                    {field.label}: {labels.length ? labels.join(', ') : '—'}
                  </ThemedText>
                );
              })}
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label="Back"
            variant="secondary"
            onPress={() => router.back()}
            style={styles.footerButton}
          />
          <PrimaryButton
            label="Find my hustle"
            onPress={() => router.push('/(quiz)/loading' as never)}
            style={styles.footerButton}
          />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  stepBlock: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  footerButton: { flex: 1 },
});
