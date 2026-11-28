// SPDX-License-Identifier: MPL-2.0
import { type IntradayMinutes, type MarketKind, isIntradayMinutes } from './market-data.js';
export type FixtureScenario = 'normal' | 'missing-bar' | 'zero-volume' | 'early-close' | 'revised-last';
export interface FixtureBar { time: number; open: number; high: number; low: number; close: number; volume: number; }
// Synthetic, fixed winter ET sessions; no licensed or actual market prices.
export function fixtureBars(market: MarketKind, minutes: IntradayMinutes, scenario: FixtureScenario = 'normal'): FixtureBar[] {
  if (!isIntradayMinutes(minutes)) throw new RangeError('Unsupported chart interval');
  const dates = ['2026-11-19', '2026-11-20', '2026-11-23'];
  const base = market === 'index-futures' ? 22000 : 650;
  const tick = market === 'index-futures' ? 0.25 : 0.01;
  const scale = market === 'index-futures' ? 10 : 0.4;
  const round = (v: number) => Number((Math.round(v / tick) * tick).toFixed(2));
  const all: FixtureBar[] = [];
  for (let d = 0; d < dates.length; d++) {
    const count = (scenario === 'early-close' && d === 1 ? 210 : 390) / minutes;
    const start = Date.parse(`${dates[d]}T14:30:00Z`);
    let last = round(base + scale * d * 2);
    for (let i = 0; i < count; i++) {
      const elapsed = i * minutes;
      const open = last;
      const close = round(base + scale * (d * 2 + elapsed / 90 + 2 * Math.sin(elapsed / 35 + d) + Math.sin(elapsed / 8) * 0.4));
      const high = round(Math.max(open, close) + scale * (0.25 + 0.12 * Math.sin(i)));
      const low = round(Math.min(open, close) - scale * (0.25 + 0.12 * Math.cos(i)));
      const volume = scenario === 'zero-volume' && d === 2 ? 0 : Math.round(minutes * (150 + 450 * Math.exp(-elapsed / 60) + 80 * (1 + Math.sin(i))));
      last = close;
      if (scenario === 'missing-bar' && d === 2 && i === 3) continue;
      all.push({ time: start + elapsed * 60000, open, high, low, close, volume });
    }
  }
  if (scenario === 'revised-last') {
    const b = all.at(-1)!;
    b.close = round(b.close + scale); b.high = Math.max(b.high, b.close); b.volume *= 2;
  }
  return all;
}
