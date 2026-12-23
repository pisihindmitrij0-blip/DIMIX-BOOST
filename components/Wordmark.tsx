import { StyleSheet, Text } from 'react-native';
import { C, F } from '@/constants/theme';

export function Wordmark({ size = 34 }: { size?: number }) {
  return (
    <Text
      style={[s.mark, { fontSize: size, lineHeight: size * 1.25 }]}
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityRole="header"
    >
      DIMIX <Text style={s.red}>BOOST</Text>
    </Text>
  );
}

const s = StyleSheet.create({
  mark: { fontFamily: F.logo, color: C.text, letterSpacing: 0.5, paddingRight: 6 },
  red: { color: C.red },
});
