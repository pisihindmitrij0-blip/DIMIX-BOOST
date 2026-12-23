import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { C } from '@/constants/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Неоновое кольцо; value — от 0 до 1. */
export function Gauge({ size, value, children }: { size: number; value: number; children?: ReactNode }) {
  const stroke = Math.max(8, Math.round(size * 0.085));
  const r = (size - stroke * 2.2) / 2;
  const length = 2 * Math.PI * r;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [value, progress]);

  const arc = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.value) }));
  const c = size / 2;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={s.rotate}>
        <Circle cx={c} cy={c} r={c - 1} stroke="rgba(255,255,255,0.07)" strokeWidth={1} fill="none" />
        <Circle cx={c} cy={c} r={r} stroke="#24242B" strokeWidth={stroke} fill="#08080B" />
        <AnimatedCircle
          cx={c}
          cy={c}
          r={r}
          stroke="rgba(255,42,53,0.22)"
          strokeWidth={stroke * 2}
          strokeDasharray={`${length} ${length}`}
          strokeLinecap="round"
          fill="none"
          animatedProps={arc}
        />
        <AnimatedCircle
          cx={c}
          cy={c}
          r={r}
          stroke={C.red}
          strokeWidth={stroke}
          strokeDasharray={`${length} ${length}`}
          strokeLinecap="round"
          fill="none"
          animatedProps={arc}
        />
      </Svg>
      <View style={s.center}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  rotate: { transform: [{ rotate: '125deg' }] },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
});
