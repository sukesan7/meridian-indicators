// SPDX-License-Identifier: MPL-2.0
import { isValidBar, hasValidVolume, type Bar } from './market-data.js';

/** Reducers must be pure; states and inputs must not be mutated or retain mutable aliases. */
export interface BarReducer<S> {
  initial(): S;
  step(state: Readonly<S>, bar: Readonly<Bar>): S;
}

/** Constant retained history: committed prefix plus one replaceable forming bar.
 * Earlier corrections require an explicit rebuild from the authoritative history.
 */
export class IncrementalBars<S> {
  private committed: S;
  private provisional: S;
  private last: Bar | null = null;
  private count = 0;
  constructor(private readonly reducer: BarReducer<S>) {
    this.committed = reducer.initial();
    this.provisional = this.committed;
  }
  get state(): Readonly<S> { return this.provisional; }
  get confirmedState(): Readonly<S> { return this.committed; }
  get length(): number { return this.count; }
  get lastTime(): number | null { return this.last?.time ?? null; }

  /** A newer timestamp commits the previous bar; same timestamp replaces it. */
  update(bar: Bar): void {
    if (!isValidBar(bar)) throw new RangeError('Invalid OHLC or timestamp');
    if (bar.volume != null && !hasValidVolume(bar)) throw new RangeError('Invalid reported volume');
    if (this.last && bar.time < this.last.time) throw new RangeError('Historical correction requires rebuild');
    const append = this.last === null || bar.time > this.last.time;
    const prefix = append ? this.provisional : this.committed;
    const next = { ...bar };
    const state = this.reducer.step(prefix, next);
    this.committed = prefix;
    this.provisional = state;
    this.last = next;
    if (append) this.count++;
  }

  /** Explicit snapshot replacement. Invalid input leaves the old engine intact. */
  rebuild(bars: readonly Bar[]): void {
    const next = new IncrementalBars(this.reducer);
    for (const bar of bars) {
      if (next.lastTime !== null && bar.time <= next.lastTime) throw new RangeError('History must be strictly increasing');
      next.update(bar);
    }
    this.committed = next.committed;
    this.provisional = next.provisional;
    this.last = next.last;
    this.count = next.count;
  }
  reset(): void { this.rebuild([]); }
}

export interface WeightedMoments {
  weight: number;
  mean: number;
  m2: number;
  missing: number;
}
/** Reference HLC3 VWAP reducer, not an anchored/session indicator. Missing volume
 * invalidates the aggregate; zero reported volume makes no contribution.
 */
export const vwapReducer: BarReducer<WeightedMoments> = {
  initial: () => ({ weight: 0, mean: 0, m2: 0, missing: 0 }),
  step(s, b) {
    if (!hasValidVolume(b)) return { ...s, missing: s.missing + 1 };
    const w = b.volume!;
    if (w === 0) return { ...s };
    const p = b.high / 3 + b.low / 3 + b.close / 3;
    const weight = s.weight + w;
    const delta = p - s.mean;
    const mean = s.weight === 0 ? p : s.mean + delta * (w / weight);
    const m2 = s.weight === 0 ? 0 : s.m2 + w * delta * (p - mean);
    if (![weight, mean, m2].every(Number.isFinite)) throw new RangeError('Weighted moments overflow');
    return { weight, mean, m2, missing: s.missing };
  }
};
export function vwapSummary(s: Readonly<WeightedMoments>) {
  return s.weight > 0 && s.missing === 0
    ? { vwap: s.mean, deviation: Math.sqrt(Math.max(0, s.m2 / s.weight)) }
    : { vwap: null, deviation: null };
}
