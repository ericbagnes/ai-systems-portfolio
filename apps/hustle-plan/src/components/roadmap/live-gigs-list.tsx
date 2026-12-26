import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, Success } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

interface Gig {
  title: string;
  company: string;
  url: string;
  source: 'RemoteOK' | 'Remotive';
  postedAt: string | null;
}

interface LiveGigsListProps {
  slug: string;
}

/**
 * Real, currently-open postings from free public job-board APIs (RemoteOK, Remotive) — see
 * supabase/functions/live-gigs. Only renders for the handful of hustle slugs that are genuinely
 * "labor someone hires you for" remotely; silently renders nothing otherwise, same pattern as
 * RegionalPlatforms — never guesses or shows a generic fallback.
 */
export function LiveGigsList({ slug }: LiveGigsListProps) {
  const theme = useTheme();
  const [gigs, setGigs] = useState<Gig[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase.functions
      .invoke('live-gigs', { body: { slug } })
      .then(({ data }) => {
        if (!cancelled && data?.gigs) setGigs(data.gigs);
      })
      .catch(() => {
        if (!cancelled) setGigs([]);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!gigs || gigs.length === 0) return null;

  return (
    <View style={[styles.block, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.headerRow}>
        <View style={[styles.liveDot, { backgroundColor: Success }]} />
        <ThemedText type="smallBold">Live gigs right now</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Real open postings pulled just now — tap to apply.
      </ThemedText>
      {gigs.map((gig) => (
        <Pressable
          key={gig.url}
          onPress={() => openBrowserAsync(gig.url)}
          accessibilityRole="link"
          style={[styles.gigCard, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {gig.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {gig.company} · {gig.source}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gigCard: {
    borderRadius: Spacing.two,
    padding: Spacing.two,
    gap: 2,
  },
});
