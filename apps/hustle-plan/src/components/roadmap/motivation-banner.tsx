import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getMotivationMessage } from '@/data/motivation-copy';
import { PaceStatus } from '@/lib/pace';

interface MotivationBannerProps {
  status: Exclude<PaceStatus, 'complete'>;
  daysSinceStart: number;
  hasVisionBoard?: boolean;
}

const EYEBROWS: Record<Exclude<PaceStatus, 'complete'>, string> = {
  not_started: 'GET STARTED',
  on_track: 'KEEP GOING',
  behind: "COACH'S NOTE",
};

export function MotivationBanner({ status, daysSinceStart, hasVisionBoard = false }: MotivationBannerProps) {
  const theme = useTheme();
  const message = getMotivationMessage(status, daysSinceStart, hasVisionBoard);
  const isBehind = status === 'behind';

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: isBehind ? theme.text : theme.backgroundElement },
      ]}>
      <ThemedText type="smallBold" style={styles.eyebrow} themeColor={isBehind ? 'background' : 'textSecondary'}>
        {EYEBROWS[status]}
      </ThemedText>
      <ThemedText type="default" style={{ color: isBehind ? theme.background : theme.text }}>
        {message}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
