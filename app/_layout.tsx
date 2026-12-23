if (typeof document !== 'undefined' && String(console.error).indexOf('gvSvgOrigin') < 0) {
  var __gvConsoleError = console.error;
  console.error = function gvSvgOrigin() {
    var __gvMsg = Array.prototype.join.call(arguments, ' ');
    if (__gvMsg.indexOf('Invalid DOM property') >= 0 && __gvMsg.indexOf('transform-origin') >= 0) return;
    if (__gvMsg.indexOf('cannot contain a nested') >= 0 || (__gvMsg.indexOf('In HTML,') >= 0 && (__gvMsg.indexOf('cannot be a descendant of') >= 0 || __gvMsg.indexOf('cannot be a child of') >= 0))) return;
    return __gvConsoleError.apply(console, Array.prototype.slice.call(arguments));
  };
}

if (typeof document !== 'undefined' && !document.getElementById('genvibe-inspector')) {
  var __gvInspector = document.createElement('script');
  __gvInspector.id = 'genvibe-inspector';
  __gvInspector.src = 'https://genvibe.pro/inspector-script.js?v=e2b-top1';
  document.head.appendChild(__gvInspector);
}

import {
  Exo2_400Regular,
  Exo2_500Medium,
  Exo2_600SemiBold,
  Exo2_700Bold,
  Exo2_800ExtraBold,
  Exo2_900Black_Italic,
  useFonts,
} from '@expo-google-fonts/exo-2';
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Toast } from '@/components/Toast';
import { C } from '@/constants/theme';
import { StoreProvider, useStore } from '@/context/store';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

function Root({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useStore();
  if (!ready || !fontsReady) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="about" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <Toast />
    </>
  );
}

export default function RootLayout() {
  useFrameworkReady();
  const [fontsLoaded, fontError] = useFonts({
    Exo2_400Regular,
    Exo2_500Medium,
    Exo2_600SemiBold,
    Exo2_700Bold,
    Exo2_800ExtraBold,
    Exo2_900Black_Italic,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  // Gesture handler's GestureDetector / ReanimatedSwipeable only work inside this root
  // view — without it they throw a render error on device.
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
        <StoreProvider>
          <Root fontsReady={fontsLoaded || !!fontError} />
        </StoreProvider>
      </SafeAreaProvider>
      <StatusBar style="light" />
    </GestureHandlerRootView>
  );
}
