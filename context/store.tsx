import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { getProfile } from '@/lib/profiles';
import type { NewSession, ProfileId, ServerId, Session, TargetFps } from '@/lib/types';

export interface Settings {
  profileId: ProfileId;
  targetFps: TargetFps;
  serverId: ServerId;
  haptics: boolean;
  checklist: string[];
}

const DEFAULTS: Settings = {
  profileId: 'balance',
  targetFps: 90,
  serverId: 'yandex',
  haptics: true,
  checklist: [],
};

const SETTINGS_KEY = 'dimix.settings.v1';
const HISTORY_KEY = 'dimix.history.v1';

interface Store {
  ready: boolean;
  settings: Settings;
  history: Session[];
  update: (patch: Partial<Settings>) => void;
  selectProfile: (id: ProfileId) => void;
  toggleCheck: (id: string) => void;
  addSession: (session: NewSession) => void;
  removeSession: (id: string) => void;
  clearHistory: () => void;
  tap: (kind?: 'light' | 'success') => void;
  toast: { id: number; text: string } | null;
  notify: (text: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [history, setHistory] = useState<Session[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, h] = await Promise.all([AsyncStorage.getItem(SETTINGS_KEY), AsyncStorage.getItem(HISTORY_KEY)]);
        if (s) setSettings({ ...DEFAULTS, ...JSON.parse(s) });
        if (h) setHistory(JSON.parse(h));
      } catch (e) {
        console.warn('Не удалось прочитать сохранённые данные', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)).catch(() => {});
  }, [ready, settings]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => {});
  }, [ready, history]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  const selectProfile = useCallback(
    (id: ProfileId) => setSettings((s) => ({ ...s, profileId: id, targetFps: getProfile(id).fps })),
    [],
  );

  const toggleCheck = useCallback(
    (id: string) =>
      setSettings((s) => ({
        ...s,
        checklist: s.checklist.includes(id) ? s.checklist.filter((c) => c !== id) : [...s.checklist, id],
      })),
    [],
  );

  const addSession = useCallback(
    (session: NewSession) => {
      const full = {
        ...session,
        id: `${Date.now()}-${Math.round(performance.now())}`,
        date: Date.now(),
        profileId: settings.profileId,
      } as Session;
      setHistory((h) => [full, ...h].slice(0, 100));
    },
    [settings.profileId],
  );

  const removeSession = useCallback((id: string) => setHistory((h) => h.filter((s) => s.id !== id)), []);
  const clearHistory = useCallback(() => setHistory([]), []);

  const tap = useCallback(
    (kind: 'light' | 'success' = 'light') => {
      if (!settings.haptics || Platform.OS === 'web') return;
      const run =
        kind === 'success'
          ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
          : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      run.catch(() => {});
    },
    [settings.haptics],
  );

  const [toast, setToast] = useState<Store['toast']>(null);
  const notify = useCallback((text: string) => setToast({ id: Date.now(), text }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(
    () => ({ ready, settings, history, update, selectProfile, toggleCheck, addSession, removeSession, clearHistory, tap, toast, notify }),
    [ready, settings, history, update, selectProfile, toggleCheck, addSession, removeSession, clearHistory, tap, toast, notify],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useStore вызывается вне StoreProvider');
  return ctx;
}
