// SPDX-License-Identifier: MPL-2.0
import { registerNativeIndicator, stableSeriesId, type NativeIndicator, type NativeIndicatorContext, type InputValue } from '@luxalgo/vela/plugin';
import { sessionLevels, type Level } from './core/session-levels';

export const FUTURES_LEVELS = 'meridian.futures-levels-preview';
export const OPTIONS_LEVELS = 'meridian.options-levels-preview';
const plots: Record<Level, [string, string]> = {
  open: ['RTH open', '#94A3B8'], orHigh: ['OR high', '#F87171'], orLow: ['OR low', '#2DD4BF'],
  ibHigh: ['IB high', '#C4B5FD'], ibLow: ['IB low', '#C4B5FD'], vwap: ['RTH VWAP (live)', '#38BDF8'],
  upper1: ['VWAP +1σ', '#64748B'], lower1: ['VWAP −1σ', '#64748B'],
  upper2: ['VWAP +2σ', '#64748B'], lower2: ['VWAP −2σ', '#64748B'],
  priorHigh: ['Prior complete RTH high', '#F87171'], priorLow: ['Prior complete RTH low', '#2DD4BF'],
  priorClose: ['Prior complete RTH close', '#94A3B8']
};
function register(type: string, title: string, futures: boolean): void {
  registerNativeIndicator({
    type, title, shortTitle: title, paneHint: 'price', overlay: true, waitsForHistory: true,
    inputsSchema: () => [
      { key: 'minutes', title: 'Chart minutes (1, 5 or 15; must match chart)', type: 'int', defval: 5, min: 1, max: 15 },
      { key: 'bands', title: 'Show VWAP deviation bands', type: 'bool', defval: futures },
      { key: 'prior', title: 'Show prior complete RTH references', type: 'bool', defval: true }
    ],
    defaultInputs: () => ({ minutes: 5, bands: futures, prior: true }),
    create: (): NativeIndicator => {
      let ctx: NativeIndicatorContext | null = null;
      let inputs: Record<string, InputValue> = {};
      let suspended = false;
      const compute = () => {
        if (!ctx || suspended) return;
        const bars = ctx.bars();
        const minutes = Number(inputs.minutes ?? 5);
        let values: ReturnType<typeof sessionLevels>;
        try { values = sessionLevels(bars, minutes); }
        catch { ctx.emit({ series: [] }); return; }
        const keys = (Object.keys(plots) as Level[]).filter(k =>
          (futures || !k.startsWith('ib')) &&
          ((inputs.bands ?? futures) || !/^(upper|lower)/.test(k)) &&
          ((inputs.prior ?? true) || !k.startsWith('prior')));
        const instanceId = ctx.id;
        ctx.emit({ series: keys.map(key => ({
          id: stableSeriesId({ instanceId, kind: 'line', title: key, ordinal: 0 }),
          title: plots[key][0], paneId: '', kind: 'line' as const,
          points: bars.map((bar, i) => ({ time: bar.time, value: values[i][key] })),
          style: { color: plots[key][1], width: key === 'vwap' ? 2 : 1, lineStyle: 'solid' as const }
        })) });
      };
      return {
        start: (context, initial) => { ctx = context; inputs = initial; suspended = false; compute(); },
        onBars: compute, onViewport: () => {},
        setInputs: next => { inputs = { ...inputs, ...next }; compute(); },
        suspend: () => { suspended = true; }, resume: () => { suspended = false; compute(); },
        stop: () => { ctx = null; }
      };
    }
  });
}
/** Call once before constructing the host chart/workspace. */
export function registerMeridianIndicators(): void {
  register(FUTURES_LEVELS, 'Meridian — Futures Levels (preview)', true);
  register(OPTIONS_LEVELS, 'Meridian — Options Levels (preview)', false);
}
