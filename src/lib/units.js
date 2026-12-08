// Weights are stored with both their canonical `kg` value (for accurate PRs/stats across mixed units)
// and an optional per-set/per-target `unit` ('kg' | 'lb') so machines in lb and barbells in kg coexist naturally.

export const KG_PER_LB = 0.45359237;
export const KM_PER_MI = 1.609344;

export const round = (n, dp = 2) => {
  const f = 10 ** dp;
  return Math.round((Number(n) || 0) * f) / f;
};

export const unitLabel = (unit) => (unit === 'lb' ? 'lb' : 'kg');
export const distLabel = (unit) => (unit === 'lb' ? 'mi' : 'km');

export function toDisplay(kg, unit) {
  if (kg == null || kg === '') return '';
  return round(unit === 'lb' ? kg / KG_PER_LB : kg, 2);
}

export function fromDisplay(value, unit) {
  const n = parseFloat(String(value).replace(',', '.'));
  if (isNaN(n)) return 0;
  return unit === 'lb' ? n * KG_PER_LB : n;
}

export function distToDisplay(km, unit) {
  if (km == null || km === '') return '';
  return round(unit === 'lb' ? km / KM_PER_MI : km, 2);
}

export function distFromDisplay(value, unit) {
  const n = parseFloat(String(value).replace(',', '.'));
  if (isNaN(n)) return 0;
  return unit === 'lb' ? n * KM_PER_MI : n;
}

export function fmtWeight(kg, unit, withUnit = true) {
  const v = toDisplay(kg, unit);
  const s = Number.isInteger(v) ? String(v) : String(round(v, 1));
  return withUnit ? `${s} ${unitLabel(unit)}` : s;
}

/** Format a set's weight in the unit it was actually logged in (falling back to defaultUnit) */
export function fmtSetWeight(set, defaultUnit = 'kg', withUnit = true) {
  const u = set.unit || defaultUnit;
  const v = set.weight != null ? round(set.weight, 2) : toDisplay(set.kg || 0, u);
  const s = Number.isInteger(v) ? String(v) : String(round(v, 1));
  return withUnit ? `${s}${unitLabel(u)}` : s;
}

export function fmtCompact(n) {
  n = Math.round(n || 0);
  if (n >= 1_000_000) return round(n / 1_000_000, 1) + 'M';
  if (n >= 10_000) return round(n / 1000, 1) + 'k';
  return n.toLocaleString();
}

export function fmtClock(totalSec) {
  totalSec = Math.max(0, Math.round(totalSec || 0));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function parseClock(str) {
  const parts = String(str || '').trim().split(':').map((p) => parseInt(p, 10) || 0);
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

export function fmtDuration(sec) {
  const m = Math.max(1, Math.round((sec || 0) / 60));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export function fmtDate(ts, opts = { weekday: 'short', month: 'short', day: 'numeric' }) {
  return new Date(ts).toLocaleDateString(undefined, opts);
}

export function fmtDateTime(ts) {
  const d = new Date(ts);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return `${relativeDay(ts)} at ${time}`;
}

export function relativeDay(ts) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((t - d) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return fmtDate(ts, { month: 'short', day: 'numeric', year: d.getFullYear() !== t.getFullYear() ? 'numeric' : undefined });
}

export const uid = (prefix = '') => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const STEP_DEFAULTS = { kg: 2.5, lb: 5 };
