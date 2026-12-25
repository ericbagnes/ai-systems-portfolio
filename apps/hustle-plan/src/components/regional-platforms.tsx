import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

interface RegionalPlatformsProps {
  countryCode: string | null;
  hustleId: string;
}

/**
 * Shows real, currently-operating platform names for (country, hustle) when the curated
 * regional_platforms table has coverage — see migration 0005. Silently renders nothing when
 * there's no coverage; never guesses or shows a generic fallback (see AGENTS.md).
 */
export function RegionalPlatforms({ countryCode, hustleId }: RegionalPlatformsProps) {
  const theme = useTheme();
  const [platforms, setPlatforms] = useState<string[] | null>(null);

  useEffect(() => {
    if (!countryCode) return;
    supabase
      .from('regional_platforms')
      .select('platforms')
      .eq('country_code', countryCode)
      .eq('hustle_id', hustleId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPlatforms(data.platforms);
      });
  }, [countryCode, hustleId]);

  if (!platforms || platforms.length === 0) return null;

  return (
    <View style={[styles.block, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold" style={styles.label}>
        📍 Available where you are
      </ThemedText>
      <View style={styles.chipsRow}>
        {platforms.map((platform) => (
          <View key={platform} style={[styles.chip, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="small">{platform}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  label: { textTransform: 'none' },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
});
