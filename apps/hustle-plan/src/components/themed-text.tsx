import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { DataFontFamily, Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'code' | 'data';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'code' && styles.code,
        type === 'data' && styles.data,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 500,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 500,
  },
  // Display, per DESIGN.md's type hierarchy.
  title: {
    fontSize: 34,
    fontWeight: 700,
    lineHeight: 39,
    letterSpacing: -0.02,
  },
  // Title (section-level), per DESIGN.md's type hierarchy.
  subtitle: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: 700,
    letterSpacing: -0.02,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
  // Data — reserved for generated stats the user tracks/compares (The Data Face Rule).
  data: {
    fontFamily: DataFontFamily,
    fontSize: 15,
    fontWeight: 600,
    fontVariant: ['tabular-nums'],
  },
});
