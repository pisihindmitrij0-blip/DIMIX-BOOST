import { Info } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/constants/theme';
import { useStore } from '@/context/store';

export function Toast() {
  const { toast } = useStore();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View style={[s.wrap, { bottom: insets.bottom + 104 }]} pointerEvents="none">
      <Animated.View key={toast.id} entering={FadeInDown.duration(200)} exiting={FadeOutDown.duration(200)} style={s.toast}>
        <Info size={18} color={C.red} />
        <Text style={s.text} accessibilityLiveRegion="polite">
          {toast.text}
        </Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 520,
    backgroundColor: '#1B1B21',
    borderWidth: 1,
    borderColor: C.lineRed,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: { flexShrink: 1, fontFamily: F.med, fontSize: 14, lineHeight: 20, color: C.text },
});
