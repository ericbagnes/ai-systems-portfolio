import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { QUIZ_STEPS } from '@/data/quiz-config';

interface QuizProgressProps {
  currentIndex: number; // 0-based index into QUIZ_STEPS
}

export function QuizProgress({ currentIndex }: QuizProgressProps) {
  const theme = useTheme();
  const total = QUIZ_STEPS.length;
  const fraction = (currentIndex + 1) / total;
  const fillPercent = useSharedValue(fraction * 100);

  useEffect(() => {
    fillPercent.value = withSpring(fraction * 100, { damping: 18, stiffness: 120 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fraction]);

  const animatedStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  return (
    <View style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        Step {currentIndex + 1} of {total}
      </ThemedText>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <Animated.View style={[styles.fill, animatedStyle, { backgroundColor: Accent }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  track: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
