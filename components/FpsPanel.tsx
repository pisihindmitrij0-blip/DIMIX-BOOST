import { useFocusEffect } from 'expo-router';
import { Play, Square } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Gauge } from '@/components/Gauge';
import { Button, Card, Heading, Note, Segmented, Stat, useWide } from '@/components/ui';
import { WaveChart } from '@/components/WaveChart';
import { C, F, severityColor } from '@/constants/theme';
import { useStore } from '@/context/store';
import { summarizeFrames, useFrameMonitor, windowFps } from '@/hooks/useFrameMonitor';
import type { FpsStats, Severity, TargetFps } from '@/lib/types';

const MAX_SECONDS = 60;

function smoothness(stats: FpsStats): { label: string; severity: Severity; text: string } {
  if (stats.stability >= 97)
    return { label: 'Плавно', severity: 'ok', text: 'Кадры идут равномерно, заметных рывков нет.' };
  if (stats.stability >= 90)
    return { label: 'Небольшие рывки', severity: 'warn', text: 'Иногда кадр задерживается. Закройте фоновые приложения и повторите замер.' };
  return { label: 'Рывки', severity: 'bad', text: 'Картинка дёргается. Дайте устройству остыть и перезапустите его.' };
}

export function FpsPanel() {
  const { settings, update, addSession, notify, tap } = useStore();
  const wide = useWide();
  const target = settings.targetFps;

  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState<FpsStats | null>(null);
  const [current, setCurrent] = useState(0);
  const [track, setTrack] = useState(0);
  const times = useRef<number[]>([]);
  const series = useRef<number[]>([]);
  const elapsed = useRef(0);
  const runningRef = useRef(false);

  const stop = () => {
    if (!runningRef.current) return;
    runningRef.current = false;
    setRunning(false);
    if (elapsed.current >= 2000) {
      addSession({
        kind: 'fps',
        fps: { ...summarizeFrames(times.current, series.current, target), durationSec: elapsed.current / 1000 },
      });
      notify('Замер сохранён в историю.');
      tap('success');
    } else {
      notify('Замер короче 2 секунд не сохраняется.');
    }
  };
  const stopRef = useRef(stop);
  stopRef.current = stop;

  const start = () => {
    tap();
    times.current = [];
    series.current = [];
    elapsed.current = 0;
    setStats(null);
    setCurrent(0);
    runningRef.current = true;
    setRunning(true);
  };

  useFrameMonitor(running, (window) => {
    if (!runningRef.current) return;
    const fps = windowFps(window);
    elapsed.current += window.reduce((a, b) => a + b, 0);
    times.current = times.current.concat(window).slice(-7200);
    series.current = series.current.concat(Math.round(fps * 10) / 10).slice(-120);
    setCurrent(fps);
    setStats({ ...summarizeFrames(times.current, series.current, target), durationSec: elapsed.current / 1000 });
    if (elapsed.current >= MAX_SECONDS * 1000) stopRef.current();
  });

  // Уход с экрана останавливает и сохраняет замер.
  useFocusEffect(useCallback(() => () => stopRef.current(), []));

  const x = useSharedValue(0);
  useEffect(() => {
    if (running && track > 0) {
      x.value = 0;
      x.value = withRepeat(withTiming(track - 40, { duration: 1100, easing: Easing.linear }), -1, true);
    } else {
      cancelAnimation(x);
    }
  }, [running, track, x]);
  const block = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const verdict = stats ? smoothness(stats) : null;
  const n = (v: number | undefined) => (v == null ? '—' : String(Math.round(v)));

  const meter = (
    <Card glow style={{ alignItems: 'center', gap: 16 }}>
      <View style={{ alignSelf: 'stretch', gap: 8 }}>
        <Text style={s.label}>Целевая частота</Text>
        <Segmented<TargetFps>
          value={target}
          disabled={running}
          onChange={(v) => {
            tap();
            update({ targetFps: v });
            setStats(null);
            setCurrent(0);
          }}
          options={[
            { value: 60, label: '60 FPS' },
            { value: 90, label: '90 FPS' },
            { value: 120, label: '120 FPS' },
          ]}
        />
      </View>
      <Gauge size={208} value={current / target}>
        <Text style={s.big}>{current ? Math.round(current) : '—'}</Text>
        <Text style={s.label}>кадр/с из {target}</Text>
      </Gauge>
      <Button
        big
        style={{ alignSelf: 'stretch' }}
        label={running ? 'Остановить и сохранить' : 'Начать замер'}
        icon={running ? Square : Play}
        onPress={running ? stop : start}
      />
      <Note>
        Измеряются кадры экрана DIMIX BOOST, а не игры Standoff 2. 90 и 120 кадр/с возможны, только если их разрешают
        экран и система.
      </Note>
    </Card>
  );

  const details = (
    <>
      <Card style={{ gap: 8 }}>
        <Text style={s.label}>График стабильности · пунктир — цель {target}</Text>
        <WaveChart
          data={stats?.series ?? []}
          height={140}
          target={target}
          max={Math.max(target, ...(stats?.series ?? [0])) * 1.2}
          emptyText="Начните замер, чтобы увидеть график"
        />
      </Card>

      <View style={s.grid}>
        <Stat label="Средняя" value={n(stats?.avg)} unit="к/с" />
        <Stat label="Минимум" value={n(stats?.min)} unit="к/с" />
        <Stat label="1 % худших" value={n(stats?.low1)} unit="к/с" />
        <Stat label="Ровность" value={n(stats?.stability)} unit="%" />
        <Stat label="Рывки" value={n(stats?.jank)} />
        <Stat label="Длительность" value={n(stats?.durationSec)} unit="с" />
      </View>

      <Heading title="Плавность изображения" />
      <Card style={{ gap: 12 }}>
        <View style={s.track} onLayout={(e) => setTrack(e.nativeEvent.layout.width)}>
          <Animated.View style={[s.block, block]} />
        </View>
        {verdict && stats ? (
          <>
            <Text style={[s.verdict, { color: severityColor[verdict.severity] }]}>{verdict.label}</Text>
            <Text style={s.text}>{verdict.text}</Text>
            <Text style={s.text}>
              {stats.avg >= target * 0.92
                ? `Цель ${target} кадр/с в приложении достигается.`
                : `До цели ${target} кадр/с не хватает ${Math.round(target - stats.avg)}. Проверьте частоту обновления экрана.`}
            </Text>
          </>
        ) : (
          <Text style={s.text}>Во время замера красный блок движется по дорожке: на ровной картинке он скользит без скачков.</Text>
        )}
      </Card>
    </>
  );

  return wide ? (
    <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>{meter}</View>
      <View style={{ flex: 1.3, gap: 16 }}>{details}</View>
    </View>
  ) : (
    <>
      {meter}
      {details}
    </>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  big: { fontFamily: F.black, fontSize: 60, color: C.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  track: { height: 40, borderRadius: 12, backgroundColor: C.well, justifyContent: 'center', overflow: 'hidden' },
  block: { width: 40, height: 24, borderRadius: 8, backgroundColor: C.red },
  verdict: { fontFamily: F.bold, fontSize: 18 },
  text: { fontFamily: F.reg, fontSize: 14, lineHeight: 21, color: C.text2 },
});
