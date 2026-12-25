import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, Spacing } from '@/constants/theme';
import { getRandomQuote } from '@/data/quotes';
import { supabase } from '@/lib/supabase';
import { useProgressStore } from '@/state/progress-store';
import { useQuizStore } from '@/state/quiz-store';
import { useResultStore } from '@/state/result-store';

export default function LoadingScreen() {
  const answers = useQuizStore((s) => s.answers);
  const setResult = useResultStore((s) => s.setResult);
  const setLastCountry = useProgressStore((s) => s.setLastCountry);
  const [error, setError] = useState<string | null>(null);
  const [quote] = useState(() => getRandomQuote('kickoff'));

  async function runMatch() {
    setError(null);
    const { data, error: fnError } = await supabase.functions.invoke('recommend-hustle', {
      body: { answers },
    });

    if (fnError || !data?.chosen_hustle_id) {
      setError('Something went wrong matching you to a hustle. Check your connection and try again.');
      return;
    }

    setResult({
      chosenHustleId: data.chosen_hustle_id,
      rationale: data.rationale,
      confidence: data.confidence,
      shortlist: data.shortlist ?? [],
    });
    if (answers.country && answers.country !== 'OTHER') {
      setLastCountry(answers.country);
    }
    router.replace('/result');
  }

  useEffect(() => {
    runMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) {
    return (
      <ThemedView style={styles.flex}>
        <SafeAreaView style={styles.container}>
          <ThemedText type="default" style={styles.errorText}>
            {error}
          </ThemedText>
          <PrimaryButton label="Try again" onPress={runMatch} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color={Accent} />
        <ThemedText type="default" themeColor="textSecondary">
          Weighing everything you just told us…
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.quote}>
          "{quote.text}" — {quote.author}
        </ThemedText>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  errorText: { textAlign: 'center' },
  quote: { textAlign: 'center', marginTop: Spacing.four, fontStyle: 'italic' },
});
