import { useRouter } from 'expo-router';
import { BatteryMedium, Check, Gauge as GaugeIcon, Info, Scale, ShieldCheck, Thermometer, Zap } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Heading, Note, Screen, Segmented, useWide } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { useStore } from '@/context/store';
import { CHECKLIST, getProfile, PROFILES } from '@/lib/profiles';
import type { ProfileId, TargetFps } from '@/lib/types';

const ICONS: Record<ProfileId, typeof Zap> = { stability: ShieldCheck, performance: Zap, balance: Scale };
const ORDER: ProfileId[] = ['stability', 'performance', 'balance'];

export default function SettingsScreen() {
  const router = useRouter();
  const wide = useWide();
  const { settings, update, selectProfile, toggleCheck, notify, tap } = useStore();
  const profile = getProfile(settings.profileId);
  const doneCount = CHECKLIST.filter((c) => settings.checklist.includes(c.id)).length;

  const profiles = (
    <>
      {ORDER.map((id) => {
        const p = PROFILES.find((x) => x.id === id)!;
        const on = id === settings.profileId;
        const Icon = ICONS[id];
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={p.name}
            accessibilityState={{ checked: on }}
            aria-checked={on}
            onPress={() => {
              tap();
              selectProfile(id);
              notify(`Профиль «${p.name.toLowerCase()}» сохранён.`);
            }}
          >
            <Card glow={on} style={s.profile}>
              <View style={[s.iconBox, on && { backgroundColor: C.red }]}>
                <Icon size={24} color={on ? '#FFFFFF' : C.red} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.profileName} numberOfLines={1} adjustsFontSizeToFit>
                  {p.name}
                </Text>
                <Text style={s.sub}>{p.tagline}</Text>
              </View>
              <View style={[s.radio, on && s.radioOn]}>{on ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}</View>
            </Card>
          </Pressable>
        );
      })}

      <Heading title="Чек-лист перед матчем" sub={`Выполнено ${doneCount} из ${CHECKLIST.length}`} />
      <Card style={{ gap: 4 }}>
        <View style={s.progress}>
          <View style={[s.progressFill, { width: `${(doneCount / CHECKLIST.length) * 100}%` }]} />
        </View>
        {CHECKLIST.map((c) => {
          const on = settings.checklist.includes(c.id);
          return (
            <Pressable
              key={c.id}
              accessibilityRole="checkbox"
              accessibilityLabel={c.title}
              accessibilityState={{ checked: on }}
              aria-checked={on}
              onPress={() => {
                tap();
                toggleCheck(c.id);
              }}
              style={s.checkRow}
            >
              <View style={[s.box, on && s.radioOn]}>{on ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text style={[s.checkTitle, on && { color: C.text3, textDecorationLine: 'line-through' }]}>{c.title}</Text>
                <Text style={s.sub}>{c.hint}</Text>
              </View>
            </Pressable>
          );
        })}
        {doneCount > 0 ? (
          <Button variant="ghost" label="Сбросить отметки" onPress={() => update({ checklist: [] })} />
        ) : null}
      </Card>
    </>
  );

  const advice = (
    <>
      <Heading title={`Рекомендации: ${profile.name.toLowerCase()}`} sub="Выставьте эти значения в самой игре" />
      <Card style={{ gap: 14 }}>
        <Meter label="Плавность" value={profile.meters.smooth} />
        <Meter label="Нагрев" value={profile.meters.heat} />
        <Meter label="Расход батареи" value={profile.meters.power} />
      </Card>

      <Card style={{ gap: 12 }}>
        <Title icon={GaugeIcon} text="Графика и FPS" />
        {profile.graphics.map((g) => (
          <View key={g.label} style={s.row}>
            <Text style={s.key}>{g.label}</Text>
            <Text style={s.val}>{g.value}</Text>
          </View>
        ))}
        <Text style={s.key}>Ваша целевая частота для замеров</Text>
        <Segmented<TargetFps>
          value={settings.targetFps}
          onChange={(v) => {
            tap();
            update({ targetFps: v });
          }}
          options={[
            { value: 60, label: '60 FPS' },
            { value: 90, label: '90 FPS' },
            { value: 120, label: '120 FPS' },
          ]}
        />
        <Note>Названия пунктов и доступные значения в вашей версии Standoff 2 могут отличаться.</Note>
      </Card>

      <Card style={{ gap: 10 }}>
        <Title icon={Thermometer} text="Нагрев" />
        {profile.heat.map((t) => (
          <Bullet key={t} text={t} />
        ))}
      </Card>

      <Card style={{ gap: 10 }}>
        <Title icon={BatteryMedium} text="Энергопотребление" />
        {profile.power.map((t) => (
          <Bullet key={t} text={t} />
        ))}
      </Card>

      <Button variant="ghost" icon={Info} label="О приложении и DIMIX LABS" onPress={() => router.push('/about')} />
    </>
  );

  return (
    <Screen maxWidth={wide ? 1120 : 640}>
      <Heading title="Настройки игры" sub="Выберите профиль: он сохранится на устройстве" />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 16 }}>{profiles}</View>
          <View style={{ flex: 1, gap: 16 }}>{advice}</View>
        </View>
      ) : (
        <>
          {profiles}
          {advice}
        </>
      )}
    </Screen>
  );
}

function Title({ icon: Icon, text }: { icon: typeof Zap; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon size={20} color={C.red} />
      <Text style={s.checkTitle}>{text}</Text>
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={s.bullet} />
      <Text style={[s.sub, { flex: 1, fontSize: 14, lineHeight: 20 }]}>{text}</Text>
    </View>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <View style={s.meter} accessible accessibilityLabel={`${label}: ${value} из 5`}>
      <Text style={[s.key, { width: 120 }]}>{label}</Text>
      <View style={s.segments}>
        {[1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={[s.segment, i <= value && { backgroundColor: C.red }]} />
        ))}
      </View>
      <Text style={s.val}>{value}/5</Text>
    </View>
  );
}

const s = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontFamily: F.black, fontSize: 16, color: C.text },
  sub: { fontFamily: F.reg, fontSize: 13, lineHeight: 18, color: C.text2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: '#43434D', alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: C.red, borderColor: C.red },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: '#43434D', alignItems: 'center', justifyContent: 'center' },
  progress: { height: 4, borderRadius: 2, backgroundColor: C.well, marginBottom: 6, overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: C.red },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 },
  checkTitle: { fontFamily: F.bold, fontSize: 15, color: C.text },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  key: { fontFamily: F.med, fontSize: 13, color: C.text2 },
  val: { fontFamily: F.monoBold, fontSize: 13, color: C.text },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.red, marginTop: 7 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  segments: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 8, borderRadius: 2, backgroundColor: '#26262D' },
});
