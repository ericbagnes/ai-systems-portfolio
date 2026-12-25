import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

// Web preview framing: on a desktop browser the app sits in a phone-sized frame so it reads as
// a mobile app. Phone browsers (narrow screens) get the app full screen. Native builds never
// render this: Platform.OS is never 'web' there, so it is a pure passthrough.
const FRAME_WIDTH = 393;
const FRAME_HEIGHT = 852;

export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < FRAME_WIDTH + 80 || height < FRAME_HEIGHT + 80) {
    return <>{children}</>;
  }

  return (
    <View style={styles.backdrop}>
      <Text style={styles.label}>The Hustle Plan · web preview</Text>
      <View style={styles.bezel}>
        <View style={styles.notch} />
        <View style={styles.screen}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4E0DA',
    paddingVertical: 32,
    gap: 12,
  },
  label: {
    fontFamily: 'ui-monospace, "SF Mono", Menlo, monospace',
    fontSize: 12,
    color: '#8A8378',
    letterSpacing: 0.4,
  },
  bezel: {
    width: FRAME_WIDTH + 16,
    height: FRAME_HEIGHT + 16,
    borderRadius: 54,
    backgroundColor: '#141210',
    alignItems: 'center',
  },
  notch: {
    position: 'absolute',
    top: 8,
    width: 120,
    height: 28,
    borderRadius: 16,
    backgroundColor: '#141210',
    zIndex: 10,
  },
  screen: {
    width: FRAME_WIDTH,
    height: FRAME_HEIGHT,
    marginTop: 8,
    borderRadius: 44,
    overflow: 'hidden',
  },
});
