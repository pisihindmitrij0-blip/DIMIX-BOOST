import { formatGb } from './format';
import { rateNetwork, serverName } from './network';
import { getProfile } from './profiles';
import type { Advice, CheckResult, DeviceSnapshot, NetStats, ProfileId, Severity, TargetFps } from './types';

export interface FrameSample {
  fps: number;
  stability: number;
}

const ratio = (points: number, max: number): Severity => (points / max >= 0.8 ? 'ok' : points / max >= 0.5 ? 'warn' : 'bad');

export function checkDevice(d: DeviceSnapshot): CheckResult {
  const ram = d.ramBytes ? ` · ОЗУ ${formatGb(d.ramBytes)}` : '';
  return { id: 'device', label: 'Характеристики', value: `${d.model}${ram}`, severity: 'info', points: null, max: 0 };
}

export function checkStorage(d: DeviceSnapshot): CheckResult {
  const base = { id: 'storage' as const, label: 'Свободная память', max: 15 };
  if (d.freeBytes == null) return { ...base, value: 'Нет данных', severity: 'info', points: null };
  const gb = d.freeBytes / 1024 ** 3;
  const points = gb >= 5 ? 15 : gb >= 2 ? 9 : 3;
  return { ...base, value: `${formatGb(d.freeBytes)} свободно`, severity: ratio(points, 15), points };
}

export function checkBattery(d: DeviceSnapshot): CheckResult {
  const base = { id: 'battery' as const, label: 'Батарея', max: 20 };
  if (d.batteryLevel == null) return { ...base, value: 'Нет данных', severity: 'info', points: null };
  const pct = Math.round(d.batteryLevel * 100);
  let points = pct >= 40 || d.charging ? 20 : pct >= 20 ? 12 : 5;
  if (d.lowPower) points = Math.max(0, points - 12);
  const extra = d.lowPower ? ' · энергосбережение включено' : d.charging ? ' · заряжается' : '';
  return { ...base, value: `${pct} %${extra}`, severity: ratio(points, 20), points };
}

export function checkNetwork(net: NetStats): CheckResult {
  const base = { id: 'network' as const, label: 'Соединение', max: 40 };
  if (net.median == null) return { ...base, value: 'Нет связи', severity: 'bad', points: 0 };
  const m = net.median;
  let points = m < 60 ? 40 : m < 100 ? 32 : m < 150 ? 22 : m < 250 ? 12 : 5;
  const jitter = net.jitter ?? 0;
  points -= jitter > 30 ? 8 : jitter > 15 ? 4 : 0;
  points -= Math.round(net.loss * 0.5);
  points = Math.max(0, points);
  return {
    ...base,
    value: `${Math.round(m)} мс · разброс ${Math.round(jitter)} мс`,
    severity: rateNetwork(net).severity,
    points,
  };
}

export function checkFrames(f: FrameSample | null): CheckResult {
  const base = { id: 'frames' as const, label: 'Плавность интерфейса', max: 25 };
  if (!f) return { ...base, value: 'Нет данных', severity: 'info', points: null };
  const points = Math.round((25 * f.stability) / 100);
  return {
    ...base,
    value: `${Math.round(f.fps)} кадр/с · ровность ${Math.round(f.stability)} %`,
    severity: ratio(points, 25),
    points,
  };
}

export function computeScore(checks: CheckResult[]): number {
  const counted = checks.filter((c) => c.points != null);
  const max = counted.reduce((s, c) => s + c.max, 0);
  if (!max) return 0;
  return Math.round((counted.reduce((s, c) => s + (c.points ?? 0), 0) / max) * 100);
}

export function scoreVerdict(score: number): { label: string; severity: Severity } {
  if (score >= 80) return { label: 'Готово к игре', severity: 'ok' };
  if (score >= 55) return { label: 'Есть что улучшить', severity: 'warn' };
  return { label: 'Нужна подготовка', severity: 'bad' };
}

export function buildAdvice(
  d: DeviceSnapshot,
  net: NetStats,
  frames: FrameSample | null,
  profileId: ProfileId,
  target: TargetFps,
): Advice[] {
  const list: Advice[] = [];
  const profile = getProfile(profileId);

  if (net.median == null) {
    list.push({ id: 'offline', severity: 'bad', title: 'Нет доступа к интернету', text: `Сервер «${serverName(net.serverId)}» не ответил. Проверьте Wi-Fi или мобильную сеть.`, action: 'wifi' });
  } else {
    const rating = rateNetwork(net);
    if (rating.severity !== 'ok') {
      list.push({ id: 'net', severity: rating.severity, title: 'Выровняйте соединение', text: rating.text, action: 'wifi' });
    }
  }
  if (d.lowPower) {
    list.push({ id: 'saver', severity: 'bad', title: 'Выключите энергосбережение', text: 'Режим ограничивает процессор и частоту экрана.', action: 'battery' });
  }
  if (d.batteryLevel != null && d.batteryLevel < 0.3 && !d.charging) {
    list.push({ id: 'charge', severity: 'warn', title: 'Зарядите устройство', text: `Заряд ${Math.round(d.batteryLevel * 100)} %. Система может начать экономить энергию прямо в матче.`, action: 'battery' });
  }
  if (d.freeBytes != null && d.freeBytes < 5 * 1024 ** 3) {
    list.push({ id: 'space', severity: d.freeBytes < 2 * 1024 ** 3 ? 'bad' : 'warn', title: 'Освободите память', text: `Свободно ${formatGb(d.freeBytes)}. Для обновлений и кэша игры лучше держать от 5 ГБ.`, action: 'storage' });
  }
  if (d.ramBytes != null && d.ramBytes < 7 * 1024 ** 3) {
    list.push({ id: 'ram', severity: 'info', title: 'Закройте фоновые приложения', text: `Установлено ${formatGb(d.ramBytes)} ОЗУ. Браузер и соцсети в фоне отнимают её у игры.`, action: 'apps' });
  }
  if (frames && frames.fps < target * 0.9) {
    list.push({ id: 'hz', severity: 'info', title: `Проверьте частоту экрана`, text: `Приложение отрисовывает ${Math.round(frames.fps)} кадр/с при цели ${target}. Возможно, в настройках экрана выбрана обычная частота или система ограничивает приложение.`, action: 'display' });
  }
  if (frames && frames.stability < 85) {
    list.push({ id: 'jank', severity: 'warn', title: 'Есть просадки кадров', text: 'Во время замера интерфейс подтормаживал. Перезапустите устройство перед серией матчей.', action: 'apps' });
  }
  list.push({ id: 'profile', severity: 'info', title: `Профиль «${profile.name}»`, text: `Выставьте в игре: графика — ${profile.graphics[0].value.toLowerCase()}, лимит — ${profile.fps} FPS, тени — ${profile.graphics[2].value.toLowerCase()}.` });
  list.push({ id: 'dnd', severity: 'info', title: 'Отключите уведомления', text: 'Режим «Не беспокоить» уберёт всплывающие окна во время матча.', action: 'dnd' });
  return list;
}
