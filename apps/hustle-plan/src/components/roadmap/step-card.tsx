import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Spacing, Success, SuccessSoft } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

interface StepCardProps {
  title: string;
  description: string;
  done: boolean;
  onToggle: () => void;
}

export function StepCard({ title, description, done, onToggle }: StepCardProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const checkScale = useSharedValue(done ? 1 : 0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    checkScale.value = done
      ? withSequence(withSpring(1.25, { damping: 8, stiffness: 400 }), withSpring(1, { damping: 12, stiffness: 300 }))
      : withSpring(0, { damping: 14, stiffness: 300 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const checkAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.value }] }));
  const pressAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: pressScale.value }] }));
  const successSoft = scheme === 'dark' ? SuccessSoft.dark : SuccessSoft.light;

  return (
    <Animated.View style={pressAnimatedStyle}>
      <Pressable
        onPress={onToggle}
        onPressIn={() => (pressScale.value = withSpring(0.98, { damping: 16, stiffness: 400 }))}
        onPressOut={() => (pressScale.value = withSpring(1, { damping: 12, stiffness: 300 }))}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        style={[styles.card, { backgroundColor: done ? successSoft : theme.backgroundElement }]}>
        <View
          style={[
            styles.checkbox,
            { borderColor: done ? Success : theme.textSecondary, backgroundColor: done ? Success : 'transparent' },
          ]}>
          <Animated.View style={[styles.checkmarkWrap, checkAnimatedStyle]}>
            <ThemedText style={styles.checkmark}>✓</ThemedText>
          </Animated.View>
        </View>
        <View style={styles.stepText}>
          <ThemedText type="smallBold" style={done && styles.strikethrough}>
            {title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={done && styles.strikethrough}>
            {description}
          </ThemedText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    overflow: 'hidden',
  },
  checkmarkWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: { color: '#ffffff', fontSize: 13, fontWeight: '700' as const },
  stepText: { flex: 1, gap: Spacing.half },
  strikethrough: { textDecorationLine: 'line-through', opacity: 0.6 },
});
