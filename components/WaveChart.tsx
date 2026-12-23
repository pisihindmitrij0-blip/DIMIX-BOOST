import { useId, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { C, F } from '@/constants/theme';

/** Сглаженная красная линия по реальным замерам. */
export function WaveChart({
  data,
  height,
  max,
  target,
  emptyText,
}: {
  data: number[];
  height: number;
  max?: number;
  target?: number;
  emptyText?: string;
}) {
  const [width, setWidth] = useState(0);
  const id = `wave${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const top = max ?? Math.max(1, ...data, target ?? 0) * 1.25;
  const y = (v: number) => height - 6 - (Math.min(v, top) / top) * (height - 12);

  let line = '';
  if (width && data.length > 1) {
    const step = width / (data.length - 1);
    line = `M 0 ${y(data[0])}`;
    for (let i = 1; i < data.length; i++) {
      const mid = (i - 0.5) * step;
      line += ` C ${mid} ${y(data[i - 1])}, ${mid} ${y(data[i])}, ${i * step} ${y(data[i])}`;
    }
  }

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={C.red} stopOpacity={0.4} />
              <Stop offset="1" stopColor={C.red} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75, 0.98].map((k) => (
            <Line key={k} x1={0} x2={width} y1={height * k} y2={height * k} stroke="rgba(255,42,53,0.14)" strokeWidth={1} />
          ))}
          {line ? (
            <>
              <Path d={`${line} L ${width} ${height} L 0 ${height} Z`} fill={`url(#${id})`} />
              <Path d={line} stroke="rgba(255,42,53,0.28)" strokeWidth={8} fill="none" />
              <Path d={line} stroke="#FF4650" strokeWidth={2} fill="none" />
            </>
          ) : null}
          {target ? (
            <Line x1={0} x2={width} y1={y(target)} y2={y(target)} stroke="#F4F4F6" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="5 5" />
          ) : null}
        </Svg>
      ) : null}
      {data.length < 2 && emptyText ? (
        <View style={s.empty}>
          <Text style={s.emptyText}>{emptyText}</Text>
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: F.med, fontSize: 13, color: C.text3, textAlign: 'center' },
});
