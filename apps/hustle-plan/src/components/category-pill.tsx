import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { CategoryColors, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { CATEGORY_LABELS } from '@/data/hustle-labels';

interface CategoryPillProps {
  category: string;
}

export function CategoryPill({ category }: CategoryPillProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const color = CategoryColors[category];
  const isDark = scheme === 'dark';
  const soft = color ? (isDark ? color.soft.dark : color.soft.light) : theme.backgroundSelected;
  const text = color ? (isDark ? color.accent.dark : color.accent.light) : theme.textSecondary;

  return (
    <View style={[styles.pill, { backgroundColor: soft }]}>
      <ThemedText type="smallBold" style={{ color: text }}>
        {CATEGORY_LABELS[category] ?? category}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
});
