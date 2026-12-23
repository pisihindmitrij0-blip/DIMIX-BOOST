import * as Network from 'expo-network';

export function useNetworkStatus() {
  const state = Network.useNetworkState();
  const connected = state.isConnected;
  const T = Network.NetworkStateType;
  let label = 'Определяется…';
  if (connected === false) label = 'Нет сети';
  else if (state.type === T.WIFI) label = 'Wi-Fi';
  else if (state.type === T.CELLULAR) label = 'Мобильная сеть';
  else if (state.type === T.ETHERNET) label = 'Кабель';
  else if (state.type === T.VPN) label = 'VPN';
  else if (connected) label = 'Подключено';
  return { connected, label };
}
