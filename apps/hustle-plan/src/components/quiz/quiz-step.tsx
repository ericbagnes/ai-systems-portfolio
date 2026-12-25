import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { OptionChip } from '@/components/quiz/option-chip';
import { QuizProgress } from '@/components/quiz/quiz-progress';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { isStepComplete, QUIZ_STEPS, QuizField } from '@/data/quiz-config';
import { getQuizValue, useQuizStore } from '@/state/quiz-store';
import { QuizAnswers } from '@/types/quiz';

interface QuizStepScreenProps {
  route: string;
}

const FIELD_STAGGER_MS = 90;
const FIELD_BASE_DELAY_MS = 120;

interface QuizFieldBlockProps {
  field: QuizField;
  index: number;
  answers: QuizAnswers;
  onSelect: (fieldPath: string, value: string, isMulti: boolean) => void;
}

function QuizFieldBlock({ field, index, answers, onSelect }: QuizFieldBlockProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      FIELD_BASE_DELAY_MS + index * FIELD_STAGGER_MS,
      withSpring(1, { damping: 16, stiffness: 140 }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  return (
    <Animated.View style={[styles.field, animatedStyle]}>
      <ThemedText type="smallBold">{field.label}</ThemedText>
      <View style={styles.optionsRow}>
        {field.options.map((option) => {
          const value = getQuizValue(answers, field.path);
          const selected =
            field.type === 'multi' ? Array.isArray(value) && value.includes(option.value) : value === option.value;
          return (
            <OptionChip
              key={option.value}
              label={option.label}
              selected={selected}
              onPress={() => onSelect(field.path, option.value, field.type === 'multi')}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

export function QuizStepScreen({ route }: QuizStepScreenProps) {
  const stepIndex = QUIZ_STEPS.findIndex((s) => s.route === route);
  const step = QUIZ_STEPS[stepIndex];
  const answers = useQuizStore((s) => s.answers);
  const setSingle = useQuizStore((s) => s.setSingle);
  const toggleMulti = useQuizStore((s) => s.toggleMulti);

  const complete = isStepComplete(step, answers);
  const nextRoute = QUIZ_STEPS[stepIndex + 1]?.route ?? 'review';

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          <QuizProgress currentIndex={stepIndex} />

          <ThemedText type="subtitle" style={styles.title}>
            {step.title}
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            {step.subtitle}
          </ThemedText>

          {step.fields.map((field, index) => (
            <QuizFieldBlock
              key={field.path}
              field={field}
              index={index}
              answers={answers}
              onSelect={(fieldPath, value, isMulti) =>
                isMulti ? toggleMulti(fieldPath, value) : setSingle(fieldPath, value)
              }
            />
          ))}
        </ScrollView>

        <View style={styles.footer}>
          {stepIndex > 0 && (
            <PrimaryButton
              label="Back"
              variant="secondary"
              onPress={() => router.back()}
              style={styles.footerButton}
            />
          )}
          <PrimaryButton
            label="Continue"
            disabled={!complete}
            onPress={() => router.push(`/(quiz)/${nextRoute}` as never)}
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
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  title: { marginTop: Spacing.two },
  field: { gap: Spacing.two },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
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
