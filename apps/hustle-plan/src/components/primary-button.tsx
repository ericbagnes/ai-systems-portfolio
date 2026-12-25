import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Accent, AccentText, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({ label, onPress, disabled, variant = 'primary', style }: PrimaryButtonProps) {
  const theme = useTheme();
  const isPrimary = variant === 'primary';
  const pressScale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => (pressScale.value = withSpring(0.97, { damping: 16, stiffness: 400 }))}
        onPressOut={() => (pressScale.value = withSpring(1, { damping: 12, stiffness: 300 }))}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled }}
        style={[
          styles.button,
          {
            backgroundColor: isPrimary ? Accent : theme.backgroundElement,
            opacity: disabled ? 0.4 : 1,
          },
        ]}>
        <ThemedText type="smallBold" style={{ color: isPrimary ? AccentText : theme.text }}>
          {label}
        </ThemedText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
