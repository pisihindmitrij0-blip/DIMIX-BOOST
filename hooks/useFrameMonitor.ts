import { useCallback, useEffect, useRef } from 'react';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { FpsStats, TargetFps } from '@/lib/types';

const WINDOW_MS = 500;

/**
 * Считает реальные интервалы между кадрами интерфейса этого приложения
 * (на потоке отрисовки) и отдаёт их пачками два раза в секунду.
 */
export function useFrameMonitor(active: boolean, onWindow: (frameTimes: number[]) => void) {
  const handler = useRef(onWindow);
  handler.current = onWindow;
  const emit = useCallback((times: number[]) => handler.current(times), []);

  const buffer = useSharedValue<number[]>([]);
  const elapsed = useSharedValue(0);

  const frame = useFrameCallback((info) => {
    'worklet';
    const dt = info.timeSincePreviousFrame;
    if (dt == null || dt <= 0 || dt > 1000) return;
    const next = buffer.value.slice();
    next.push(dt);
    buffer.value = next;
    elapsed.value += dt;
    if (elapsed.value >= WINDOW_MS) {
      scheduleOnRN(emit, next);
      buffer.value = [];
      elapsed.value = 0;
    }
  }, false);

  useEffect(() => {
    buffer.value = [];
    elapsed.value = 0;
    frame.setActive(active);
    return () => frame.setActive(false);
  }, [active, frame, buffer, elapsed]);
}

export const windowFps = (times: number[]) => {
  const total = times.reduce((a, b) => a + b, 0);
  return total ? (times.length / total) * 1000 : 0;
};

export function summarizeFrames(times: number[], series: number[], target: TargetFps): FpsStats {
  const total = times.reduce((a, b) => a + b, 0);
  const sorted = [...times].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 16.7;
  // Рывок — кадр, который длился в полтора раза дольше обычного.
  const jank = times.filter((t) => t > median * 1.5).length;
  const worstCount = Math.max(1, Math.round(times.length * 0.01));
  const worst = sorted.slice(-worstCount);
  const worstAvg = worst.reduce((a, b) => a + b, 0) / (worst.length || 1);
  return {
    target,
    avg: total ? (times.length / total) * 1000 : 0,
    min: series.length ? Math.min(...series) : 0,
    max: series.length ? Math.max(...series) : 0,
    low1: worstAvg ? 1000 / worstAvg : 0,
    stability: times.length ? (1 - jank / times.length) * 100 : 0,
    jank,
    frames: times.length,
    durationSec: total / 1000,
    series,
  };
}
