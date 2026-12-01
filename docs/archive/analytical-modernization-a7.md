# A7 mathematical and performance audit

Reviewed base: `f64c3704fe9e2d3370bba0209506a3656689d41d` on `feat/vela-modernization`.

Status: proposed audit patch; hosted Pine and SDK integration verification pending. No trading-performance or profitability claim. A7 retains existing script names, manifest versions, default setup qualification thresholds and release status. Native previews are not promoted to full Pine equivalents.

## Scope and findings

Source inspection covered the seven public Pine builds, development Pine probes (including footprint), native calculation modules, registration adapters, fixture generators, playground, test/tooling configuration and relevant methodology documentation. This is a targeted source audit, not a formal proof or exhaustive execution of every configuration. Existing Vela repro scripts remain intact because their job is to detect platform behavior.

| Component | A7 change | Remaining validation |
| --- | --- | --- |
| Futures Levels (Pine) | Only accumulate the selected deviation moment; weighted VWAP mean unchanged. | RTH/full-session/week, weighted/unweighted, zero volume, DST, confirmed ranges, alerts and family caps on both runtimes. |
| Futures Context | Nominal RTH slot capacity matches chart interval; constant-time session-local crossing count. | Live revision/commit equivalence, RVOL warmup and external feed availability; realized volatility includes observed session gaps by design. |
| Options Levels | Remove expired chronological pivot prefix without scanning surviving records. | Reaction shortlist and full research results, zone transitions and bounded-window reload dependence; feed differences remain. |
| Options Context | Right-size nominal RTH history arrays; custom schedules retain conservative allocation. | Confirmed HTF values, freshness, local participation, 1–59-minute chart guard and low-coverage confidence. |
| Futures Profile | Stop accumulating invalid/overflowed TPO maps; skip disabled estimated-volume stats and refresh on validity transitions. | Current/previous TPO mass, value area, IB and profile shape; estimated volume is not native volume at price. |
| Futures Setups / Research | Replace per-candidate objective arrays with scalar minimum; cache directional pool objective per bar; avoid non-intersection objective scans; reuse active trade count; censor malformed/timing-invalid outcomes. | Positive-sample selection, score calibration, identical selected events, lifecycle/outcome accounting and runtime. |
| Footprint preview | Reject bars with incorrect duration or session alignment. | Full session coverage, row/delta conservation, entitlement, feed provenance; remains experimental. |
| Native market-data / session-levels | Reuse clock and require consecutive nominal weekday for prior RTH. | Real exchange calendar, holidays and official early-close schedule not implemented. |
| Native Futures Levels | Cache completed week extrema and current week readiness; invalidate incomplete carried VWAP; family-capped bounded-span clusters; contact-armed interactions and ATR warmup. | SDK rendering, live data callbacks, full Pine parity, event ranking and broader source coverage. |
| Native adapters, fixtures and playground | Keep interfaces and fixture generators intact. | Whole-series recompute still occurs on callbacks; do not cache by mutable array identity. Incremental engine with rollback/revision tests belongs to Phase B. |

## Mathematical contract and changed behavior

### Session and baseline integrity

The nominal US regular session is 390 minutes. For the exact default New York 09:30–16:00 settings, the allocated baseline slot capacity is ceil(390 / chart minutes), capped at the original 500 slots. Actual sessions still pass existing boundary/alignment guards; custom schedules retain the previous capacity. An early-close override never shrinks a persistent allocation. At five minutes, each nominal slot history array has 78 slots rather than 500, a reduction of 84.4% in slot capacity, not a measured execution-time reduction.

VWAP uses volume-weighted online mean and centered second moment; an unweighted deviation uses the population variance around the arithmetic mean while the plotted VWAP remains volume weighted. Pine computes only the requested deviation path. Zero volume contributes no weighted mass. No missing volume is synthesized.

The Futures Context crossing count is the session-local prefix at the current bar minus the prefix one window back (or the full prefix before the window fills). The previous-bar value is the starting state, preserving forming-bar revision semantics when the runtime implements Pine rollback correctly. Missing session coverage disables the count. Historical RVOL still compares with prior observations; no current-session sample is inserted before the prescribed commit point.

Native nominal prior RTH requires a complete preceding weekday. Friday-to-Monday is permitted. A completely missing weekday or abbreviated session is withheld. Without an authoritative exchange holiday calendar this deliberately withholds legitimate post-holiday references too. Native RTH carry can remain visible through overnight after a complete RTH, but is invalidated once incomplete RTH, a missing nominal day, or a missing close is established. This is a stricter data contract, not a prediction.

### Native confluence and reference interaction

The old native center-distance grouping could bridge levels wider than tolerance and inflate scores with closely related levels. A7 uses four families: prior day/week, RTH ranges/open, overnight/full-session open, and VWAP/bands. Fib inherits the anchor family. Each sorted cluster has raw price span at most tolerance, before display padding. For family f, let W_f be total contributor weight, C_f its weighted mean, and M_f its maximum contributor weight. Cluster center = sum(M_f * C_f) / sum(M_f); score = sum(M_f) + 0.25 * family count. Default minimum two families and two raw levels. This matches the principal A1 Pine confluence calculation; native tie ordering and available source/display controls can differ. Existing native callers retain their five-argument API, with optional family count and Fib anchor arguments.

An interaction requires ATR readiness and a baseline observation. Price must contact the reference tolerance before consecutive closes can qualify. The contact expires after 12 bars by default. A rejection requires prior-side context, overlap, close beyond the buffer and sufficient wick. Completed events disarm the contact; static price/source identity change resets it. No forming-bar event. ATR-mode clusters are withheld until ATR is ready. Native ranking and static move threshold remain the existing native definitions; this is not full event-for-event Pine parity.

### Options zone and context boundaries

Confirmed pivots are appended chronologically (same configured right window). An expired pivot can only precede unexpired pivots, so removing the expired prefix is equivalent to scanning all records. The shortlist and reaction model are unchanged. No new option-chain inputs, dealer positioning or option Greeks are implied. Context confidence and zone scores are heuristic, not calibrated probabilities. Existing confirmed higher-timeframe retention/coverage safeguards remain.

### Profile and setup integrity

TPO is a count of time-block visits to price rows. Value area expands from POC using adjacent counts; shape, IB and estimated volume preserve their prior definitions. An invalid session cannot recover missing earlier rows, so further TPO accumulation is unnecessary. Footprint session acceptance additionally requires a complete aligned chart interval; a bar can still have valid raw footprint data while the session is invalid. Separate row conservation and coverage checks remain. No use of OHLCV as a fake footprint.

Setup objective is the nearest known level strictly in trade direction. A scalar minimum is equivalent to the old array scan. Pool objective uses the same direction and current close for every candidate on the bar, and the pool registry is updated before the scan, so reuse it only within that bar. Non-intersecting candidates cannot qualify. No dynamic score/overlap cache is introduced. Both builds receive identical engine changes and the installer checks normalized parity. Risk, score/category minima, evidence weights, cooldowns, source timeframes, registry limits and research settings are unchanged. Malformed OHLC, missing timestamp, noncontiguous or nonstandard-duration outcome candles are censored rather than counted as wins or stops. MFE/MAE on terminal bars is conservative because intrabar order is unknown. A double-hit remains stop-first where applicable, not a claimed execution result.

The last user QQQ test showed 97 entry triggers, all first rejected by score/category; maximum score 49 vs threshold 80; peak HTF coverage 72%. This does not establish a bug in scoring or prove a lack of valid setups generally. No threshold is lowered. Calibration needs labeled, held-out market sessions and positive samples, not a visual target for signal frequency.

## Local evidence

- All five native calculation/fixture source blobs and the three existing native test blobs were verified against the reviewed GitHub base before changes.
- Actual TypeScript core: strict compilation succeeded. 50 Node tests passed (35 existing, including two corrected expectations for deliberately changed behavior, plus 15 A7 tests).
- 27 before/after complete-frame equivalence cases (1/5/15 minutes, normal/missing/early-close synthetic feeds, three anchors, previous-week Fib, state/confluence off, carry off) passed. These isolate calculations intended to remain unchanged.
- Eight independent Python reference tests passed. These exercise mathematics and edge-case contracts, not Pine execution.
- Native benchmark: 15,120 synthetic 1-minute bars, weekly VWAP and prior-week Fib, states/confluence off, Node 22.16.0; one warmup and five timed runs per version. Observed median 338.06 ms before, 190.88 ms after. This single local comparison measures compute only, not SDK render time or hosted performance; GC and machine variation apply.
- Pine changes are anchored to exact reviewed source blobs and relevant source excerpts/counts were checked using GitHub. Full checkout, hosted Pine compilers, and installed SDK dependencies were unavailable in this environment. The whole-repository installer and CI must still run on the user's clone. No claim of hosted compilation or full branch CI is made.

## Required platform regression and benchmark protocol

Use the same source revision, feed, instrument, settings, timeframe, candle type, extended-hours mode, history length and browser. Record cold load and three warm loads, alternating pre-A7 and A7. Compare confirmed outputs, not just appearance; use Data Window values where possible. Keep feed differences separate from code differences. Do not compare QQQ directly to NQ futures or BTC as if they are identical instruments.

| Test | Expected |
| --- | --- |
| Futures Levels: 1/5/15-minute NQ or QQQ; all deviation anchors; 09:45, 10:30 ET and early close | Complete windows only; numerical equality with baseline where formulas unchanged; correct current/prior labels and values. |
| Context: identical sample history, RTH and ETH, custom schedule, missing and zero volume | Same confirmed baseline counts, RVOL, crossing count and direction/quality under identical inputs; explicit unavailable evidence. |
| Options Levels: default shortlist then full research, 1/5/15-minute SPY | Same surviving pivot list and zones with same loaded history; stable confirmed lifecycle. |
| Profile: normal, incomplete and row-cap overflow; compatible vs objects | Valid profiles numerically unchanged; invalid sessions suppressed; estimated volume disabled remains unavailable. |
| Setups: NQ/MNQ or ES/MES; both builds, Lightweight then Standard | Same selected events and modeled entries/stops/targets; positive-sample count reconciliation, including gap and malformed-bar handling. |
| Setups timing: HTF on/off, identical data and history | Record three warm loads for each; HTF-off is diagnostic only and changes available evidence. No requirement to manufacture a trade. |
| Footprint: BTC/USD and supported futures where entitled | Raw row integrity, correct aligned coverage, no fake session profile; unsupported data remains unavailable. |
| Native SDK playground: each fixture, both previews, input change and revised final candle | SDK typecheck/build, correct frames, no duplicate commitments or stale reference; verify visual rendering independently. |

Run repository checks before committing. Native core benchmark can be repeated with `node development/benchmarks/a7-native.mjs` after `npm test`. To compare an old compiled build, pass the path to its `dist/typescript/core` directory (must be in an ESM package). Preserve exact fixture and settings. Do not claim hosted speedup until measured.

## Release gates

A7 is not a release sign-off. Remaining work includes positive-sample setup outcomes and daily/research parity, hosted Pine compilation/replay/live and reload tests, full SDK typecheck and playground build, measured Pine runtimes, holiday and early-close policy, cross-platform identical-feed tests, and data entitlement checks. TradingView free-plan limits and Vela execution or drawing bugs may remain. Phase A8 is presentation only; Phase B is full native implementation and incremental execution. No repository history or remote branch was modified by producing this patch.
