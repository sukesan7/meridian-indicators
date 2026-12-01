# Pine compatibility and modernization

[Documentation index](../README.md) · [Vela integration](../vela.md) · [Data integrity](../data-integrity.md)

## Scope

Pine is the primary public distribution format. Native TypeScript engines remain available for SDK hosts and will be revisited after the Pine analytical models are finalized. The existing free core scripts must not acquire mandatory footprint requests. Footprint-dependent editions, where justified, will have separate source files, manifest entries and documented entitlements.

## Observations recorded 2026-11-28

These are manual hosted Vela free-account observations, not automated parity or a claim of support across all markets.

| Test | Observed result |
|---|---|
| Futures Levels, QQQ 5m | Loaded; OR 7.90 and IB 9.16 matched TradingView; VWAP 643.34 versus 643.50; different data feeds and last interaction states |
| Simple persistent label | Visible in QQQ test |
| Transparent and future-offset labels | Visible on QQQ and BTC/USD |
| Persistent array-managed label | Disappeared shortly after initialization on QQQ and BTC/USD; reset temporarily restored it |
| Footprint aggregate volume/delta, Coinbase BTC/USD 5m | Available |
| Footprint rows and per-bar POC/VAH/VAL | Populated on Coinbase BTC/USD; exact row reconciliation not yet observed |
| Imbalance calls | Executed, nonzero imbalances not demonstrated |
| CVD | Rendered; reset visible; live numerical parity not verified |
| CME futures / equity footprint coverage | Untested; free CME access not available in tested account |

Upstream context: [PineTS PR 473](https://github.com/LuxAlgo/PineTS/pull/473) (open at review time) and [Issue 502](https://github.com/LuxAlgo/PineTS/issues/502) (closed as duplicate) describe incomplete live rollback of collections and drawings. The array-label reproduction is consistent with this class of defect, but its exact cause and whether the proposed patch fixes it remain unverified. Do not treat successful historical rendering as proof of correct live state.

## Source audit

| Script | Observed risk areas | A0 action |
|---|---|---|
| Futures Levels | Fixed live/reference/Fibonacci label arrays; dynamic event, marker and cluster pools; fixed reference/Fibonacci line arrays; confirmed interaction state | Replace only the 24 fixed label handles with individually persisted handles. Keep dynamic pools and line arrays for targeted follow-up. |
| Futures Profile | Dynamic box, line and label pools with trim/delete helpers; confirmed profile accumulation | Test drawing counts and profile values across repeated live ticks and reload; no speculative rewrite. |
| Futures Setups Daily and Research | UDTs containing drawings, arrays, lifecycle mutation, confirmed candidate/zone/trade state; research candidate label pool | Test live versus fresh state, preserve approved daily/research parity. |
| Futures Context | Confirmed same-time slot history; multi-symbol and higher-timeframe inputs | Compare live/reload and session-boundary values. |
| Options Context | TradingView/ta/12 import, higher-timeframe inputs, confirmed state | Verify import portability; replace only with tested mathematical equivalents during modernization. |
| Options Levels | Zone UDT state, confirmed cluster rebuilds and break/flip transitions; last-bar rendering | Verify live/reload and zone state transitions; no fixed label array identified in this audit. |

A0 is a compatibility candidate, not a release. Existing indicator versions and calculation logic remain unchanged. Bump the Pine version and matching metadata only after platform acceptance and before release.

## Diagnostics

Development scripts are outside `src/` and are not part of the public indicator catalog. Copy each raw script separately into a temporary editor indicator.

- [Array-label reproduction](../../development/pine/label-array-repro.pine): compare persistent direct and array-stored labels over repeated updates.
- [Fixed-label helper](../../development/pine/label-helper-repro.pine): validate the exact alternative pattern (returned handle, setters, text-only style and future offset); toggle visibility and change offset.
- [Live array state](../../development/pine/archive/live-array-state.pine): two differences from a 20-bar SMA should remain zero within floating-point tolerance after warmup; compare repeated live updates, reload and new bars. An apparently correct confirmed path must still be checked on both platforms.
- [Footprint integrity](../../development/pine/footprint-integrity.pine): compare row totals to bar totals, check delta arithmetic and observe nonzero imbalances. Run with matched row widths, data sources and timeframes. This does not establish exchange aggressor classification accuracy.
- [Confirmed CVD](../../development/pine/confirmed-cvd.pine): compare closed-bar values across reload, ticks and day resets; the observed prefix can be partial and missing bars are counted only when present in chart history. No complete-session guarantee.

## Acceptance before broader modernization

1. Compile all seven public Pine sources on TradingView and hosted Vela, recording failures instead of assuming compatibility.
2. For Futures Levels, run the helper reproduction, then the candidate indicator with horizontal labels enabled; enable Fibonacci and prior-period labels. Compare every label and level with the unmodified source. Check toggles, pan, zoom, reload, repeated ticks, next-bar transitions, RTH end and overnight resets. Keep enough right chart margin. Use QQQ for visual compatibility and a supported CME feed for futures semantics.
3. On live BTC/USD, compare both array diagnostics across repeated same-bar ticks and a new bar, then reload; record timestamps, source/runtime versions if exposed, screenshot and exact numerical differences.
4. On supported BTC/USD and US equity charts verify footprint row reconciliation and compare against built-in footprint with identical settings. Confirm coverage and lookback; do not replace missing volume with zero. Futures coverage requires an entitled data feed.
5. Verify dynamic arrays/UDTs and drawing pools separately for Profile and Setups. Confirmed writes are a candidate mitigation, not proof of runtime parity. Do not change numerical arrays indiscriminately or assume `varip` is a rollback fix.
6. Run repository Python tooling, TypeScript tests/typecheck and playground build. Static checks are not Pine compilation.

## Branch sequencing

A0: compatibility and diagnostics. A1–A6: Futures Levels, Options Levels, Futures Context, Options Context, Futures Profile, Futures Setups (both builds). A7: Pine validation. B1–B6: native TypeScript feature ports and expansion. C: cross-platform release verification and merge. Standalone additional indicators are separate scope after the existing catalog is solid.

## A0.1 follow-up — hosted Vela observations, 2026-11-28 ET

- Fixed independent label helper rendered on QQQ; updated Futures Levels tags appeared, but the PDH tag had no associated visible line. Independent dashed line remained visible while its array-managed counterpart disappeared on QQQ 5m.
- Array Integrity Audit V2 initially passed, then failed on QQQ (both absolute errors 0.0065, tolerance 0.00001). On Coinbase BTC/USD 5m, observed both passing at near floating-point precision, followed by failures (live error 53.2545, confirmed error 8.4605); confirmed status sometimes stayed passing. This establishes disagreement with the SMA reference, not its exact cause.
- BTC/USD footprint rows reconciled in the observed snapshot (six rows, four buy imbalances, one sell imbalance). QQQ returned unavailable on the tested weekend; regular-hours coverage remains unverified. Confirmed CVD rendered on BTC/USD but reload parity is unverified.
- [Line-array reproduction](../../development/pine/line-array-repro.pine) , [fixed-line helper](../../development/pine/fixed-line-helper-repro.pine) and [array integrity V3](../../development/pine/array-integrity-v3.pine) are follow-up diagnostics. V3 compares both arrays and the SMA against direct history indexing; it still depends on the runtime's history indexing and confirmation flags.
- A0.1 replaces 13 fixed line handles (four prior-period, nine Fibonacci) with individual persistent handles, preserving analytical calculations and A0 tags. Dynamic drawing pools remain unmodified. Verify the exact helper pattern and actual lines in both platforms before acceptance.
- Hosted Vela live numerical parity remains a release blocker for affected indicators. Confirmed-bar gating alone is insufficient evidence. Core Pine modernization may continue on TradingView, with hosted Vela compatibility explicitly conditional on validation or an upstream fix.

## A1 analytical candidate

The fixed PDH line and labels were observed rendering on QQQ after A0.1. A1 uses previous-bar scalar state for fixed reference interactions and VWAP, plus fresh non-persistent arrays for current clustering. The fixed state selection itself is scalar. This reduces reliance on mutable collections but does not establish live PineTS parity. Dynamic drawing pools and built-in/history-series semantics still require tests. See the [Futures Levels guide](../indicators/futures-levels.md).
