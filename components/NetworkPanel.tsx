import { useFocusEffect } from 'expo-router';
import { Activity, Square } from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Heading, Note, Segmented, Stat, useWide } from '@/components/ui';
import { WaveChart } from '@/components/WaveChart';
import { C, F, severityColor } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { formatDate, formatMs } from '@/lib/format';
import { computeStats, rateNetwork, runPingTest, SERVERS, serverName } from '@/lib/network';
import type { NetStats, ServerId } from '@/lib/types';

const COUNT = 12;

export function NetworkPanel() {
  const { settings, update, history, addSession, notify, tap } = useStore();
  const wide = useWide();
  const network = useNetworkStatus();

  const [running, setRunning] = useState(false);
  const [samples, setSamples] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<NetStats | null>(null);
  const run = useRef(0);

  const cancel = () => {
    run.current++;
    setRunning(false);
  };

  useFocusEffect(useCallback(() => () => cancel(), []));

  const start = async () => {
    tap();
    const id = ++run.current;
    setRunning(true);
    setSamples([]);
    setResult(null);
    const stats = await runPingTest(
      settings.serverId,
      COUNT,
      (s) => run.current === id && setSamples(s),
      () => run.current !== id,
    );
    if (run.current !== id || !stats) return;
    setResult(stats);
    setRunning(false);
    addSession({ kind: 'network', net: stats });
    notify('Результат теста сохранён в историю.');
    tap('success');
  };

  const live = result ?? computeStats(settings.serverId, samples);
  const rating = result ? rateNetwork(result) : null;
  const tests = history.flatMap((s) => (s.kind === 'network' ? [{ id: s.id, date: s.date, net: s.net }] : [])).slice(0, 8);
  const lastSample = samples[samples.length - 1];

  const meter = (
    <Card glow style={{ gap: 16 }}>
      <View style={s.between}>
        <Text style={s.label}>Подключение</Text>
        <Text style={[s.status, { color: network.connected === false ? C.bad : C.ok }]}>{network.label}</Text>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={s.label}>Сервер для замера</Text>
        <Segmented<ServerId>
          value={settings.serverId}
          disabled={running}
          onChange={(v) => {
            tap();
            update({ serverId: v });
            setSamples([]);
            setResult(null);
          }}
          options={SERVERS.map((x) => ({ value: x.id, label: x.name }))}
        />
      </View>
      <View style={s.bigRow}>
        <Text style={s.big}>{formatMs(running ? (lastSample ?? null) : live.median)}</Text>
        <Text style={s.unit}>мс {running ? `· запрос ${samples.length} из ${COUNT}` : '· медиана'}</Text>
      </View>
      <WaveChart
        data={samples.filter((v): v is number => v != null)}
        height={130}
        emptyText={running ? 'Идёт замер…' : 'Нажмите кнопку, чтобы измерить задержку'}
      />
      <Button
        big
        icon={running ? Square : Activity}
        label={running ? 'Отменить тест' : 'Проверить соединение'}
        onPress={running ? cancel : start}
      />
    </Card>
  );

  const details = (
    <>
      <View style={s.grid}>
        <Stat label="Минимум" value={formatMs(live.min)} unit="мс" />
        <Stat label="Средняя" value={formatMs(live.avg)} unit="мс" />
        <Stat label="Максимум" value={formatMs(live.max)} unit="мс" />
        <Stat label="Разброс (джиттер)" value={formatMs(live.jitter)} unit="мс" />
        <Stat label="Потери" value={samples.length ? String(Math.round(live.loss)) : '—'} unit="%" />
        <Stat label="Запросов" value={String(samples.length)} />
      </View>

      {rating ? (
        <Card style={{ gap: 6 }}>
          <Text style={[s.verdict, { color: severityColor[rating.severity] }]}>{rating.label}</Text>
          <Text style={s.text}>{rating.text}</Text>
        </Card>
      ) : null}

      <Note>
        Это время реального HTTPS-запроса до выбранного сервера. Пинг внутри матча Standoff 2 может отличаться: смотрите
        его в самой игре.
      </Note>

      <Heading title="История тестов" />
      <Card style={{ gap: 4 }}>
        {tests.length === 0 ? (
          <Text style={s.text}>Тестов пока нет.</Text>
        ) : (
          tests.map((t) => {
            const r = rateNetwork(t.net);
            return (
              <View key={t.id} style={s.row}>
                <View style={[s.dot, { backgroundColor: severityColor[r.severity] }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>
                    {serverName(t.net.serverId)} · {r.label}
                  </Text>
                  <Text style={s.rowSub}>{formatDate(t.date)}</Text>
                </View>
                <Text style={s.rowValue}>{formatMs(t.net.median)} мс</Text>
              </View>
            );
          })
        )}
      </Card>
    </>
  );

  return wide ? (
    <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
      <View style={{ flex: 1.1 }}>{meter}</View>
      <View style={{ flex: 1, gap: 16 }}>{details}</View>
    </View>
  ) : (
    <>
      {meter}
      {details}
    </>
  );
}

const s = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  status: { fontFamily: F.bold, fontSize: 15 },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { fontFamily: F.black, fontSize: 56, color: C.text },
  unit: { fontFamily: F.mono, fontSize: 13, color: C.text2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  verdict: { fontFamily: F.bold, fontSize: 18 },
  text: { fontFamily: F.reg, fontSize: 14, lineHeight: 21, color: C.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowTitle: { fontFamily: F.semi, fontSize: 14, color: C.text },
  rowSub: { fontFamily: F.reg, fontSize: 12, color: C.text3 },
  rowValue: { fontFamily: F.monoBold, fontSize: 15, color: C.text },
});
