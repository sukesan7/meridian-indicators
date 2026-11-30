// SPDX-License-Identifier: MPL-2.0
import type { Bar } from './market-data.js';

/** Future provider boundary. These interfaces do not imply any data entitlement. */
export interface Instrument {
  symbol: string;
  venue: string;
  kind: 'equity' | 'index-futures' | 'crypto' | 'option' | 'index';
  tickSize: number;
  timezone: string;
  currency: string;
}
export interface DataCapabilities {
  bars: boolean;
  trades: boolean;
  quotes: boolean;
  footprints: boolean;
  options: boolean;
  depth: boolean;
}
export interface Trade { time: number; price: number; size: number; aggressor: 'buy' | 'sell' | 'unknown' }
export interface Quote { time: number; bid: number; ask: number; bidSize?: number; askSize?: number }
export interface FootprintRow { low: number; high: number; buyVolume: number; sellVolume: number }
export interface OptionContract { underlying: string; expiry: string; strike: number; right: 'call' | 'put'; multiplier: number }
export interface BarSnapshot {
  instrument: Instrument;
  intervalMinutes: number;
  source: string;
  mode: 'synthetic' | 'historical' | 'live';
  /** UTC milliseconds; bar time is open time. */
  asOf: number;
  bars: readonly Bar[];
}
export type BarEvent = { type: 'snapshot'; snapshot: BarSnapshot } | { type: 'upsert-latest'; bar: Bar };
