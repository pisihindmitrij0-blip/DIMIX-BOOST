export type ProfileId = 'stability' | 'performance' | 'balance';
export type TargetFps = 60 | 90 | 120;
export type ServerId = 'yandex' | 'google' | 'cloudflare';
export type Severity = 'ok' | 'warn' | 'bad' | 'info';
export type SystemAction = 'wifi' | 'battery' | 'storage' | 'dnd' | 'display' | 'apps';

export interface NetStats {
  serverId: ServerId;
  /** Задержка каждого запроса в мс; null — запрос не прошёл. */
  samples: (number | null)[];
  median: number | null;
  avg: number | null;
  min: number | null;
  max: number | null;
  jitter: number | null;
  /** Доля неудачных запросов, 0–100. */
  loss: number;
}

export interface FpsStats {
  target: TargetFps;
  avg: number;
  min: number;
  max: number;
  low1: number;
  stability: number;
  jank: number;
  frames: number;
  durationSec: number;
  series: number[];
}

export interface DeviceSnapshot {
  model: string;
  manufacturer: string | null;
  os: string;
  ramBytes: number | null;
  cpu: string | null;
  screenWidth: number;
  screenHeight: number;
  batteryLevel: number | null;
  charging: boolean | null;
  lowPower: boolean | null;
  freeBytes: number | null;
  totalBytes: number | null;
}

export interface CheckResult {
  id: 'device' | 'storage' | 'battery' | 'network' | 'frames';
  label: string;
  value: string;
  severity: Severity;
  /** null — показатель недоступен и не участвует в оценке. */
  points: number | null;
  max: number;
}

export interface Advice {
  id: string;
  severity: Severity;
  title: string;
  text: string;
  action?: SystemAction;
}

interface BaseSession {
  id: string;
  date: number;
  profileId: ProfileId;
}

export type Session =
  | (BaseSession & { kind: 'check'; score: number; checks: CheckResult[]; advice: Advice[]; net: NetStats | null })
  | (BaseSession & { kind: 'network'; net: NetStats })
  | (BaseSession & { kind: 'fps'; fps: FpsStats });

export type NewSession = Session extends infer S
  ? S extends Session
    ? Omit<S, 'id' | 'date' | 'profileId'>
    : never
  : never;
