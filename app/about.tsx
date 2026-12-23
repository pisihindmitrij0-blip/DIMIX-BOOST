import { useRouter } from 'expo-router';
import { ArrowLeft, Check, Send, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, ConfirmDialog, Heading, Screen, Segmented, Toggle } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { C, F } from '@/constants/theme';
import { useStore } from '@/context/store';
import { SERVERS } from '@/lib/network';
import type { ServerId } from '@/lib/types';

const TELEGRAM = 'https://t.me/DIMIXLABS';

const DOES = [
  'Читает доступные характеристики устройства',
  'Измеряет задержку реальными запросами',
  'Замеряет кадры собственного экрана',
  'Даёт советы и открывает системные настройки',
];
const DOES_NOT = [
  'Не меняет систему и файлы игры',
  'Не измеряет FPS и пинг внутри Standoff 2',
  'Не измеряет температуру процессора',
];

export default function AboutScreen() {
  const router = useRouter();
  const { settings, update, history, clearHistory, notify, tap } = useStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen maxWidth={640}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Назад"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={s.back}
      >
        <ArrowLeft size={20} color={C.text} />
        <Text style={s.backText}>Назад</Text>
      </Pressable>

      <Card glow style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
        <Image source={require('@/assets/images/icon.png')} style={s.icon} />
        <Wordmark size={34} />
        <Text style={s.kit}>Standoff 2 Performance Toolkit</Text>
        <Text style={s.text}>Набор инструментов производительности</Text>
        <Text style={s.slogan}>ENGINEERED FOR PERFORMANCE.</Text>
      </Card>

      <Card style={{ gap: 12 }}>
        <Text style={s.title}>DIMIX LABS</Text>
        <Text style={s.text}>DIMIX LABS — независимая лаборатория разработки.</Text>
        <Button
          icon={Send}
          label="Открыть Telegram"
          onPress={() => {
            tap();
            Linking.openURL(TELEGRAM).catch(() => notify(`Не удалось открыть ссылку: ${TELEGRAM}`));
          }}
        />
        <Text style={[s.text, { textAlign: 'center' }]} selectable>
          t.me/DIMIXLABS
        </Text>
      </Card>

      <Heading title="Настройки приложения" />
      <Card style={{ gap: 16 }}>
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.rowTitle}>Виброотклик</Text>
            <Text style={s.text}>Лёгкая вибрация при нажатиях</Text>
          </View>
          <Toggle label="Виброотклик" value={settings.haptics} onChange={(v) => update({ haptics: v })} />
        </View>
        <View style={{ gap: 8 }}>
          <Text style={s.rowTitle}>Сервер для замера задержки</Text>
          <Segmented<ServerId>
            value={settings.serverId}
            onChange={(v) => update({ serverId: v })}
            options={SERVERS.map((x) => ({ value: x.id, label: x.name }))}
          />
        </View>
        <Button
          variant="ghost"
          icon={Trash2}
          label="Очистить историю"
          disabled={history.length === 0}
          onPress={() => setConfirm(true)}
        />
        <Text style={s.text}>Все данные хранятся только на этом устройстве. Регистрация и оплата не нужны.</Text>
      </Card>

      <Heading title="Что умеет приложение" />
      <Card style={{ gap: 10 }}>
        {DOES.map((t) => (
          <View key={t} style={s.line}>
            <Check size={18} color={C.ok} />
            <Text style={[s.text, { flex: 1 }]}>{t}</Text>
          </View>
        ))}
        {DOES_NOT.map((t) => (
          <View key={t} style={s.line}>
            <X size={18} color={C.red} />
            <Text style={[s.text, { flex: 1 }]}>{t}</Text>
          </View>
        ))}
      </Card>

      <Text style={[s.text, { textAlign: 'center', color: C.text3 }]}>
        Приложение не связано с компанией Axlebolt. Standoff 2 принадлежит своим правообладателям.
      </Text>

      <ConfirmDialog
        visible={confirm}
        title="Очистить историю?"
        text="Все сохранённые результаты будут удалены без возможности восстановления."
        confirmLabel="Очистить"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          clearHistory();
          notify('История очищена.');
        }}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, alignSelf: 'flex-start' },
  backText: { fontFamily: F.semi, fontSize: 15, color: C.text },
  icon: { width: 96, height: 96, borderRadius: 24, borderWidth: 1, borderColor: C.lineRed },
  kit: { fontFamily: F.bold, fontSize: 16, color: C.text, textAlign: 'center' },
  slogan: { fontFamily: F.monoBold, fontSize: 13, color: C.red, textAlign: 'center', marginTop: 8 },
  title: { fontFamily: F.black, fontSize: 20, color: C.text },
  text: { fontFamily: F.reg, fontSize: 14, lineHeight: 20, color: C.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontFamily: F.bold, fontSize: 15, color: C.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
