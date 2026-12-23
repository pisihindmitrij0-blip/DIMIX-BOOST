import { rateNetwork, serverName } from './network';
import { scoreVerdict } from './diagnostics';
import type { Session, Severity } from './types';

export function summarize(s: Session): { title: string; detail: string; value: string; severity: Severity } {
  if (s.kind === 'check') {
    const v = scoreVerdict(s.score);
    return { title: 'Проверка устройства', detail: v.label, value: `${s.score} %`, severity: v.severity };
  }
  if (s.kind === 'network') {
    const r = rateNetwork(s.net);
    return {
      title: 'Тест сети',
      detail: `${serverName(s.net.serverId)} · ${r.label}`,
      value: s.net.median == null ? '—' : `${Math.round(s.net.median)} мс`,
      severity: r.severity,
    };
  }
  const st = s.fps.stability;
  return {
    title: 'Замер кадров',
    detail: `Цель ${s.fps.target} · ровность ${Math.round(st)} %`,
    value: `${Math.round(s.fps.avg)} к/с`,
    severity: st >= 95 ? 'ok' : st >= 85 ? 'warn' : 'bad',
  };
}
