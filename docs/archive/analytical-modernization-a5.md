# A5 — Futures Profile analytical preview

## Existing architecture and scope

The reviewed 0.2.0 Pine implementation builds current and prior RTH TPO maps, uniform-per-row estimated volume, value areas, profile shape, rotation, prior-value interactions, single-print zones and IB percentiles. A5 preserves those features and their established presentation. It does not replace them with the native Vela chart implementation.

### TPO and coverage

Each confirmed block contributes one count to each row from floor(low / row size) through floor(high / row size), inclusive. The current active block is included once using its confirmed candle extrema. This is an OHLC block-range reconstruction, not tick-observed time at price; within-block untraded prices can be included. Row boundaries and centers follow the existing Meridian grid convention. POC ties prefer the row nearest the profile midpoint, then the upper row. Value area expands to the larger adjacent row, upper on ties, until it reaches at least the requested fraction. This is a documented convention, not a claim of parity with every platform's native value-area algorithm.

The script requires a single same-day session, matching configured opening time, intraday chart duration that divides the selected block, contiguous observed valid OHLC bars and a final bar ending exactly at the effective close. No premature promotion of incomplete sessions to prior references. Confirmed-only updates deliberately lag forming bars; previous/current profile behavior is withheld for bad coverage. A date-specific early close can be configured, but automatic exchange calendars are not included. An unobserved end cannot be declared complete just because the chart stops. IB is confirmed exactly at its configured end and only valid IB volume enters its volume history.

A 600-row default analytical span cap protects dense maps/loops; change grid size first if a profile exceeds the cap. Existing per-block cap is retained. Row-limit breach withholds affected statistics rather than showing a truncated authoritative profile. The independently accumulated expected row-count sum is compared with the TPO map total. A zero residual is necessary, not sufficient, for row-level integrity. Confirmed bars and scalar guards reduce duplicate accumulation but cannot prove PineTS rollback correctness.

### Estimated volume

Each confirmed bar's nonnegative volume is split uniformly among its inclusive price rows. This conserves input volume but does not recover actual trade prices or aggressor side. Missing volume is not zero. Estimated volume is gated separately from TPO, and its map sum is checked against the scalar accumulated volume. Zero-total profiles do not have a valid VPOC. Estimated volume keeps its existing label and is not mixed with footprint data.

### Drawing and performance

Twenty fixed reference line/label pairs use individual written call scopes rather than persistent drawing-handle arrays. Dynamic row boxes and labels still use collections and must be validated on Vela. Expensive prior single-print reconstruction is skipped when neither alerting nor last-bar rendering requires it. The complete analytical span is bounded; no performance speedup is claimed until benchmarked. Existing shape and auction heuristics, prior-level contact alerts and IB statistics are preserved; prior-value close counts are limited to the current session. Missing price fields in JSON telemetry are serialized as null rather than zero.

## Experimental footprint companion

The companion uses one `request.footprint(ticks, va, imbalance)` call. It accepts only provider-supplied rows (not an inferred OHLC volume split). Each bar is checked for nonnegative buy/sell volumes, sorted unique grid rows, matching row widths and total reconciliation with footprint buy, sell, total and delta. Session map totals and net delta are compared with separate scalar accumulation; absolute row delta must not exceed total row volume within tolerance. Chart volume versus footprint volume is diagnostic, not a hard rejection, because their feeds and coverage can differ.

The script aggregates both total volume and net delta on a fixed tick grid, publishing recent session VPOC/VAH/VAL, coverage, session CVD, POC delta, value-area delta, strongest positive/negative net-delta row prices, provider per-bar POC/VAH/VAL, and longest consecutive diagonal imbalance run. It also counts bars with at least three consecutive buy/sell imbalance rows. Stacked rows are counted only when adjacent in price. This is executed-volume attribution from the provider, not L2/L3 order book data, resting liquidity, or proven absorption. No trade signals are emitted. Session aggregates require observed opening and uninterrupted confirmed bars; no partial-data fallback. Select UTC day for crypto or US RTH for equity/futures proxy sessions. Row span and per-bar caps fail closed. The last valid completed session may remain displayed until a new session starts.

The companion's session value area expands to at least the requested mass, upper side on ties, and POC ties prefer midpoint proximity then lower row. This can intentionally differ from the per-bar native footprint value area. Compare native bar levels separately. Default plot calculation is bounded to recent bars; historical session accumulation is not cut to that window.

## Vela capability sources

- [Hosted market data and venue availability](https://docs.luxalgo.com/platform/charts/data)
- [Footprint chart](https://docs.luxalgo.com/platform/charts/order-flow/footprint)
- [PineTS footprint API coverage](https://github.com/LuxAlgo/PineTS/blob/main/docs/api-coverage/footprint.md)
- [TradingView footprint plan requirements](https://www.tradingview.com/blog/en/volume-footprints-in-pine-scripts-56908/)
- [Vela SDK footprint source](https://docs.luxalgo.com/vela-pro/data/feeds/footprints)

Vela documents crypto, US equities on Cboe EDGX, and paid CME futures footprint coverage; actual hosted Pine availability may differ by symbol, venue, plan or history. A native chart rendering data does not guarantee Pine runtime availability. Native chart comparison should use the same price grid, sessions and data. Do not substitute crypto footprint data into a futures analysis or infer full-market equity volume from a single venue.

## Remaining work

Multi-session composite profiles on a common grid, tick-observed TPO, richer auction/excess classification, absorption studies, a portable gap-aware exchange calendar and native TypeScript execution are not implemented in this patch. They require separate data and validation decisions. Profile maps and IB history arrays remain sensitive to the known PineTS live rollback behavior; dynamic box pools also remain at risk. Conservation checks detect some, not all, corruption. Final release requires live/reload parity and real futures testing. The patch was developed against verified source anchors and reduced fixtures; no complete local repository checkout or Pine runtime was available. The manifest stays at 0.2.0 preview until actual validation.
