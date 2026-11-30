// SPDX-License-Identifier: MPL-2.0
// Experimental subset of Meridian Levels; no reaction-zone or signal logic.
import { type Bar, isValidBar, isIntradayMinutes, newYorkClock, previousNominalWeekday, RTH_OPEN as OPEN, RTH_CLOSE as CLOSE } from './market-data.js';
export type { Bar } from './market-data.js';
export type Level = 'open' | 'orHigh' | 'orLow' | 'ibHigh' | 'ibLow' |
  'vwap' | 'upper1' | 'lower1' | 'upper2' | 'lower2' | 'priorHigh' | 'priorLow' | 'priorClose';
export type Levels = Record<Level, number | null>;
export const LEVELS: readonly Level[] = ['open', 'orHigh', 'orLow', 'ibHigh', 'ibLow', 'vwap', 'upper1', 'lower1', 'upper2', 'lower2', 'priorHigh', 'priorLow', 'priorClose'];
const empty = (): Levels => Object.fromEntries(LEVELS.map(key => [key, null])) as Levels;
interface Session {
  date: string; next: number; contiguous: boolean; volumeOK: boolean;
  open: number; high: number; low: number; close: number;
  orHigh: number; orLow: number; ibHigh: number; ibLow: number;
  weight: number; mean: number; m2: number;
}
/** A pure chronological calculation. Last bar may be forming; only earlier bars
 * contribute to confirmed OR/IB and prior-session levels. VWAP is developing.
 * Fixed US regular hours; incomplete, shortened or missing nominal weekdays
 * are not prior references. No exchange holiday calendar is inferred.
 */
export function sessionLevels(bars: readonly Bar[], minutes: number): Levels[] {
  if (!isIntradayMinutes(minutes)) throw new RangeError('Use 1, 5 or 15 minute bars');
  let s: Session | undefined;
  let prior: Pick<Session, 'high' | 'low' | 'close'> | undefined;
  let last = -Infinity;
  return bars.map(b => {
    if (!isValidBar(b) || b.time <= last) throw new RangeError('Invalid or unordered OHLC bar');
    last = b.time;
    const c = newYorkClock(b.time), m = c.minute;
    const out = empty();
    if (c.weekday === 'Sat' || c.weekday === 'Sun' || m < OPEN || m >= CLOSE) return out;
    if (!s || s.date !== c.date) {
      prior = s?.contiguous && s.next === CLOSE && s.date === previousNominalWeekday(c.date) ? { high: s.high, low: s.low, close: s.close } : undefined;
      s = { date: c.date, next: OPEN, contiguous: true, volumeOK: true, open: b.open,
        high: -Infinity, low: Infinity, close: b.close, orHigh: -Infinity, orLow: Infinity,
        ibHigh: -Infinity, ibLow: Infinity, weight: 0, mean: 0, m2: 0 };
    }
    // Suppress the entire session after missing, unaligned or incompatible bars.
    if (m !== s.next || (m - OPEN) % minutes !== 0 || m + minutes > CLOSE) s.contiguous = false;
    s.next = m + minutes;
    if (!s.contiguous) return out;
    out.open = s.open;
    if (prior) { out.priorHigh = prior.high; out.priorLow = prior.low; out.priorClose = prior.close; }
    if (m >= OPEN + 15) { out.orHigh = s.orHigh; out.orLow = s.orLow; }
    if (m >= OPEN + 60) { out.ibHigh = s.ibHigh; out.ibLow = s.ibLow; }
    s.high = Math.max(s.high, b.high); s.low = Math.min(s.low, b.low); s.close = b.close;
    if (m < OPEN + 15) { s.orHigh = Math.max(s.orHigh, b.high); s.orLow = Math.min(s.orLow, b.low); }
    if (m < OPEN + 60) { s.ibHigh = Math.max(s.ibHigh, b.high); s.ibLow = Math.min(s.ibLow, b.low); }
    const w = b.volume;
    if (typeof w !== 'number' || !Number.isFinite(w) || w < 0) s.volumeOK = false;
    if (s.volumeOK && typeof w === 'number' && w > 0) {
      const x = (b.high + b.low + b.close) / 3;
      const delta = x - s.mean;
      s.weight += w;
      s.mean += delta * w / s.weight;
      s.m2 += w * delta * (x - s.mean);
    }
    if (s.volumeOK && s.weight > 0) {
      const sd = Math.sqrt(Math.max(0, s.m2 / s.weight));
      out.vwap = s.mean; out.upper1 = s.mean + sd; out.lower1 = s.mean - sd;
      out.upper2 = s.mean + 2 * sd; out.lower2 = s.mean - 2 * sd;
    }
    return out;
  });
}
