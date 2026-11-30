# A5.1 — Profile performance and runtime compatibility

A5.1 retains the A5 session/IB boundary rules, TPO row limits, count conservation, volume conservation and existing auction classification. It changes when expensive analytics run and adds an alternative renderer. The footprint companion stays experimental and separate from the free-plan standard indicator.

## Standard profile

- `Recent profile analytics bars` defaults to 600. Earlier bars still build session references, maps and IB history, but do not run the expensive full-profile statistical calculations. Set 0 for unrestricted analytical history. This deliberately limits historical classifications and events; it is not a promise of identical historical alert/replay results. A reload can move the history boundary. Suppress artificial events on entry to the window.
- Cache TPO result fields individually as scalar variables. Update current statistics on opening, active-block range changes, block commits, coverage/overflow or completion changes, entry to the analytics window, and on the last bar. Prior statistics refresh at rollover, window entry, data availability changes and last-bar execution. Revalidation at the last bar avoids hiding a current collection discrepancy behind an immutable cache. Recompute profile shape when the distribution or confirmed IB inputs change. Estimated-volume statistics refresh with confirmed volume processing or invalidation, when enabled.
- Single-print touch alerts inspect only interior single-count rows intersecting the candle rather than rebuilding a zone array on every historical bar. The full previous single-print zone list is rebuilt for the old chart-object renderer only when it is needed. The same inclusive row-edge overlap definition is retained.
- Compatible mode uses ordinary series plots and one screen-anchored grouped TPO table; it does not use persistent box/label/line collections to render the profile. Current and prior profiles each show up to 12 grouped price bands, with maximum TPO count per constituent row (not sum), normalized to their maximum row count. The original chart-anchored renderer remains opt-in. Plots-only mode is available for diagnosis. The grouped table is a different presentation, not a chart-anchored histogram. Estimated-volume levels can be shown in compatible mode; its histogram, single-print drawing boxes and other original annotations remain in Chart objects mode.
- All displayed profile references depend on the existing A5 coverage and total-count conservation gates. A failure with the compatibility renderer points toward analytical state or data rather than dynamic box handles alone. Scalar caching is not a fix for corrupted persistent numerical maps; it also cannot detect every possible row redistribution with unchanged totals. Verify after reload and on live confirmed bars. If necessary, next step is a local reconstruction from confirmed observations independent of persistent maps.

## Footprint companion

The user audit returned code 0, nine rows, mintick 0.01 and row size 10. The previous A5 companion defaulted to US RTH and 100 ticks. It also combined row qualification and session admission, making the `accepted / missing` counters insufficient for diagnosis. A5.1 uses Auto session selection (crypto UTC day, otherwise US RTH), with configurable manual override. Auto tick sizing is 1000 ticks for crypto and 100 for other instruments; this is a preset, not adaptive volatility-based row sizing. Use a manual override for unusual instruments.

Row validation uses the same width, grid, ordering, nonnegative volume and provider-total checks as the passing rejection audit. Row-level results are evaluated independently of session coverage, and confirmed valid individual-bar POC/delta can be reported even when aggregate coverage is broken. Session accumulation still requires the exact opening and contiguous confirmed bars. Once a session fails coverage, later raw-valid bars are counted as blocked, not presented as a recovered full session. Counters reset at the next observed session. Session map totals and delta must reconcile; the error checks remain in place. No estimated volume substitutes for provider footprints.

| Code | Meaning |
|---:|---|
| 0 | No recorded failure; check coverage and conservation separately |
| 1 | Missing footprint object |
| 2 | Empty rows |
| 3 | Too many rows in a bar |
| 4 | Invalid row or price |
| 5 | Row width mismatch |
| 6 | Price grid mismatch / invalid row size |
| 7 | Ordering or duplicate row failure |
| 8 | Invalid buy/sell volume |
| 9 | Provider row total reconciliation failure |
| 10 | Missing/misaligned session opening |
| 11 | Later gap or invalid bar boundary |
| 12 | Aggregate session price-row span exceeds cap |
| 13 | Observed session ended before qualifying close |
| 14 | Session profile computation/reconciliation failed |

Current row code may describe a forming bar; session counts use confirmed bars only. Raw valid = accepted + blocked. Rejected counts processed bars failing row checks; missing chart candles are identified by timestamp coverage, not counted as rejected footprint objects. The first failure is latched for the session. Code 14 may be temporary if the currently computed profile cannot be reconciled. Zero does not establish the existence of a session or positive volume. Bar-level POC fallback markers are not an estimate of the session POC.

## Release gate

Compare matched confirmed bars on TradingView and Vela using equivalent data and inputs, check conservation and exact IB timing, and record cold load and reload. Test native footprint bar references against Vela with identical row size. Confirm UTC day coverage from midnight for BTC/USD; a five-minute full UTC day has 288 bars. A normal US equity RTH has 78. Do not treat unavailable data as zero or remove integrity checks. Keep A5.1 in preview until hosted compilation and actual execution are verified. TradingView Free cannot run the footprint companion due to the plan restriction demonstrated by RE10144; the core script contains no footprint request.
