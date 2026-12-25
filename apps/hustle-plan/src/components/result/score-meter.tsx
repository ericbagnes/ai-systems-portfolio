import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ScoreMeterProps {
  score: number; // 0-100
  accent: boolean; // true only for the Best Match card — see DESIGN.md's One Accent Rule
  delay?: number;
}

export function ScoreMeter({ score, accent, delay = 0 }: ScoreMeterProps) {
  const theme = useTheme();
  const fillPercent = useSharedValue(0);

  useEffect(() => {
    fillPercent.value = withDelay(delay, withSpring(score, { damping: 16, stiffness: 100 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [score, delay]);

  const animatedStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  return (
    <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
      <Animated.View
        style={[styles.fill, animatedStyle, { backgroundColor: accent ? Accent : theme.textSecondary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 56,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
