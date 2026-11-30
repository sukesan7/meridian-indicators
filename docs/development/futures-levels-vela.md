# Futures Levels — native Vela preview

[Indicator guide](../indicators/futures-levels.md) · [Development playground](./vela-development.md)

The Phase 1 preview expands Futures Levels into a dedicated TypeScript implementation. The native preview predates the Pine A1 analytical modernization; native parity with the new Pine preview has not yet been implemented. The native ID remains `meridian.futures-levels-preview`.

## Using the preview

Run `npm ci`, `npm test`, `npm run typecheck`, `npm run build:playground` and `npm run dev` from the repository root. Select Index futures in the playground. The synthetic history includes two full nominal weeks and a final Monday through regular-session close. No live market data is supplied. Select the VWAP anchor, previous-day basis, Fibonacci anchor and confluence visibility; the last-calculation panel shows prices, window integrity, cluster bounds and the last confirmed interaction.

Start with standard 1-, 5- or 15-minute candles, 0.25 tick size for NQ/ES, RTH VWAP, 15-minute OR and 60-minute IB. Use extended hours for overnight and full-session features. Set chart minutes and tick size correctly in native settings. Settings that do not align with the candle duration are rejected. Anchor and deviation settings currently accept the exact text values shown in their labels.

## Calculation coverage

| Feature | Native preview |
|---|---|
| Session identity | Nominal CME 18:00–17:00 ET; overnight 18:00–09:30 and RTH 09:30–16:00 |
| Opening Range / Initial Balance | Configurable windows, developing and completed high/low/midpoint |
| VWAP | RTH, full session or week; HLC3; weighted/unweighted population deviation; up to three bands |
| Prior periods | Complete previous nominal weekday RTH/full-session and complete previous nominal five-day full-session week, derived from chart candles |
| Fibonacci | Completed OR, IB, overnight, prior day or week; 0.382/0.5/0.618 retracements and 0.272/0.618/1 projections |
| Confluence | Weighted sorted clustering, ranked centers, padded bounds and contributor names |
| Acceptance / rejection | Confirmed bars, source-identity reset, two-close acceptance by default, moving-reference rejection and cooldown; highest-scoring event per bar |
| Rendering | Solid confirmed line series, dashed developing series, current confluence center price lines; numerical diagnostics in playground |

## Data integrity and differences from Pine

- This is a nominal clock-based model, not an authoritative CME holiday or early-close calendar. Incomplete or missing nominal sessions suppress affected references. Previous weeks require five complete full sessions. It does not substitute an older week/day. Prior-day/weekly outputs are chart-derived, not exchange-native daily/weekly candles or settlement prices.
- RTH-only data is sufficient for RTH references but not full-session/overnight/weekly features. Missing intervals invalidate affected windows and anchor VWAP; a completed OR remains available during RTH even if later bars are missing. Missing volume invalidates the affected VWAP. Zero volume adds no weight.
- The final bar is conservatively treated as developing by the adapter, even for offline data. Events on it are withheld until another bar appears. Pure engine callers can opt in to `lastBarConfirmed` only with known completed bars. Historical event scores are not probabilities.
- Full recomputation avoids double counting revised bars but is not yet optimized for streaming. Only chart candles are read; use standard time candles. Synthetic charts and misconfigured tick/interval settings are not automatically detected.
- Default previous-day basis is RTH rather than Pine's exchange daily source. RTH open and range lines are limited to their valid chart windows. Current clusters are horizontal center lines, not projected zone boxes. Midpoints share a display toggle. The pure engine exposes more configuration than the current native settings UI.
- No in-chart HUD, state labels, alert delivery, time markers, range fills, projected zone boxes, stale-feed warning or exchange-native higher timeframe fetch is included in this preview. Interaction events appear in playground diagnostics only.

## Release checks

Compare with Pine on the same standard OHLCV data, explicitly matching prior-period definitions and session settings. Check DST, weekends, holiday/short sessions, missing bars, reloads, live candle updates and replay. Confirm settings changes, line breaks, price-line cleanup and browser performance. Add a verified exchange calendar and data-provider references, complete native drawings and event presentation, then consider a stable release. Do not describe the preview as feature-parity or production-ready before these checks pass.
