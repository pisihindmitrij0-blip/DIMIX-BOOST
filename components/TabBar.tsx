import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import { BarChart3, Home, Rocket, SlidersHorizontal, type LucideIcon } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '@/constants/theme';
import { useStore } from '@/context/store';

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ITEMS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Главная', icon: Home },
  stats: { label: 'Статистика', icon: BarChart3 },
  boost: { label: 'Ускорение', icon: Rocket },
  settings: { label: 'Настройки', icon: SlidersHorizontal },
};

export function TabBar({ state, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  const { tap } = useStore();
  return (
    <View style={[s.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <LinearGradient colors={['#1A1014', '#0E0D11']} style={s.bar}>
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          const Icon = item.icon;
          const color = focused ? C.red : C.text3;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: focused }}
              style={s.item}
              onPress={() => {
                tap();
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
            >
              <Icon size={24} color={color} strokeWidth={focused ? 2.6 : 2} />
              <Text style={[s.label, { color }]} numberOfLines={1} adjustsFontSizeToFit>
                {item.label}
              </Text>
              <View style={[s.mark, focused && s.markOn]} />
            </Pressable>
          );
        })}
      </LinearGradient>
    </View>
  );
}

const s = StyleSheet.create({
  outer: { backgroundColor: C.bg, paddingHorizontal: 12, paddingTop: 8 },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.lineRed,
    boxShadow: '0 0 18px rgba(255,42,53,0.25)',
    paddingTop: 10,
  },
  item: { flex: 1, alignItems: 'center', gap: 4, minHeight: 60 },
  label: { fontFamily: F.semi, fontSize: 12, paddingHorizontal: 2 },
  mark: { width: 44, height: 3, borderRadius: 2, marginTop: 2 },
  markOn: { backgroundColor: C.red, boxShadow: '0 0 10px rgba(255,42,53,0.9)' },
});
