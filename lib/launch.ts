import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

const STANDOFF_PACKAGE = 'com.axlebolt.standoff2';

/** Открывает установленную игру. Возвращает текст подсказки, если не получилось. */
export function launchStandoff(): string | null {
  if (Platform.OS !== 'android') {
    return 'Запуск игры работает на Android и Huawei. Здесь откройте Standoff 2 вручную.';
  }
  try {
    IntentLauncher.openApplication(STANDOFF_PACKAGE);
    return null;
  } catch {
    return 'Не удалось запустить Standoff 2. Проверьте, что игра установлена, или откройте её с рабочего стола.';
  }
}
