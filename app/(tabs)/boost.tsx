import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, History, ListChecks, Rocket, RotateCcw, TriangleAlert, X, Info } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { Gauge } from '@/components/Gauge';
import { Button, Card, Heading, Note, Screen, useWide } from '@/components/ui';
import { C, F, severityColor } from '@/constants/theme';
import { useStore } from '@/context/store';
import { summarizeFrames, useFrameMonitor } from '@/hooks/useFrameMonitor';
import { readDevice } from '@/lib/device';
import {
  buildAdvice,
  checkBattery,
  checkDevice,
  checkFrames,
  checkNetwork,
  checkStorage,
  computeScore,
  scoreVerdict,
  type FrameSample,
} from '@/lib/diagnostics';
import { formatDate } from '@/lib/format';
import { runPingTest, serverName } from '@/lib/network';
import { getProfile } from '@/lib/profiles';
import { ACTION_LABELS, openSystemSetting } from '@/lib/system';
import type { Advice, CheckResult, Severity } from '@/lib/types';

const STEPS = [
  { title: 'Характеристики устройства', hint: 'Модель, система, память' },
  { title: 'Свободное место', hint: 'Запас для обновлений игры' },
  { title: 'Батарея и энергосбережение', hint: 'Заряд и режим экономии' },
  { title: 'Проверка соединения', hint: '8 реальных запросов' },
  { title: 'Анализ производительности', hint: 'Ровность кадров приложения' },
];

const ICONS: Record<Severity, typeof Check> = { ok: Check, warn: TriangleAlert, bad: X, info: Info };

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function BoostScreen() {
  const router = useRouter();
  const wide = useWide();
  const { settings, history, addSession, notify, tap } = useStore();
  const { run } = useLocalSearchParams<{ run?: string }>();

  const [phase, setPhase] = useState<'idle' | 'running' | 'done'>('idle');
  const [done, setDone] = useState<CheckResult[]>([]);
  const [live, setLive] = useState('');
  const [report, setReport] = useState<{ score: number; checks: CheckResult[]; advice: Advice[]; date: number } | null>(null);
  const [sampling, setSampling] = useState(false);
  const frames = useRef<number[]>([]);
  const token = useRef(0);
  const busy = useRef(false);

  useFrameMonitor(sampling, (window) => {
    frames.current = frames.current.concat(window);
  });

  const lastCheck = history.find((s) => s.kind === 'check');

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    const id = ++token.current;
    const alive = () => token.current === id;
    tap();
    setPhase('running');
    setReport(null);
    setDone([]);
    setLive('');

    const checks: CheckResult[] = [];
    const push = (c: CheckResult) => {
      checks.push(c);
      setDone([...checks]);
      setLive('');
    };

    const device = await readDevice();
    await pause(500);
    if (!alive()) return;
    push(checkDevice(device));
    await pause(500);
    if (!alive()) return;
    push(checkStorage(device));
    await pause(500);
    if (!alive()) return;
    push(checkBattery(device));

    const net = await runPingTest(
      settings.serverId,
      8,
      (s) => {
        const last = s[s.length - 1];
        if (alive()) setLive(`${serverName(settings.serverId)}: запрос ${s.length} из 8 · ${last == null ? 'нет ответа' : `${Math.round(last)} мс`}`);
      },
      () => !alive(),
    );
    if (!net || !alive()) return;
    push(checkNetwork(net));

    frames.current = [];
    setLive('Идёт замер кадров…');
    setSampling(true);
    await pause(2600);
    setSampling(false);
    if (!alive()) return;
    let sample: FrameSample | null = null;
    if (frames.current.length > 20) {
      const stats = summarizeFrames(frames.current, [], settings.targetFps);
      sample = { fps: stats.avg, stability: stats.stability };
    }
    push(checkFrames(sample));
    await pause(500);
    if (!alive()) return;

    const score = computeScore(checks);
    const advice = buildAdvice(device, net, sample, settings.profileId, settings.targetFps);
    addSession({ kind: 'check', score, checks, advice, net });
    setReport({ score, checks, advice, date: Date.now() });
    setPhase('done');
    busy.current = false;
    tap('success');
  };

  const cancel = () => {
    token.current++;
    busy.current = false;
    setSampling(false);
    setPhase('idle');
    notify('Проверка отменена.');
  };

  // Запуск с главного экрана кнопкой «Начать оптимизацию».
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (run) startRef.current();
  }, [run]);

  useEffect(
    () => () => {
      token.current++;
    },
    [],
  );

  const spin = useSharedValue(0);
  useEffect(() => {
    if (phase === 'running') {
      spin.value = 0;
      spin.value = withRepeat(withTiming(360, { duration: 1400, easing: Easing.linear }), -1);
    } else {
      cancelAnimation(spin);
    }
  }, [phase, spin]);
  const radar = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  const verdict = report ? scoreVerdict(report.score) : null;

  const stage = (
    <Card glow style={{ alignItems: 'center', gap: 16, paddingVertical: 24 }}>
      <View style={s.stage}>
        {phase === 'running' ? <Animated.View style={[s.radar, radar]} /> : null}
        <Gauge size={200} value={phase === 'done' && report ? report.score / 100 : phase === 'running' ? done.length / STEPS.length : 0}>
          {phase === 'done' && report ? (
            <>
              <Text style={s.big}>
                {report.score}
                <Text style={s.percent}>%</Text>
              </Text>
              <Text style={s.label}>Готовность</Text>
            </>
          ) : phase === 'running' ? (
            <>
              <Text style={s.big}>
                {done.length}
                <Text style={s.percent}>/{STEPS.length}</Text>
              </Text>
              <Text style={s.label}>Проверяем</Text>
            </>
          ) : (
            <Rocket size={64} color={C.red} />
          )}
        </Gauge>
      </View>
      {verdict && report ? (
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text style={[s.verdict, { color: severityColor[verdict.severity] }]}>{verdict.label}</Text>
          <Text style={s.label}>
            {formatDate(report.date)} · профиль «{getProfile(settings.profileId).name.toLowerCase()}»
          </Text>
        </View>
      ) : phase === 'running' ? (
        <Text style={s.live}>{live || STEPS[done.length]?.title || 'Готовим отчёт…'}</Text>
      ) : (
        <Text style={[s.label, { textAlign: 'center' }]}>Проверка занимает около 10 секунд</Text>
      )}
      {phase === 'running' ? (
        <Button variant="ghost" label="Отменить проверку" icon={X} onPress={cancel} style={{ alignSelf: 'stretch' }} />
      ) : (
        <Button
          big
          label={phase === 'done' ? 'Повторить проверку' : 'НАЧАТЬ ОПТИМИЗАЦИЮ'}
          icon={phase === 'done' ? RotateCcw : Rocket}
          onPress={start}
          style={{ alignSelf: 'stretch' }}
        />
      )}
      {phase === 'idle' && lastCheck?.kind === 'check' ? (
        <Button
          variant="ghost"
          label="Показать последний отчёт"
          icon={History}
          onPress={() => {
            setReport({ score: lastCheck.score, checks: lastCheck.checks, advice: lastCheck.advice, date: lastCheck.date });
            setPhase('done');
          }}
          style={{ alignSelf: 'stretch' }}
        />
      ) : null}
      <Note>Приложение только проверяет и советует: системные параметры и файлы игры оно не меняет.</Note>
    </Card>
  );

  const results = (
    <>
      <Heading title={phase === 'done' ? 'Итоговый отчёт' : 'Что проверяем'} />
      <Card style={{ gap: 4 }}>
        {STEPS.map((step, i) => {
          const result = phase === 'done' ? report?.checks[i] : phase === 'running' ? done[i] : undefined;
          const active = phase === 'running' && i === done.length;
          const Icon = result ? ICONS[result.severity] : null;
          return (
            <View key={step.title} style={s.step}>
              <View style={[s.stepDot, active && s.stepActive, result && { borderColor: severityColor[result.severity] }]}>
                {Icon && result ? (
                  <Icon size={16} color={severityColor[result.severity]} strokeWidth={3} />
                ) : (
                  <Text style={[s.stepNum, active && { color: C.text }]}>{i + 1}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.stepTitle}>{step.title}</Text>
                <Text style={s.stepHint}>{result ? result.value : active ? 'Выполняется…' : step.hint}</Text>
              </View>
              {result && result.points != null ? (
                <Text style={s.points}>
                  {result.points}/{result.max}
                </Text>
              ) : null}
            </View>
          );
        })}
      </Card>

      {phase === 'done' && report ? (
        <>
          <Heading title="Рекомендации" sub="Что сделать перед матчем" />
          {report.advice.map((a, i) => (
            <Animated.View key={a.id} entering={FadeInDown.delay(i * 70).duration(300)}>
              <Card style={{ gap: 8 }}>
                <View style={s.adviceHead}>
                  <View style={[s.tick, { backgroundColor: a.severity === 'info' ? C.red : severityColor[a.severity] }]} />
                  <Text style={s.adviceTitle}>{a.title}</Text>
                </View>
                <Text style={s.adviceText}>{a.text}</Text>
                {a.action ? (
                  <Button
                    variant="ghost"
                    label={ACTION_LABELS[a.action]}
                    onPress={async () => {
                      tap();
                      const message = await openSystemSetting(a.action!);
                      if (message) notify(message);
                    }}
                  />
                ) : null}
              </Card>
            </Animated.View>
          ))}
          <Button variant="ghost" icon={ListChecks} label="Чек-лист перед матчем" onPress={() => router.push('/settings')} />
          <Button
            variant="ghost"
            icon={History}
            label="Открыть историю"
            onPress={() => router.push({ pathname: '/stats', params: { view: 'history' } })}
          />
        </>
      ) : null}
    </>
  );

  return (
    <Screen maxWidth={wide ? 1120 : 640}>
      <Heading title="Ускорение" sub="Диагностика устройства и подготовка к игре" />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>{stage}</View>
          <View style={{ flex: 1.2, gap: 16 }}>{results}</View>
        </View>
      ) : (
        <>
          {stage}
          {results}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  stage: { width: 224, height: 224, alignItems: 'center', justifyContent: 'center' },
  radar: {
    position: 'absolute',
    width: 224,
    height: 224,
    borderRadius: 112,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopColor: C.red,
  },
  big: { fontFamily: F.black, fontSize: 56, color: C.text },
  percent: { fontFamily: F.bold, fontSize: 24, color: C.text2 },
  label: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  verdict: { fontFamily: F.black, fontSize: 24, textAlign: 'center' },
  live: { fontFamily: F.mono, fontSize: 13, color: C.text, textAlign: 'center', minHeight: 20 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#34343D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepActive: { borderColor: C.red, backgroundColor: C.redSoft },
  stepNum: { fontFamily: F.mono, fontSize: 13, color: C.text3 },
  stepTitle: { fontFamily: F.semi, fontSize: 14, color: C.text },
  stepHint: { fontFamily: F.reg, fontSize: 13, lineHeight: 18, color: C.text2 },
  points: { fontFamily: F.mono, fontSize: 12, color: C.text3 },
  adviceHead: { flexDirection: 'row', alignItems: 'stretch', gap: 8 },
  tick: { width: 3, borderRadius: 2 },
  adviceTitle: { flex: 1, fontFamily: F.bold, fontSize: 16, color: C.text },
  adviceText: { fontFamily: F.reg, fontSize: 14, lineHeight: 21, color: C.text2 },
});
