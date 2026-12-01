# Meridian — Futures Levels

[← Indicator documentation](../README.md) · [Pine source](../../src/futures/meridian-futures-levels.pine) · [TypeScript preview](../../src/typescript/futures/meridian-futures-levels.ts)

**Version:** 0.3.0-preview<br>
**Status:** Development preview<br>
**Primary markets:** NQ, MNQ, ES and MES

<p align="center"><img src="../../assets/screenshots/futures-levels.png" alt="Meridian Futures Levels" width="100%"></p>

The feature descriptions and screenshots below refer to the Pine edition. See the [native Vela guide](../development/futures-levels-vela.md) for TypeScript features and limitations.

## Purpose

Futures Levels is the objective location layer for index futures. It tracks session structure, VWAP, prior-period references, projections, confluence and confirmed interaction with those references. It does not predict direction.

## Design and calculations

- standardized Meridian palette, developing/confirmed/projected line semantics and the clean `Futures Levels` HUD;
- vertical time markers are off by default and cluster contributor text is hidden by default to reduce chart clutter;
- OR/IB lines are dashed while developing and solid once confirmed;
- preserved the v0.1.5 session-identity correction for RTH-only charts, futures maintenance gaps, weekends and holidays;
- retained source-identity resets for moving VWAP and previous-period acceptance/rejection state;
- retained stale/closed-data detection and explicit non-futures warnings;
- aligned telemetry/version metadata with v0.2.0.

## v0.3 analytical preview (A1)

The A1 preview introduced analytical changes; subsequent updates also redesigned the visual presentation. Earlier screenshots are illustrative and do not establish current visual or numerical parity.

- **Range integrity:** OR and IB use only chart candles wholly inside their configured windows. Confirmation requires an observed opening boundary, contiguous valid candles and an exact closing boundary. A chart interval that straddles the boundary cannot provide the missing price detail. The RTH open must be observed at its actual configured start. The RTH start setting must match the single daytime RTH session. Missing or misaligned ranges are withheld rather than fabricated.
- **Prior sessions:** custom previous RTH high/low requires a complete observed nominal RTH session, including its configured close. Shortened or partial sessions are withheld; exchange daily/weekly references still use confirmed higher-timeframe bars. Overnight values are tied to the observed trading-day identity and require a contiguous opening-to-closing window for confirmed use. No authoritative exchange holiday calendar is included; an entirely absent session cannot be detected from chart data alone.
- **VWAP:** volume-weighted online mean and centered second moment replace the raw squared-price subtraction; unweighted deviation is the population standard deviation of observed source prices about their arithmetic mean. The mean itself remains volume weighted. Each update starts from the preceding bar's state, not an already revised forming bar. Missing/negative volume, invalid OHLC/source, a missing opening boundary or a detected in-session gap suppresses the affected anchor. Zero volume is permitted but contributes no VWAP weight. No positive cumulative volume means no VWAP. The first loaded week is withheld; subsequent weeks reflect observed chart data, not proof of full exchange-calendar coverage.
- **Confluence:** sorted references cannot span more than the selected tolerance before visual padding. The ranking uses four families: prior day/week; RTH ranges/open; overnight/full-session open; VWAP/bands. Fib levels inherit the family of their anchor. Each family contributes its maximum structural weight, and the center is a weighted average of family centers. Score = sum of capped weights + 0.25 per participating family. The minimum raw count remains configurable; the new minimum reference families defaults to two. These are conservative redundancy heuristics, not independently calibrated evidence or probabilities.
- **Interactions:** the first eligible reference bar establishes a baseline; a subsequent closed candle must overlap the level tolerance before acceptance can qualify. The contact arms a bounded episode (12 bars by default). Acceptance requires consecutive confirmed closes past the buffer; rejection additionally requires prior-side context and the existing wick threshold. No distant-level acceptance merely because price started on one side. Source changes, unavailable references and static price changes reset the episode. Moving VWAP compares the prior close to its prior value. The highest-priority event still feeds the existing HUD and alert interface. Each fixed reference has separate scalar history; no persistent numerical collection is used by this state engine.
- **Research diagnostics:** enable the optional Data Window counts for a chosen reference over a trailing chart-bar window. Counts describe observed contact starts, acceptances and rejections (including non-selected events). Episodes can expire or reset; counts are not probabilities, outcomes, independent samples or a calibrated strength score. MFE/MAE and out-of-sample calibration require a separate causal research dataset.

Use standard time-based candles (not synthetic OHLC), aligned intervals and complete extended-hours data for futures. Vela live series/state correctness remains unverified, and dynamic drawing pools still require testing. No footprint requests have been added to the core edition; futures and equity footprint coverage have not been demonstrated. The native TypeScript preview is unchanged pending Stage B.


## Main references

- full futures session and session open;
- overnight high, low and midpoint;
- RTH open;
- Opening Range and Initial Balance;
- custom RTH/full-session/week VWAP plus configurable deviation bands;
- confirmed previous day and previous week;
- Fibonacci retracements and symmetric range projections;
- confluence clusters.

## Session and VWAP integrity

RTH identity uses the configured local session date rather than assuming an out-of-session chart bar exists. Full-session and overnight identity use `time_tradingday`, so the daily CME maintenance gap still creates a new trading session.

This prevents the former failure where an RTH-only chart could carry Friday's VWAP into the next trading day, or a futures chart could carry a full-session VWAP across the maintenance break.

Dynamic VWAP state is reset with the VWAP anchor. Moving-reference rejection compares the previous close with the previous tracked VWAP/band value rather than the current moved value.

## OR / IB

The default OR is 15 minutes and IB is 60 minutes. Developing geometry uses the developing visual state; confirmed lines become solid after the collection window completes.

## Confluence

Nearby references are grouped with tick- or ATR-aware maximum price span and ranked using capped reference-family weights. The default minimum is two families; this is a redundancy heuristic, not statistical independence. The normal label is intentionally short (`CONFLUENCE ×N`). Detailed contributor names are optional.

Clusters summarize calculated proximity. They do not prove resting liquidity.

## Recommended setup

```text
Market: active NQ/MNQ or ES/MES contract
Chart: 1–15 minutes
Extended hours: enabled
Timezone: America/New_York
Full session: 18:00–17:00 ET
Overnight: 18:00–09:30 ET
RTH: 09:30–16:00 ET
VWAP anchor: RTH or Full Futures Session
```

## Reading the chart and dashboard

The default view retains the important reference levels without an opaque Opening Range fill or prices appended to every tag. Compact abbreviations can be switched to descriptive labels and prices in settings. The HUD shows Opening Range and Initial Balance widths, the selected VWAP anchor and data status. Enable **Detailed dashboard** to see the active session and most recent interaction.

| Reference | Meaning and use |
|---|---|
| ORH / ORL / ORM | High, low and midpoint of the configured opening range (15 minutes by default). Developing values are not final until the window closes. They mark initial price discovery. |
| IBH / IBL / IBM | High, low and midpoint of the first 60 minutes by default. A move outside the IB may indicate expansion, but does not establish continuation by itself. |
| ONH / ONL / ONM | Overnight range high, low and midpoint. The overnight session is defined by the configured futures schedule; the midpoint is optional. |
| PDH / PDL | Confirmed previous-day high and low, from the selected exchange daily or custom RTH basis. |
| PWH / PWL | Confirmed prior-week extremes. These are structural references rather than forecasts. |
| Session Open / RTH Open | First valid price of the configured session. |
| VWAP | Volume-weighted average of the chosen source (default HLC3) since the selected anchor. The distance from VWAP describes location relative to weighted traded prices. |
| VWAP ±1σ / ±2σ / ±3σ | Dispersion bands, using weighted centered variance or equal-bar variance as selected. They are not guaranteed statistical coverage or automatic reversal zones. |
| Fibonacci (optional) | Retracements and symmetric projections of the selected measured range, not independently observed order flow. |
| Confluence clusters | Groups of nearby references; related references belong to common evidence families. Their score is heuristic, not a win probability. |

Use data warnings to identify unsupported symbols, incomplete session data or stale quotes. Optional acceptance/rejection events describe confirmed interaction with a reference, not instructions to trade.

## Alerts

Confirmed alerts cover accepted-above, accepted-below, bullish rejection and bearish rejection. Optional JSON telemetry uses the same confirmed state engine.

## Limitations

The script is designed for futures. RTH references can be inspected on SPY, but futures-session/overnight semantics should not be treated as authoritative there; use Options Levels for SPY options workflows. Continuous-contract adjustments can change historical references, and coarse charts reduce OR/IB timing precision.

## Performance and compatibility

The A1 mathematical specification and preview version are unchanged. Trackers for input-disabled reference families and disabled interaction engines are bypassed for the entire execution; enabled trackers retain consecutive historical execution. Research sums run only when their input is enabled. Daily/weekly requests already use tuples and remain unchanged. The two VWAP moment accumulators remain unchanged. Time markers reuse calendar fields, cache the four timestamps for each local date, and update only the current date's contiguous marker-label suffix. Hidden confluence names are not concatenated. These optimizations do not establish PineTS live numerical correctness or guarantee a particular runtime improvement. See [performance testing](../pine-performance.md).
