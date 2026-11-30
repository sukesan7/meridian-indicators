# Vela Charts integration

[Return to Meridian](../README.md)

## Use Pine indicators on Vela Charts

1. Open an indicator's Pine source from the [catalog](../README.md#indicator-catalog) and copy the raw script.
2. Sign in to [Vela Charts](https://vela.luxalgo.com/) and open the Pine editor in the right-hand panel.
3. Create a new script, paste the source and select **Run**.
4. Verify the outputs against the indicator guide and a comparable TradingView chart. Imported libraries, drawing functions, external data and alerts can differ between platforms.

See the [Vela Pine editor documentation](https://docs.luxalgo.com/platform/charts/pine-editor). The native TypeScript edition below is intended for a Vela SDK application, not the hosted Pine editor.

## Native indicator availability

The Pine v6 indicators remain available for TradingView and for testing in the Vela Pine editor. Futures Levels now has a dedicated native calculation engine; Options Levels retains its regular-session reference preview. See [Futures Levels native guide](./development/futures-levels-vela.md) for feature coverage and limitations. Pine parity remains unverified.

| Family | Implemented in TypeScript | Still required |
|---|---|---|
| Futures Levels | Nominal full/RTH/overnight sessions, OR/IB, anchored VWAP, chart-derived prior day/week, Fibonacci, confluence, confirmed interactions | Exchange calendar and native prior-period feeds, full drawings/HUD/alerts, replay and Pine parity |
| Options Levels | RTH open, confirmed OR, RTH VWAP, optional bands, prior complete RTH | Premarket, prior week, daily ATR, pivots, gaps, event VWAP, candidate scoring, clustering, hysteresis, zone states, HUD and alerts |
| Futures Context | Not ported | Same-time RVOL, trend/regime, realized volatility, multi-peer residuals and correlation quality |
| Options Context | Not ported | Local and confirmed HTF scores, same-time RVOL, confidence and bias; local RVOL baseline (no external Pine library) |
| Futures Profile | Not ported | TPO rows, value area, IB statistics, auction state, renderer; distinguish estimated volume from actual volume-at-price |
| Futures Setups / Research | Not ported | Confirmed multi-timeframe zones, causal events, gates, risk geometry, lifecycle, common research/daily engine |

## Install in a Vela SDK host

The hosted Vela website documents Pine editing. Native TypeScript registration requires a host application using the Vela SDK. The adapter targets the documented public `@luxalgo/vela/plugin` API and npm release 0.10.19; the pinned SDK typecheck and playground build have passed CI. An initial synthetic Futures Levels browser smoke test was observed; comprehensive browser, live-data and Pine-parity verification remain pending.

From the repository root:

```sh
npm ci
npm test
npm run typecheck
```

Use Node 22.12+ (Node 22 recommended). The root lockfile pins the dependency versions. In a host bundler, import the market indicator files and shared `src/typescript` source and ensure the host resolves the same version of `@luxalgo/vela` as the adapter. Register before constructing the chart:

```ts
import { Vela } from '@luxalgo/vela';
import { registerMeridianIndicators, FUTURES_LEVELS } from './src/typescript/register';
import type { OHLCV } from '@luxalgo/vela';

export function mount(bars: OHLCV[]) {
  registerMeridianIndicators();
  const chart = new Vela('#chart', {
    data: bars, timeframe: '5', live: false, theme: 'dark'
  });
  chart.addNativeIndicator(FUTURES_LEVELS, { inputs: { minutes: 5 } });
  return chart;
}
```

Use the host's documented timeframe syntax (verify against the installed SDK), real licensed data and a chart container with nonzero height. Preserve Vela attribution. For the equity-underlying preview use `OPTIONS_LEVELS` instead. The native IDs are deliberately suffixed `-preview`; avoid treating them as stable release APIs.

References: [Vela installation](https://docs.luxalgo.com/vela/user/installation), [native indicators](https://docs.luxalgo.com/vela-pro/indicators/custom-indicators), [plugin SDK](https://docs.luxalgo.com/vela/contributing/plugin-sdk), [data contract](https://docs.luxalgo.com/vela-pro/data/custom-source).

## Session and data contract

The following original preview rules describe Options Levels. For Futures Levels, see the [native guide](./development/futures-levels-vela.md).

- Use standard 1-, 5- or 15-minute candles; set the preview's Chart minutes to match. No synthetic candles, daily bars or non-time-based charts.
- New York weekday RTH is fixed to 09:30–16:00 local time, with DST handled by IANA timezone. Exchange calendars, special sessions, holidays and early closes are not integrated. A holiday with no bars has no output; a shortened session cannot be used as a complete prior reference.
- OR (15 minutes) and IB (60 minutes) first become available on a bar opening after the window. The opening candle's price and VWAP are developing. VWAP uses HLC3 and volume-weighted population deviation; it is not tick-level execution VWAP.
- Data must start at the opening bar and remain aligned and contiguous. Missing RTH bars suppress subsequent values that session; incomplete prior sessions are not substituted with fabricated levels. An entirely absent session cannot be distinguished from a market holiday without a calendar.
- Missing/invalid volume suppresses VWAP and bands for that session; price-only references can still be displayed. All historical output is recomputed from a chronological snapshot to avoid double-counting revisions to the forming bar.
- For the Options Levels preview: it does not provide a stale-data warning, error HUD, real alerts, reaction zones or actionable buy/sell markers. Invalid input produces no series. Recomputing all bars on every tick is intentionally simple, not a tuned production implementation.

## Tests and release gates

Use the [development playground](./development/vela-development.md) for deterministic browser smoke tests. The native catalog checker is `python tools/validate_native.py`.

`npm test` compiles the pure calculation core and runs the included deterministic Node tests. It does not exercise Vela. `npm run typecheck` requires the installed SDK. Run the repository Python validation from the repository root:

```sh
python -m unittest discover -s tools -p "test_*.py"
python tools/format_repo.py --check
python tools/validate_repo.py
```

Before calling either native port stable: compile against pinned Vela, mount and inspect in a browser, compare the exact same OHLCV candles with Pine, verify replay and live updates, integrate exchange calendars and confirm rendering across gaps, document deviations and measure update latency. Keep unimplemented features explicit.

## Next architectural steps

Separate market data, session calendars, time-series math, analytical models, and Vela rendering. Preserve raw inputs and confirmed-versus-developing state. Add provider-specific adapters for multi-symbol series and true order-flow data only when entitled. Reuse the pure models for research and replay. Keep Futures Setups daily/research as presentation modes over a single qualification model.

Public Pine paths remain unchanged; individual Pine maturity and versions are tracked separately from the repository release. Native readiness is tracked in the [Vela manifest](../src/typescript/manifest.json) separately from the [Pine manifest](../manifest.json).
