# A2–A4.1 compatibility and performance notes

## Hosted Vela observations

The primary SPY 5-minute timeframe audit returned 300 seconds and intraday flag 1. A minimal fatal guard followed by a daily request returned `Unexpected non-intraday context`. Without the fatal guard, a confirmed daily-close plot rendered and displayed 716.75 in the supplied screenshot. The main-timeframe audit returned 300 in the chart context, but both the requested `timeframe.main_period` and ordinary `timeframe.in_seconds()` returned 86400 inside the daily request. This indicates a main-context identity mismatch relative to expected Pine behavior. The exact runtime internals and numeric parity of the daily data are not independently verified.

The Options indicators now use ordinary context-local timeframe checks solely to gate session processing, plots, zone reconstruction/rendering and alerts. There is no fatal guard that could abort a valid chart while evaluating a higher-timeframe expression. Options Context supports minute charts below 60 minutes; Options Levels accepts minute-based intraday charts, with the existing alignment checks still applying. HTF calculations remain intact; the patch does not depend on `timeframe.main_period`.

## Options Levels workload

The default historical zone reconstruction window is 300 chart bars, and the periodic refresh default is 6 bars. The existing event-driven rebuild triggers remain. Structural references, pivots and historical reaction inputs still process the loaded dataset. A first-window seed rebuild is attempted at the first confirmed eligible bar. Alerts are suppressed on the first eligible bar to avoid synthetic initialization events.

This is a bounded historical reconstruction mode, not a mathematical equivalence claim about historical zone lifecycle. A zone established before the reconstruction boundary can have different current state or selection after reload; the boundary changes when the dataset changes. Use 0 for full historical reconstruction when studying historical path-dependent states, subject to execution limits. Compare multiple window sizes to evaluate sensitivity. The default 300 was chosen as a conservative performance starting point rather than a measured optimum.

The reaction engine precomputes rolling extrema and count of valid, contiguous outcome observations on every bar. At a historical contact offset `i`, the completed outcome window ends at offset `i - reactionWindow`. It excludes the contact itself, and yields the same favorable/adverse excursions as the original per-observation max/min loop, provided history indexing is correct. Candidate-dependent close-side persistence still needs its own loop. Non-overlap/cooldown and neutral-prior formulas are unchanged. The local tuple assignment now explicitly transfers returned metrics to the outer candidate-scoring variables rather than shadowing them. The corrected evidence propagation can change scores compared to A2 and must be validated.

## Manual early-close override

Three indicators expose a one-date override (YYYYMMDD, hour, minute) in their session settings. Disabled by default (date = 0). If the date matches and the cutoff falls strictly inside the configured regular session, bars at or after that cutoff are outside RTH; bars straddling the close are excluded. The expected session endpoint is also shortened, allowing complete prior-session references where implemented. Both Context indicators exclude this date from their normal same-time baseline commits. Futures Context tracks the preceding session's expected number of slots separately rather than inferring it from the next session. During the shortened day itself, displayed RVOL compares available slots against normal historical sessions; the early closing auction may be atypical.

For the November 27, 2026 US equity test, use date 20261127 and 13:00 local exchange analysis timezone (America/New_York). The 09:30–13:00 window contains 42 aligned 5-minute bars, versus 78 for a normal 09:30–16:00 session. Post-close candles must not contribute to RTH aggregates. Other dates remain governed by the ordinary configuration. This is not automatic holiday handling, does not address multiple exceptional dates, and does not modify Futures Levels. A suite-wide exchange calendar remains a separate release requirement.

## Futures Context diagnostics

Staleness now takes precedence over the live flag. Intermarket status distinguishes no returned peer values from warming/filtered data. Three Data Window flags indicate enabled peers with a nonmissing price and matching timestamp. They diagnose only current alignment, not a complete regression window. No peer calculation formulas or feed identifiers are changed by this follow-up.

## Outstanding release gates

- Pine compilation and hosted execution of the patched previews.
- Actual Options Levels free-tier timeout resolution and comparative performance measurements.
- Vela `last_bar_index` correctness; bounded-history sensitivity and live/reload equality.
- Complete volume-history and intermarket validation against identical data.
- Automatic holiday and shortened-session calendar, including Futures Levels.
- Upstream PineTS collection-state integrity and dynamic drawing compatibility.

The diagnostic scripts intentionally include a fatal-guard reproduction that is expected to fail on the affected Vela runtime. These scripts are development fixtures, not public catalog indicators.
