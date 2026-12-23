import * as Battery from 'expo-battery';
import * as Device from 'expo-device';
import { Paths } from 'expo-file-system';
import { Dimensions, PixelRatio, Platform } from 'react-native';
import type { DeviceSnapshot } from './types';

async function safe<T>(fn: () => Promise<T> | T): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

const positive = (v: number | null | undefined) => (typeof v === 'number' && v > 0 ? v : null);

export async function readDevice(): Promise<DeviceSnapshot> {
  const web = Platform.OS === 'web';
  const screen = Dimensions.get('screen');
  const ratio = PixelRatio.get();

  const level = await safe(() => Battery.getBatteryLevelAsync());
  const state = await safe(() => Battery.getBatteryStateAsync());
  const lowPower = web ? null : await safe(() => Battery.isLowPowerModeEnabledAsync());
  const free = web ? null : await safe(() => Paths.availableDiskSpace);
  const total = web ? null : await safe(() => Paths.totalDiskSpace);
  const hasBattery = level != null && level >= 0;

  return {
    model: web ? 'Браузер (предпросмотр)' : Device.modelName ?? 'Неизвестная модель',
    manufacturer: web ? null : Device.manufacturer,
    os: [Device.osName, Device.osVersion].filter(Boolean).join(' ') || 'Нет данных',
    ramBytes: positive(Device.totalMemory),
    cpu: Device.supportedCpuArchitectures?.[0] ?? null,
    screenWidth: Math.round(screen.width * ratio),
    screenHeight: Math.round(screen.height * ratio),
    batteryLevel: hasBattery ? level : null,
    charging:
      !hasBattery || state == null || state === Battery.BatteryState.UNKNOWN
        ? null
        : state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL,
    lowPower,
    freeBytes: positive(free),
    totalBytes: positive(total),
  };
}
