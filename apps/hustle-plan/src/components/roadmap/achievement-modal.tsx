import { useEffect, useMemo } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Accent, Spacing, Success } from '@/constants/theme';
import { getRandomQuote } from '@/data/quotes';
import { useTheme } from '@/hooks/use-theme';

interface AchievementModalProps {
  visible: boolean;
  hustleName: string;
  visionPhotoUris?: string[];
  onDismiss: () => void;
}

const PARTICLE_COLORS = [Accent, Success, '#F5C451'];
const PARTICLE_COUNT = 14;

interface Particle {
  angle: number;
  distance: number;
  color: string;
  delay: number;
}

function Confetti({ particle }: { particle: Particle }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(particle.delay, withTiming(1, { duration: 650 }));
  }, [particle.delay, progress]);

  const style = useAnimatedStyle(() => {
    const rad = (particle.angle * Math.PI) / 180;
    const dist = progress.value * particle.distance;
    return {
      opacity: 1 - progress.value,
      transform: [
        { translateX: Math.cos(rad) * dist },
        { translateY: Math.sin(rad) * dist },
        { scale: 1 - progress.value * 0.4 },
      ],
    };
  });

  return <Animated.View style={[styles.particle, { backgroundColor: particle.color }, style]} />;
}

export function AchievementModal({ visible, hustleName, visionPhotoUris = [], onDismiss }: AchievementModalProps) {
  const theme = useTheme();
  const badgeScale = useSharedValue(0);

  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        angle: (360 / PARTICLE_COUNT) * i + (Math.random() * 20 - 10),
        distance: 70 + Math.random() * 60,
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        delay: Math.random() * 80,
      })),
    [visible],
  );
  const quote = useMemo(() => getRandomQuote('success'), [visible]);

  useEffect(() => {
    if (visible) {
      badgeScale.value = withDelay(120, withSpring(1, { damping: 9, stiffness: 200 }));
    } else {
      badgeScale.value = 0;
    }
  }, [visible, badgeScale]);

  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: badgeScale.value }] }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.background }]}>
          <View style={styles.burst}>
            {particles.map((particle, i) => (
              <Confetti key={i} particle={particle} />
            ))}
            <Animated.View style={[styles.badge, badgeStyle]}>
              <ThemedText style={styles.badgeEmoji}>🏆</ThemedText>
            </Animated.View>
          </View>
          <ThemedText type="title" style={styles.headline}>
            You did it.
          </ThemedText>
          <ThemedText type="default" themeColor="textSecondary" style={styles.subtext}>
            Roadmap complete: {hustleName}. You planned it, you showed up, you finished it — that's rarer
            than you think.
          </ThemedText>
          {visionPhotoUris.length > 0 && (
            <View style={styles.visionSection}>
              <ThemedText type="smallBold" style={styles.visionLabel}>
                You did this for this
              </ThemedText>
              <View style={styles.visionRow}>
                {visionPhotoUris.slice(0, 4).map((uri) => (
                  <Image key={uri} source={{ uri }} style={styles.visionThumb} />
                ))}
              </View>
            </View>
          )}
          <ThemedText type="small" themeColor="textSecondary" style={styles.quote}>
            "{quote.text}" — {quote.author}
          </ThemedText>
          <PrimaryButton label="Keep going" onPress={onDismiss} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    borderRadius: Spacing.four,
    padding: Spacing.five,
    gap: Spacing.three,
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
  },
  burst: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeEmoji: { fontSize: 56 },
  headline: { textAlign: 'center' },
  subtext: { textAlign: 'center' },
  visionSection: { alignItems: 'center', gap: Spacing.two },
  visionLabel: { textTransform: 'uppercase', letterSpacing: 0.5, color: Success },
  visionRow: { flexDirection: 'row', gap: Spacing.one },
  visionThumb: { width: 48, height: 48, borderRadius: Spacing.one },
  quote: { textAlign: 'center', fontStyle: 'italic' },
});
