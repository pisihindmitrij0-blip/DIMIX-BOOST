import { Linking, Platform } from 'react-native';
import type { SystemAction } from './types';

const INTENTS: Record<SystemAction, string> = {
  wifi: 'android.settings.WIFI_SETTINGS',
  battery: 'android.settings.BATTERY_SAVER_SETTINGS',
  storage: 'android.settings.INTERNAL_STORAGE_SETTINGS',
  dnd: 'android.settings.ZEN_MODE_PRIORITY_SETTINGS',
  display: 'android.settings.DISPLAY_SETTINGS',
  apps: 'android.settings.APPLICATION_SETTINGS',
};

export const ACTION_LABELS: Record<SystemAction, string> = {
  wifi: 'Настройки Wi-Fi',
  battery: 'Настройки батареи',
  storage: 'Настройки памяти',
  dnd: '«Не беспокоить»',
  display: 'Настройки экрана',
  apps: 'Приложения',
};

/** Открывает системный раздел. Возвращает текст подсказки, если открыть нельзя. */
export async function openSystemSetting(action: SystemAction): Promise<string | null> {
  if (Platform.OS !== 'android') {
    return 'Системные настройки открываются из приложения только на Android и Huawei.';
  }
  try {
    await Linking.sendIntent(INTENTS[action]);
    return null;
  } catch {
    try {
      await Linking.sendIntent('android.settings.SETTINGS');
      return null;
    } catch {
      return 'Не удалось открыть настройки. Откройте их вручную.';
    }
  }
}
