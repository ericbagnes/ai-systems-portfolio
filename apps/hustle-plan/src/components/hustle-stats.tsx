import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

interface HustleStatsProps {
  startupCost: string;
  incomeRange: string;
}

export function HustleStats({ startupCost, incomeRange }: HustleStatsProps) {
  return (
    <View style={styles.block}>
      <View style={styles.stat}>
        <ThemedText type="small" themeColor="textSecondary">
          Startup cost
        </ThemedText>
        <ThemedText type="data">{startupCost}</ThemedText>
      </View>
      <View style={styles.stat}>
        <ThemedText type="small" themeColor="textSecondary">
          Income potential
        </ThemedText>
        <ThemedText type="data">{incomeRange}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
  },
  stat: {
    gap: Spacing.half,
  },
});
