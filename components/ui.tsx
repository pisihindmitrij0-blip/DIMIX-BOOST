import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, WIDE } from '@/constants/theme';

export function useWide() {
  return useWindowDimensions().width >= WIDE;
}

export function Screen({ children, maxWidth = 1120 }: { children: ReactNode; maxWidth?: number }) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  return (
    <View style={s.screen}>
      <LinearGradient
        colors={['rgba(150,10,22,0.28)', 'rgba(80,6,14,0.08)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={s.ambient}
        pointerEvents="none"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 24,
          paddingHorizontal: wide ? 32 : 16,
        }}
      >
        <View style={[s.content, { maxWidth }]}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function Card({
  children,
  style,
  glow,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  glow?: boolean;
}) {
  return (
    <LinearGradient
      colors={glow ? ['#1D0E12', C.cardLo] : [C.card, C.cardLo]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.6, y: 1 }}
      style={[s.card, glow && s.cardGlow, style]}
    >
      {children}
    </LinearGradient>
  );
}

export function Heading({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <View style={s.heading}>
      <View style={s.bar} />
      <View style={{ flex: 1 }}>
        <Text style={s.headingText}>{title}</Text>
        {sub ? <Text style={s.headingSub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon: Icon,
  variant = 'primary',
  big,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: 'primary' | 'ghost';
  big?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === 'primary';
  const inner = (
    <>
      {Icon ? <Icon size={big ? 22 : 18} color="#FFFFFF" fill={primary ? '#FFFFFF' : 'transparent'} /> : null}
      <Text style={[s.btnText, big && s.btnTextBig]} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btnWrap,
        primary && s.btnShadow,
        { opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.975 : 1 }] },
        style,
      ]}
    >
      {primary ? (
        <LinearGradient colors={['#FF3540', '#C50F1A']} style={[s.btn, s.btnPrimary, big && s.btnBig]}>
          {inner}
        </LinearGradient>
      ) : (
        <View style={[s.btn, s.btnGhost, big && s.btnBig]}>{inner}</View>
      )}
    </Pressable>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[s.seg, disabled && { opacity: 0.5 }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            style={[s.segItem, on && s.segOn]}
          >
            <Text style={[s.segText, on && { color: C.text }]} numberOfLines={1} adjustsFontSizeToFit>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      aria-checked={value}
      hitSlop={10}
      onPress={() => onChange(!value)}
      style={[s.toggle, value && s.toggleOn]}
    >
      <View style={[s.knob, value && s.knobOn]} />
    </Pressable>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel} numberOfLines={2}>
        {label}
      </Text>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
        {unit ? <Text style={s.statUnit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <Text style={s.note}>{children}</Text>;
}

export function ConfirmDialog({
  visible,
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Card glow style={s.dialog}>
          <Text style={s.dialogTitle}>{title}</Text>
          <Text style={s.dialogText}>{text}</Text>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
            <Button label="Отмена" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
            <Button
              label={confirmLabel}
              onPress={() => {
                onConfirm();
                onClose();
              }}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  ambient: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
  content: { width: '100%', alignSelf: 'center', gap: 16 },
  card: { borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 16 },
  cardGlow: { borderColor: C.lineRed, boxShadow: '0 0 24px rgba(255,42,53,0.22)' },
  heading: { flexDirection: 'row', alignItems: 'stretch', gap: 10, marginTop: 8 },
  bar: { width: 4, borderRadius: 2, backgroundColor: C.red },
  headingText: { fontFamily: F.bold, fontSize: 20, color: C.text },
  headingSub: { fontFamily: F.reg, fontSize: 14, lineHeight: 20, color: C.text2 },
  btnWrap: { borderRadius: 14 },
  btnShadow: { boxShadow: '0 0 20px rgba(255,42,53,0.45)' },
  btn: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnBig: { minHeight: 64, borderRadius: 18 },
  btnPrimary: { borderWidth: 1, borderColor: '#FF6169' },
  btnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: 'rgba(255,255,255,0.04)' },
  btnText: { fontFamily: F.bold, fontSize: 16, color: '#FFFFFF', flexShrink: 1 },
  btnTextBig: { fontSize: 18, fontFamily: F.black, letterSpacing: 0.5 },
  seg: {
    flexDirection: 'row',
    backgroundColor: C.well,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    padding: 4,
    gap: 4,
  },
  segItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segOn: { backgroundColor: C.redSoft, borderColor: C.lineRed },
  segText: { fontFamily: F.semi, fontSize: 14, color: C.text3 },
  toggle: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2A2B32',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: { backgroundColor: C.red, boxShadow: '0 0 14px rgba(255,42,53,0.55)' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  knobOn: { alignSelf: 'flex-end' },
  stat: {
    flexGrow: 1,
    flexBasis: '30%',
    backgroundColor: C.well,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    padding: 12,
    gap: 4,
  },
  statLabel: { fontFamily: F.med, fontSize: 12, color: C.text3 },
  statValue: { fontFamily: F.monoBold, fontSize: 20, color: C.text },
  statUnit: { fontFamily: F.mono, fontSize: 12, color: C.text2 },
  note: { fontFamily: F.reg, fontSize: 13, lineHeight: 19, color: C.text3 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.78)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 420, padding: 24 },
  dialogTitle: { fontFamily: F.bold, fontSize: 20, color: C.text, marginBottom: 8 },
  dialogText: { fontFamily: F.reg, fontSize: 15, lineHeight: 22, color: C.text2 },
});
