// SPDX-License-Identifier: MPL-2.0
export interface Bar {
  time: number; // UTC epoch milliseconds, bar open
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number | null;
}
export type IntradayMinutes = 1 | 5 | 15;
export type MarketKind = 'equity' | 'index-futures';
export function isIntradayMinutes(value: number): value is IntradayMinutes {
  return value === 1 || value === 5 || value === 15;
}
export function isValidBar(b: Bar): boolean {
  return [b.time, b.open, b.high, b.low, b.close].every(Number.isFinite) &&
    b.time % 60000 === 0 && Math.abs(b.time) <= 8.64e15 &&
    b.high >= Math.max(b.open, b.close, b.low) && b.low <= Math.min(b.open, b.close);
}
export function hasValidVolume(b: Bar): boolean {
  return typeof b.volume === 'number' && Number.isFinite(b.volume) && b.volume >= 0;
}
const ny = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
export function newYorkClock(time: number) {
  const p = Object.fromEntries(ny.formatToParts(time).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute), weekday: p.weekday };
}
/** Previous nominal weekday; no exchange-holiday inference. */
export function previousNominalWeekday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() === 1 ? 3 : 1));
  return d.toISOString().slice(0, 10);
}
export const RTH_OPEN = 570;
export const RTH_CLOSE = 960;
export function isRegularSession(time: number): boolean {
  const c = newYorkClock(time);
  return c.weekday !== 'Sat' && c.weekday !== 'Sun' && c.minute >= RTH_OPEN && c.minute < RTH_CLOSE;
}
/** Nominal CME index-futures trading date (ET 18:00–17:00).
 * This is a clock rule, not an exchange holiday or early-close calendar.
 */
export function nominalFuturesTradingDate(time: number): string | null {
  return nominalFuturesTradingDateFromClock(newYorkClock(time));
}
/** Reuse a clock already decoded by the chronological engine. */
export function nominalFuturesTradingDateFromClock(c: ReturnType<typeof newYorkClock>): string | null {
  if (c.weekday === 'Sat' || (c.weekday === 'Sun' && c.minute < 1080) ||
      (c.weekday === 'Fri' && c.minute >= 1020) || (c.minute >= 1020 && c.minute < 1080)) return null;
  if (c.minute < 1080) return c.date;
  const next = new Date(`${c.date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}
export interface DataAudit {
  invalidBars: number;
  nonIncreasingTimes: number;
  missingVolume: number;
  rthGaps: number;
  misalignedRthBars: number;
}
/** Audit only observed RTH intervals, not absences of entire sessions or exchange holidays. */
export function auditBars(bars: readonly Bar[], minutes: IntradayMinutes): DataAudit {
  if (!isIntradayMinutes(minutes)) throw new RangeError('Unsupported chart interval');
  const result: DataAudit = { invalidBars: 0, nonIncreasingTimes: 0, missingVolume: 0, rthGaps: 0, misalignedRthBars: 0 };
  let previousTime = -Infinity;
  let date = '';
  let next = RTH_OPEN;
  for (const b of bars) {
    if (!isValidBar(b)) { result.invalidBars++; continue; }
    if (b.time <= previousTime) result.nonIncreasingTimes++;
    previousTime = b.time;
    if (!hasValidVolume(b)) result.missingVolume++;
    const c = newYorkClock(b.time);
    if (c.weekday === 'Sat' || c.weekday === 'Sun' || c.minute < RTH_OPEN || c.minute >= RTH_CLOSE) continue;
    if (date !== c.date) { date = c.date; next = RTH_OPEN; }
    if (c.minute > next) result.rthGaps++;
    if ((c.minute - RTH_OPEN) % minutes !== 0 || c.minute + minutes > RTH_CLOSE) result.misalignedRthBars++;
    next = c.minute + minutes;
  }
  return result;
}
