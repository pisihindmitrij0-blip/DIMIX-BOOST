import { useLocalSearchParams, useRouter } from 'expo-router';
import { FpsPanel } from '@/components/FpsPanel';
import { HistoryPanel } from '@/components/HistoryPanel';
import { NetworkPanel } from '@/components/NetworkPanel';
import { Heading, Screen, Segmented, useWide } from '@/components/ui';
import { useStore } from '@/context/store';

type View = 'fps' | 'net' | 'history';

const TITLES: Record<View, { title: string; sub: string }> = {
  fps: { title: 'Монитор FPS', sub: 'Частота и ровность кадров' },
  net: { title: 'Сеть', sub: 'Реальная задержка запросов' },
  history: { title: 'История', sub: 'Проверки, даты и профили' },
};

export default function StatsScreen() {
  const router = useRouter();
  const wide = useWide();
  const { tap } = useStore();
  const params = useLocalSearchParams<{ view?: View }>();
  const view: View = params.view && params.view in TITLES ? params.view : 'fps';

  return (
    <Screen maxWidth={wide ? 1120 : 640}>
      <Heading {...TITLES[view]} />
      <Segmented<View>
        value={view}
        onChange={(v) => {
          tap();
          router.setParams({ view: v });
        }}
        options={[
          { value: 'fps', label: 'Монитор FPS' },
          { value: 'net', label: 'Сеть' },
          { value: 'history', label: 'История' },
        ]}
      />
      {view === 'fps' ? <FpsPanel /> : view === 'net' ? <NetworkPanel /> : <HistoryPanel />}
    </Screen>
  );
}
