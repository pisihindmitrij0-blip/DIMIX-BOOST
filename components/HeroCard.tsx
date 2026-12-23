import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { C } from '@/constants/theme';

const R = 24;
const STEP = 16;

/** Главная карточка с «ступенькой» в верхней кромке и красным неоном. */
export function HeroCard({ children }: { children: ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const w = size.w - 2;
  const h = size.h - 2;
  const x = w * 0.46;
  const d = `M ${R} ${STEP} H ${x} C ${x + 16} ${STEP}, ${x + 18} 0, ${x + 36} 0 H ${w - R} Q ${w} 0 ${w} ${R} V ${h - R} Q ${w} ${h} ${w - R} ${h} H ${R} Q 0 ${h} 0 ${h - R} V ${STEP + R} Q 0 ${STEP} ${R} ${STEP} Z`;

  return (
    <View
      style={s.card}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size.w > 0 ? (
        <Svg width={size.w} height={size.h} style={s.back}>
          <Defs>
            <LinearGradient id="heroFill" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#22090D" />
              <Stop offset="0.45" stopColor="#0E0D11" />
              <Stop offset="1" stopColor="#190A0D" />
            </LinearGradient>
            <LinearGradient id="heroLine" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={C.red} stopOpacity={1} />
              <Stop offset="0.5" stopColor={C.red} stopOpacity={0.3} />
              <Stop offset="1" stopColor={C.red} stopOpacity={0.9} />
            </LinearGradient>
          </Defs>
          <Path d={d} transform="translate(1 1)" fill="url(#heroFill)" />
          <Path d={d} transform="translate(1 1)" fill="none" stroke="rgba(255,42,53,0.16)" strokeWidth={7} />
          <Path d={d} transform="translate(1 1)" fill="none" stroke="url(#heroLine)" strokeWidth={1.5} />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  card: { paddingTop: STEP + 8, paddingBottom: 12, paddingHorizontal: 16 },
  back: { position: 'absolute', top: 0, left: 0 },
});
