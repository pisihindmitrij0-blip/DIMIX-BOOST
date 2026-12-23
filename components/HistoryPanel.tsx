import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ConfirmDialog, Segmented } from '@/components/ui';
import { WaveChart } from '@/components/WaveChart';
import { C, F, severityColor } from '@/constants/theme';
import { useStore } from '@/context/store';
import { formatDate, formatMs } from '@/lib/format';
import { serverName } from '@/lib/network';
import { getProfile } from '@/lib/profiles';
import { summarize } from '@/lib/summary';
import type { Session } from '@/lib/types';

type Filter = 'all' | Session['kind'];

function details(s: Session): [string, string][] {
  const profile: [string, string] = ['Профиль', getProfile(s.profileId).name];
  if (s.kind === 'check') {
    return [profile, ...s.checks.map((c): [string, string] => [c.label, c.value])];
  }
  if (s.kind === 'network') {
    return [
      profile,
      ['Сервер', serverName(s.net.serverId)],
      ['Мин. / макс.', `${formatMs(s.net.min)} / ${formatMs(s.net.max)} мс`],
      ['Разброс', `${formatMs(s.net.jitter)} мс`],
      ['Потери', `${Math.round(s.net.loss)} %`],
    ];
  }
  return [
    profile,
    ['Целевая частота', `${s.fps.target} кадр/с`],
    ['Средняя', `${Math.round(s.fps.avg)} кадр/с`],
    ['1 % худших', `${Math.round(s.fps.low1)} кадр/с`],
    ['Рывки', String(s.fps.jank)],
    ['Длительность', `${Math.round(s.fps.durationSec)} с`],
  ];
}

export function HistoryPanel() {
  const { history, removeSession, clearHistory, notify, tap } = useStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);

  const items = history.filter((s) => filter === 'all' || s.kind === filter);
  const scores = history
    .flatMap((s) => (s.kind === 'check' ? [s.score] : []))
    .slice(0, 12)
    .reverse();

  return (
    <>
      <Segmented<Filter>
        value={filter}
        onChange={(v) => {
          tap();
          setFilter(v);
        }}
        options={[
          { value: 'all', label: 'Все' },
          { value: 'check', label: 'Проверки' },
          { value: 'network', label: 'Сеть' },
          { value: 'fps', label: 'Кадры' },
        ]}
      />

      {filter !== 'network' && filter !== 'fps' && scores.length > 1 ? (
        <Card style={{ gap: 8 }}>
          <Text style={s.label}>Готовность по последним проверкам, %</Text>
          <WaveChart data={scores} height={100} max={105} />
        </Card>
      ) : null}

      {items.length === 0 ? (
        <Card style={{ gap: 6 }}>
          <Text style={s.title}>Здесь пока пусто</Text>
          <Text style={s.sub}>Проведите проверку, тест сети или замер кадров — результат сохранится на устройстве.</Text>
        </Card>
      ) : (
        items.map((item) => {
          const sum = summarize(item);
          const expanded = open === item.id;
          const Chevron = expanded ? ChevronUp : ChevronDown;
          return (
            <Card key={item.id} style={{ gap: 12 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${sum.title}, ${formatDate(item.date)}`}
                accessibilityState={{ expanded }}
                onPress={() => setOpen(expanded ? null : item.id)}
                style={s.head}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.title}>{sum.title}</Text>
                  <Text style={s.sub}>{formatDate(item.date)}</Text>
                  <Text style={s.sub}>
                    {sum.detail} · «{getProfile(item.profileId).name.toLowerCase()}»
                  </Text>
                </View>
                <Text style={[s.value, { color: severityColor[sum.severity] }]}>{sum.value}</Text>
                <Chevron size={20} color={C.text3} />
              </Pressable>
              {expanded ? (
                <View style={s.body}>
                  {details(item).map(([k, v]) => (
                    <View key={k} style={s.row}>
                      <Text style={s.key}>{k}</Text>
                      <Text style={s.val}>{v}</Text>
                    </View>
                  ))}
                  <Button
                    variant="ghost"
                    icon={Trash2}
                    label="Удалить запись"
                    onPress={() => {
                      removeSession(item.id);
                      notify('Запись удалена.');
                    }}
                  />
                </View>
              ) : null}
            </Card>
          );
        })
      )}

      {history.length > 0 ? (
        <Button variant="ghost" icon={Trash2} label="Очистить всю историю" onPress={() => setConfirm(true)} />
      ) : null}

      <ConfirmDialog
        visible={confirm}
        title="Очистить историю?"
        text="Все сохранённые проверки, тесты и замеры будут удалены без возможности восстановления."
        confirmLabel="Очистить"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          clearHistory();
          notify('История очищена.');
        }}
      />
    </>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: F.bold, fontSize: 16, color: C.text },
  sub: { fontFamily: F.reg, fontSize: 13, lineHeight: 18, color: C.text2 },
  value: { fontFamily: F.monoBold, fontSize: 18 },
  body: { gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  key: { fontFamily: F.med, fontSize: 13, color: C.text3 },
  val: { flex: 1, textAlign: 'right', fontFamily: F.semi, fontSize: 13, color: C.text },
});
