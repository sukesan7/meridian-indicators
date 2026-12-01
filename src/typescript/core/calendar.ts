// SPDX-License-Identifier: MPL-2.0
import { isValidBar, type Bar } from './market-data.js';

export interface SessionWindow { open: number; close: number }
export interface SessionDay {
  tradingDate: string;
  /** Empty windows explicitly denote a scheduled closure; absent dates are unknown. */
  windows: readonly SessionWindow[];
}
export interface CalendarSpec {
  market: string;
  source: string;
  days: readonly SessionDay[];
}
function validDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}
/** Explicit, source-labelled UTC schedules; no inference for holidays or missing dates. */
export class SessionCalendar {
  readonly market: string;
  readonly source: string;
  private readonly days = new Map<string, readonly Readonly<SessionWindow>[]>();
  constructor(spec: CalendarSpec) {
    if (!spec.market.trim() || !spec.source.trim()) throw new RangeError('Calendar provenance required');
    this.market = spec.market;
    this.source = spec.source;
    const all: SessionWindow[] = [];
    for (const d of spec.days) {
      if (!validDate(d.tradingDate) || this.days.has(d.tradingDate)) throw new RangeError('Invalid or duplicate trading date');
      const windows = d.windows.map(w => {
        if (![w.open, w.close].every(t => Number.isSafeInteger(t) && Math.abs(t) <= 8.64e15 && t % 60000 === 0) || w.open >= w.close) throw new RangeError('Invalid session window');
        return Object.freeze({ ...w });
      }).sort((a,b) => a.open - b.open);
      all.push(...windows);
      this.days.set(d.tradingDate, Object.freeze(windows));
    }
    all.sort((a,b) => a.open - b.open);
    if (all.some((w,i) => i > 0 && w.open < all[i-1].close)) throw new RangeError('Overlapping calendar windows');
  }
  windows(date: string): readonly Readonly<SessionWindow>[] | undefined { return this.days.get(date); }
}

/** Audit confirmed bar slots as of a UTC timestamp. Incomplete final interval is
 * excluded; this is a schedule coverage audit, not a volume or quote audit.
 */
export function sessionCoverage(calendar: SessionCalendar, date: string, bars: readonly Bar[], minutes: number, asOf: number) {
  if (![1,5,15].includes(minutes) || !Number.isFinite(asOf)) throw new RangeError('Invalid coverage arguments');
  const windows = calendar.windows(date);
  if (!windows) return { status: 'unknown' as const, expected: null, observed: null, missing: null, duplicates: null, invalid: null, misaligned: null };
  const step = minutes * 60000;
  if (windows.some(w => (w.close - w.open) % step !== 0)) throw new RangeError('Session not divisible by interval');
  const seen = new Set<number>();
  let expected = 0, duplicates = 0, invalid = 0, misaligned = 0;
  for (const w of windows) expected += Math.max(0, Math.floor((Math.min(w.close, asOf) - w.open) / step));
  for (const b of bars) {
    const w = windows.find(w => b.time >= w.open && b.time < w.close);
    if (!w || b.time + step > Math.min(w.close, asOf)) continue;
    if (!isValidBar(b)) { invalid++; continue; }
    if ((b.time - w.open) % step !== 0) { misaligned++; continue; }
    if (seen.has(b.time)) duplicates++;
    seen.add(b.time);
  }
  const observed = seen.size;
  const missing = expected - observed;
  const status = windows.length === 0 ? 'closed' : missing || duplicates || invalid || misaligned ? 'incomplete' : asOf < windows[0].open ? 'not-started' : asOf < windows.at(-1)!.close ? 'developing' : 'complete';
  return { status, expected, observed, missing, duplicates, invalid, misaligned };
}
