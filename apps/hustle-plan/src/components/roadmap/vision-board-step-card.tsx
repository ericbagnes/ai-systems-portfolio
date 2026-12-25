import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing, Success, SuccessSoft } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

interface VisionBoardStepCardProps {
  photoUris: string[];
}

export function VisionBoardStepCard({ photoUris }: VisionBoardStepCardProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const isSet = photoUris.length > 0;
  const successSoft = scheme === 'dark' ? SuccessSoft.dark : SuccessSoft.light;

  return (
    <Pressable
      onPress={() => router.push('/vision-board' as never)}
      accessibilityRole="button"
      accessibilityLabel={isSet ? 'Edit your vision board' : 'Set your vision board'}
      style={[
        styles.card,
        {
          backgroundColor: isSet ? successSoft : theme.backgroundElement,
          borderColor: isSet ? Success : Accent,
          borderStyle: isSet ? 'solid' : 'dashed',
        },
      ]}>
      {isSet ? (
        <View style={styles.thumbRow}>
          {photoUris.slice(0, 4).map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.thumb} />
          ))}
        </View>
      ) : (
        <View style={[styles.iconWrap, { borderColor: Accent }]}>
          <ThemedText type="title" style={{ color: Accent }}>
            +
          </ThemedText>
        </View>
      )}
      <View style={styles.textWrap}>
        <ThemedText type="smallBold" style={isSet ? { color: Success } : undefined}>
          {isSet ? 'Vision board set' : 'Set your Vision Board'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {isSet
            ? 'Tap to update the photos you\'re building toward.'
            : 'Remember who and what you hustle for — add up to 4 photos.'}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Spacing.two,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRow: {
    flexDirection: 'row',
  },
  thumb: {
    width: 32,
    height: 32,
    borderRadius: Spacing.one,
    borderWidth: 2,
    borderColor: '#ffffff',
    marginLeft: -Spacing.two,
  },
  textWrap: {
    flex: 1,
    gap: Spacing.half,
  },
});
