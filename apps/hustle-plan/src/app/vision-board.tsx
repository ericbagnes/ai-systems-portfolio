import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { MAX_VISION_BOARD_PHOTOS, useVisionBoardStore } from '@/state/vision-board-store';

const STAGGER_MS = 80;

export default function VisionBoardScreen() {
  const theme = useTheme();
  const photoUris = useVisionBoardStore((s) => s.photoUris);
  const addPhoto = useVisionBoardStore((s) => s.addPhoto);
  const removePhoto = useVisionBoardStore((s) => s.removePhoto);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      addPhoto(result.assets[0].uri);
    }
  };

  const slots = Array.from({ length: MAX_VISION_BOARD_PHOTOS }, (_, i) => photoUris[i] ?? null);

  return (
    <ThemedView style={styles.flex}>
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={styles.content}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.eyebrow}>
            Vision board
          </ThemedText>
          <ThemedText type="title" style={styles.title}>
            What you're building toward
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            Add up to four photos of the life you're grinding for. Look at it when the work gets
            hard — that's exactly when you need the reminder most.
          </ThemedText>

          <View style={styles.grid}>
            {slots.map((uri, index) => (
              <VisionSlot
                key={uri ?? `empty-${index}`}
                uri={uri}
                index={index}
                onPick={pickPhoto}
                onRemove={() => uri && removePhoto(uri)}
                accentColor={Accent}
                elementColor={theme.backgroundElement}
              />
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <PrimaryButton label="Back" variant="secondary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

interface VisionSlotProps {
  uri: string | null;
  index: number;
  onPick: () => void;
  onRemove: () => void;
  accentColor: string;
  elementColor: string;
}

function VisionSlot({ uri, index, onPick, onRemove, accentColor, elementColor }: VisionSlotProps) {
  const entryProgress = useSharedValue(0);

  useEffect(() => {
    entryProgress.value = withDelay(index * STAGGER_MS, withSpring(1, { damping: 16, stiffness: 140 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entryStyle = useAnimatedStyle(() => ({
    opacity: entryProgress.value,
    transform: [{ scale: 0.9 + entryProgress.value * 0.1 }],
  }));

  return (
    <Animated.View style={[styles.slotWrap, entryStyle]}>
      {uri ? (
        <View style={styles.slot}>
          <Image source={{ uri }} style={styles.slotImage} />
          <Pressable
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel="Remove photo"
            style={styles.removeBadge}>
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              ✕
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onPick}
          accessibilityRole="button"
          accessibilityLabel="Add a vision board photo"
          style={[styles.slot, styles.emptySlot, { backgroundColor: elementColor, borderColor: accentColor }]}>
          <ThemedText type="title" style={{ color: accentColor }}>
            +
          </ThemedText>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flex: 1,
    padding: Spacing.four,
    gap: Spacing.three,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  eyebrow: { textTransform: 'uppercase' },
  title: { marginTop: Spacing.one },
  grid: {
    marginTop: Spacing.two,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  slotWrap: {
    width: '45%',
    aspectRatio: 1,
  },
  slot: {
    flex: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  slotImage: {
    width: '100%',
    height: '100%',
  },
  emptySlot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  removeBadge: {
    position: 'absolute',
    top: Spacing.one,
    right: Spacing.one,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(28, 25, 23, 0.6)',
  },
  footer: {
    padding: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
});
