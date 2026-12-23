import { Tabs } from 'expo-router';
import { TabBar } from '@/components/TabBar';
import { C } from '@/constants/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="stats" />
      <Tabs.Screen name="boost" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
