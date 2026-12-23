import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Check,
  ChevronRight,
  Cpu,
  HardDrive,
  Minus,
  Play,
  RefreshCw,
  Rocket,
  Settings,
  Smartphone,
  Thermometer,
  TriangleAlert,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Gauge } from '@/components/Gauge';
import { HeroCard } from '@/components/HeroCard';
import { Button, Card, Heading, Screen, Toggle, useWide } from '@/components/ui';
import { WaveChart } from '@/components/WaveChart';
import { Wordmark } from '@/components/Wordmark';
import { C, F, severityColor } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { readDevice } from '@/lib/device';
import { scoreVerdict } from '@/lib/diagnostics';
import { formatDate, formatGb } from '@/lib/format';
import { launchStandoff } from '@/lib/launch';
import { computeStats, rateNetwork, runPingTest, serverName } from '@/lib/network';
import { getProfile } from '@/lib/profiles';
import { summarize } from '@/lib/summary';
import type { CheckResult, DeviceSnapshot, Severity } from '@/lib/types';

const SOLDIER =
  'https://images.unsplash.com/photo-1700774607019-dfa5907a26fd?auto=format&fit=crop&w=600&q=75';

export default function HomeScreen() {
  const router = useRouter();
  const wide = useWide();
  const { settings, history, selectProfile, notify, tap } = useStore();
  const network = useNetworkStatus();
  const profile = getProfile(settings.profileId);

  const [device, setDevice] = useState<DeviceSnapshot | null>(null);
  const [samples, setSamples] = useState<(number | null)[]>([]);
  const [pinging, setPinging] = useState(false);
  const [heroWidth, setHeroWidth] = useState(340);
  const run = useRef(0);

  const measure = useCallback(async () => {
    const id = ++run.current;
    setPinging(true);
    await runPingTest(settings.serverId, 8, (s) => run.current === id && setSamples(s), () => run.current !== id);
    if (run.current === id) setPinging(false);
  }, [settings.serverId]);

  useFocusEffect(
    useCallback(() => {
      readDevice().then(setDevice);
      measure();
      return () => {
        run.current++;
        setPinging(false);
      };
    }, [measure]),
  );

  const lastCheck = history.find((s) => s.kind === 'check');
  const lastFps = history.find((s) => s.kind === 'fps');
  const last = history[0];
  const score = lastCheck?.kind === 'check' ? lastCheck.score : null;
  const checks = lastCheck?.kind === 'check' ? lastCheck.checks : null;

  const verdict = score == null ? null : scoreVerdict(score);
  const title = !verdict
    ? 'Проверьте устройство'
    : verdict.severity === 'ok'
      ? 'Готов к игре!'
      : verdict.severity === 'warn'
        ? 'Почти готов'
        : 'Нужна подготовка';
  const subtitle = !verdict
    ? 'Запустите первую проверку'
    : verdict.severity === 'ok'
      ? 'Устройство прошло проверку'
      : 'Откройте советы в отчёте';

  const line = (id: CheckResult['id'], texts: Record<Severity | 'none', string>) => {
    const sev = checks?.find((c) => c.id === id)?.severity;
    return { severity: sev, text: texts[sev ?? 'none'] };
  };
  const lines = [
    line('frames', { ok: 'Производительность в норме', warn: 'Есть просадки кадров', bad: 'Кадры нестабильны', info: 'Кадры: нет данных', none: 'Производительность не проверена' }),
    line('network', { ok: 'Пинг стабилен', warn: 'Пинг колеблется', bad: 'Проблемы с сетью', info: 'Сеть: нет данных', none: 'Пинг не проверен' }),
    line('storage', { ok: 'Памяти достаточно', warn: 'Памяти маловато', bad: 'Мало памяти', info: 'Память: нет данных', none: 'Память не проверена' }),
  ];

  const ping = computeStats(settings.serverId, samples);
  const rating = samples.length ? rateNetwork(ping) : null;
  const gaugeSize = Math.min(188, Math.max(128, heroWidth * 0.43));

  const hero = (
    <View onLayout={(e) => setHeroWidth(e.nativeEvent.layout.width)}>
      <HeroCard>
        <View style={s.heroRow}>
          <View style={{ flex: 1, gap: 12 }}>
            <View style={s.titleRow}>
              <View style={s.titleBar} />
              <Text style={s.heroTitle}>{title}</Text>
            </View>
            <View style={s.titleRow}>
              <View style={s.titleBar} />
              <Text style={s.heroSub}>{subtitle}</Text>
            </View>
            <View style={s.divider} />
            {lines.map((l, i) => {
              const Icon = !l.severity || l.severity === 'info' ? Minus : l.severity === 'ok' ? Check : l.severity === 'warn' ? TriangleAlert : X;
              return (
                <View key={i} style={s.checkRow}>
                  <View style={[s.checkDot, !l.severity && s.checkDotIdle]}>
                    <Icon size={14} color="#FFFFFF" strokeWidth={3} />
                  </View>
                  <Text style={s.checkText}>{l.text}</Text>
                </View>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Открыть проверку устройства"
            onPress={() => router.push('/boost')}
          >
            <Gauge size={gaugeSize} value={(score ?? 0) / 100}>
              <Text style={[s.score, { fontSize: gaugeSize * 0.27 }]}>
                {score ?? '—'}
                {score != null ? <Text style={s.percent}>%</Text> : null}
              </Text>
              <Text style={s.scoreLabel}>Готовность</Text>
            </Gauge>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Повторить замер задержки" onPress={measure} disabled={pinging}>
          <View style={s.waveHead}>
            <Text style={s.waveText}>
              Задержка до «{serverName(settings.serverId)}»: {ping.median == null ? (pinging ? 'замер…' : 'нет ответа') : `${Math.round(ping.median)} мс`}
            </Text>
            <RefreshCw size={14} color={pinging ? C.red : C.text3} />
          </View>
          <WaveChart data={samples.filter((v): v is number => v != null)} height={60} />
        </Pressable>
      </HeroCard>
    </View>
  );

  const actions = (
    <>
      {hero}
      <Button
        big
        icon={Rocket}
        label="НАЧАТЬ ОПТИМИЗАЦИЮ"
        onPress={() => {
          tap();
          router.push({ pathname: '/boost', params: { run: String(Date.now()) } });
        }}
      />

      <View style={s.game}>
        <Image source={{ uri: SOLDIER }} style={s.gameImage} resizeMode="cover" accessibilityLabel="Боец в тактической маске" />
        <LinearGradient colors={['rgba(190,8,20,0.45)', 'rgba(60,0,6,0.2)']} style={s.gameImage} />
        <LinearGradient
          colors={['transparent', 'rgba(16,14,18,0.85)', '#100E12']}
          locations={[0, 0.7, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={s.gameImage}
        />
        <View style={s.gameBody}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Настройки Standoff 2"
            onPress={() => router.push('/settings')}
            style={{ gap: 6 }}
          >
            <View style={s.between}>
              <Text style={s.gameTitle}>Standoff 2</Text>
              <ChevronRight size={24} color={C.red} />
            </View>
            <Text style={s.gameSub}>Настройки для профиля «{profile.name.toLowerCase()}»</Text>
          </Pressable>
          <Button
            label="Запустить игру"
            icon={Play}
            onPress={() => {
              tap();
              const message = launchStandoff();
              if (message) notify(message);
            }}
          />
        </View>
      </View>

      <View style={s.tiles}>
        <Card style={s.tile}>
          <IconBox icon={Cpu} />
          <View style={{ flex: 1 }}>
            <Text style={s.tileTitle}>Максимум FPS</Text>
            <View style={s.tileRow}>
              <Text style={s.tileValue}>{settings.targetFps} FPS</Text>
              <View style={{ transform: [{ scale: 0.82 }], marginRight: -4 }}>
                <Toggle
                  label="Максимум FPS"
                  value={settings.profileId === 'performance'}
                  onChange={(on) => {
                    tap();
                    selectProfile(on ? 'performance' : 'balance');
                    notify(on ? 'Выбран профиль «Производительность». Выставьте 120 FPS в настройках игры.' : 'Выбран профиль «Баланс».');
                  }}
                />
              </View>
            </View>
          </View>
          <View style={s.tileMark} />
        </Card>
        <Pressable
          style={{ flex: 1 }}
          accessibilityRole="button"
          accessibilityLabel="Контроль нагрева"
          onPress={() => router.push('/settings')}
        >
          <Card style={[s.tile, { flex: 1 }]}>
            <IconBox icon={Thermometer} />
            <View style={{ flex: 1 }}>
              <Text style={s.tileTitle}>Контроль нагрева</Text>
              <View style={s.tileRow}>
                <Text style={s.tileValue}>
                  {profile.meters.heat <= 2 ? 'Низкий' : profile.meters.heat === 3 ? 'Средний' : 'Высокий'}
                </Text>
                <ChevronRight size={18} color={C.red} />
              </View>
            </View>
          </Card>
        </Pressable>
      </View>
    </>
  );

  const info = (
    <>
      <Heading title="Статус устройства" />
      <Card style={{ gap: 4 }}>
        <InfoRow icon={Smartphone} label="Устройство" value={device?.model ?? '…'} />
        <InfoRow icon={Cpu} label="Система и ОЗУ" value={device ? `${device.os}${device.ramBytes ? ` · ${formatGb(device.ramBytes)}` : ''}` : '…'} />
        <InfoRow
          icon={Wifi}
          label="Интернет"
          value={`${network.label}${rating ? ` · ${rating.label.toLowerCase()}` : ''}`}
          color={network.connected === false ? C.bad : rating ? severityColor[rating.severity] : undefined}
        />
        <InfoRow
          icon={HardDrive}
          label="Батарея и память"
          value={
            device
              ? `${device.batteryLevel == null ? 'заряд неизвестен' : `${Math.round(device.batteryLevel * 100)} %`} · ${device.freeBytes == null ? 'память неизвестна' : `${formatGb(device.freeBytes)} свободно`}`
              : '…'
          }
        />
        <InfoRow
          icon={Rocket}
          label="Производительность"
          value={
            lastFps?.kind === 'fps'
              ? `${Math.round(lastFps.fps.avg)} кадр/с в приложении · ${device ? `${device.screenWidth}×${device.screenHeight}` : ''}`
              : `Экран ${device ? `${device.screenWidth}×${device.screenHeight}` : '…'} · кадры не замерены`
          }
          onPress={() => router.push({ pathname: '/stats', params: { view: 'fps' } })}
        />
      </Card>

      <Heading title="Последняя сессия" />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Открыть историю"
        onPress={() => router.push({ pathname: '/stats', params: { view: 'history' } })}
      >
        <Card style={s.lastCard}>
          {last ? (
            <>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.lastTitle}>{summarize(last).title}</Text>
                <Text style={s.lastSub}>{formatDate(last.date)}</Text>
                <Text style={s.lastSub}>
                  {summarize(last).detail} · профиль «{getProfile(last.profileId).name.toLowerCase()}»
                </Text>
              </View>
              <Text style={[s.lastValue, { color: severityColor[summarize(last).severity] }]}>{summarize(last).value}</Text>
            </>
          ) : (
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.lastTitle}>Сессий пока нет</Text>
              <Text style={s.lastSub}>Первая проверка появится здесь и сохранится на устройстве.</Text>
            </View>
          )}
          <ChevronRight size={20} color={C.red} />
        </Card>
      </Pressable>
    </>
  );

  return (
    <Screen maxWidth={wide ? 1120 : 640}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Wordmark size={36} />
          <Text style={s.tagline}>Диагностика и подготовка{'\n'}для Standoff 2</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Информация и настройки приложения"
          onPress={() => router.push('/about')}
          style={s.gear}
        >
          <Svg width={52} height={52} style={StyleSheet.absoluteFill}>
            <Path d="M15 2H37L50 15V37L37 50H15L2 37V15Z" fill="#17090C" stroke={C.lineRed} strokeWidth={1.5} />
          </Svg>
          <View>
            <Settings size={24} color="#FFFFFF" />
          </View>
        </Pressable>
      </View>

      {wide ? (
        <View style={s.columns}>
          <View style={{ flex: 1.15, gap: 16 }}>{actions}</View>
          <View style={{ flex: 1, gap: 16 }}>{info}</View>
        </View>
      ) : (
        <>
          {actions}
          {info}
        </>
      )}
    </Screen>
  );
}

function IconBox({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <View style={s.iconBox}>
      <Icon size={24} color={C.red} />
    </View>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  color,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  color?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={s.infoRow}
    >
      <Icon size={18} color={C.red} />
      <View style={{ flex: 1 }}>
        <Text style={s.infoLabel}>{label}</Text>
        <Text style={[s.infoValue, color ? { color } : null]}>{value}</Text>
      </View>
      {onPress ? <ChevronRight size={18} color={C.text3} /> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tagline: { fontFamily: F.med, fontSize: 15, lineHeight: 21, color: C.text2 },
  gear: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  columns: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  heroRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  titleRow: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  titleBar: { width: 3, borderRadius: 2, backgroundColor: C.red },
  heroTitle: { flex: 1, fontFamily: F.bold, fontSize: 21, lineHeight: 26, color: C.text },
  heroSub: { flex: 1, fontFamily: F.reg, fontSize: 14, lineHeight: 19, color: C.text2 },
  divider: { height: 1, backgroundColor: C.line },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: C.redDeep,
    borderWidth: 1,
    borderColor: C.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDotIdle: { backgroundColor: '#24242B', borderColor: '#3A3A43' },
  checkText: { flex: 1, fontFamily: F.med, fontSize: 13, lineHeight: 17, color: C.text },
  score: { fontFamily: F.black, color: C.text },
  percent: { fontSize: 20, fontFamily: F.bold },
  scoreLabel: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  waveHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  waveText: { fontFamily: F.mono, fontSize: 12, color: C.text3, flex: 1 },
  game: {
    minHeight: 200,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: '#100E12',
    overflow: 'hidden',
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  gameImage: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '48%', height: '100%' },
  gameBody: { width: '62%', paddingVertical: 16, paddingHorizontal: 12, justifyContent: 'space-between', gap: 14 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  gameTitle: { fontFamily: F.bold, fontSize: 24, color: C.text },
  gameSub: { fontFamily: F.reg, fontSize: 14, lineHeight: 19, color: C.text2 },
  tiles: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 18 },
  iconBox: {
    width: 40,
    height: 52,
    borderRadius: 12,
    backgroundColor: C.redSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: { fontFamily: F.bold, fontSize: 14, lineHeight: 18, color: C.text, minHeight: 36 },
  tileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileValue: { fontFamily: F.bold, fontSize: 14, color: C.red },
  tileMark: { position: 'absolute', bottom: -1, left: 18, width: 44, height: 2, backgroundColor: C.red },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  infoLabel: { fontFamily: F.med, fontSize: 12, color: C.text3 },
  infoValue: { fontFamily: F.semi, fontSize: 14, lineHeight: 20, color: C.text },
  lastCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lastTitle: { fontFamily: F.bold, fontSize: 16, color: C.text },
  lastSub: { fontFamily: F.reg, fontSize: 13, lineHeight: 18, color: C.text2 },
  lastValue: { fontFamily: F.monoBold, fontSize: 20 },
});
