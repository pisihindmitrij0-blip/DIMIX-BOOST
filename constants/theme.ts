import type { Severity } from '@/lib/types';

export const C = {
  bg: '#07070A',
  card: '#141418',
  cardLo: '#0C0C10',
  well: '#09090C',
  line: 'rgba(255,255,255,0.09)',
  lineRed: 'rgba(255,42,53,0.55)',
  red: '#FF2A35',
  redDeep: '#B10C16',
  redSoft: 'rgba(255,42,53,0.14)',
  text: '#F4F4F6',
  text2: '#AFB0B9',
  text3: '#7C7D89',
  ok: '#3DDC97',
  warn: '#FFB020',
  bad: '#FF7A45',
};

export const F = {
  reg: 'Exo2_400Regular',
  med: 'Exo2_500Medium',
  semi: 'Exo2_600SemiBold',
  bold: 'Exo2_700Bold',
  black: 'Exo2_800ExtraBold',
  logo: 'Exo2_900Black_Italic',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
};

export const severityColor: Record<Severity, string> = {
  ok: C.ok,
  warn: C.warn,
  bad: C.bad,
  info: C.text2,
};

/** Ширина, с которой планшет переходит на две колонки. */
export const WIDE = 880;
