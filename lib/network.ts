import { Platform } from 'react-native';
import type { NetStats, ServerId, Severity } from './types';

export const SERVERS: { id: ServerId; name: string; url: string }[] = [
  { id: 'yandex', name: 'Яндекс', url: 'https://ya.ru/favicon.ico' },
  { id: 'google', name: 'Google', url: 'https://www.google.com/generate_204' },
  { id: 'cloudflare', name: 'Cloudflare', url: 'https://cp.cloudflare.com/generate_204' },
];

export const serverName = (id: ServerId) => SERVERS.find((s) => s.id === id)?.name ?? id;

/** Время одного HTTPS-запроса в мс или null, если запрос не прошёл. */
export async function pingOnce(serverId: ServerId, timeoutMs = 4000): Promise<number | null> {
  const server = SERVERS.find((s) => s.id === serverId) ?? SERVERS[0];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    await fetch(`${server.url}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
      // В браузере сторонние серверы не отдают CORS-заголовки, но время ответа измеряется.
      ...(Platform.OS === 'web' ? { mode: 'no-cors' as const } : null),
    });
    return Math.max(1, performance.now() - started);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function computeStats(serverId: ServerId, samples: (number | null)[]): NetStats {
  const ok = samples.filter((s): s is number => s != null);
  const sorted = [...ok].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length
    ? sorted.length % 2
      ? sorted[mid]
      : (sorted[mid - 1] + sorted[mid]) / 2
    : null;
  let jitter: number | null = null;
  if (ok.length > 1) {
    let sum = 0;
    for (let i = 1; i < ok.length; i++) sum += Math.abs(ok[i] - ok[i - 1]);
    jitter = sum / (ok.length - 1);
  }
  return {
    serverId,
    samples,
    median,
    avg: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null,
    min: sorted[0] ?? null,
    max: sorted[sorted.length - 1] ?? null,
    jitter,
    loss: samples.length ? ((samples.length - ok.length) / samples.length) * 100 : 0,
  };
}

/**
 * Серия запросов подряд. Первый «прогревочный» запрос не учитывается:
 * в нём есть установка соединения, а не только задержка.
 */
export async function runPingTest(
  serverId: ServerId,
  count: number,
  onSample?: (samples: (number | null)[]) => void,
  isCancelled?: () => boolean,
): Promise<NetStats | null> {
  await pingOnce(serverId);
  const samples: (number | null)[] = [];
  for (let i = 0; i < count; i++) {
    if (isCancelled?.()) return null;
    const value = await pingOnce(serverId);
    samples.push(value);
    onSample?.([...samples]);
    // Если сеть явно недоступна, не ждём всю серию.
    if (samples.length === 3 && samples.every((s) => s == null)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (isCancelled?.()) return null;
  return computeStats(serverId, samples);
}

export function rateNetwork(stats: NetStats): { label: string; severity: Severity; text: string } {
  if (stats.median == null) {
    return {
      label: 'Нет связи',
      severity: 'bad',
      text: 'Ни один запрос не прошёл. Проверьте подключение или выберите другой сервер.',
    };
  }
  const jitter = stats.jitter ?? 0;
  if (stats.loss > 5 || stats.median > 180 || jitter > 50) {
    return {
      label: 'Нестабильно',
      severity: 'bad',
      text: 'Высокая задержка, скачки или потери. В матче возможны рывки и запоздалые попадания.',
    };
  }
  if (stats.loss > 0 || stats.median > 90 || jitter > 20) {
    return {
      label: 'Терпимо',
      severity: 'warn',
      text: 'Играть можно, но задержка заметно колеблется. Встаньте ближе к роутеру и остановите загрузки.',
    };
  }
  return {
    label: 'Стабильно',
    severity: 'ok',
    text: 'Низкая и ровная задержка. Соединение подходит для соревновательной игры.',
  };
}
