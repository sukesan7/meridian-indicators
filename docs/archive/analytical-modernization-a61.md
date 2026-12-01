# A6.1 — Futures Setups execution and compatibility

A6.1 is a preview for the existing daily and research builds. Qualification gates, original source weights, freshness limits, modeled stops/targets, outcome accounting and score thresholds are retained. It adds bounded history, a conditional request path, invariant authority caching, and diagnostics. No footprint requests are introduced.

## Budgets

| Preset | Evaluation bars | Registry warmup | HTF per-source cap |
|---|---:|---:|---:|
| Lightweight | 500 | 250 | 600 |
| Standard | 2000 | 500 | 1600 |
| Research | 5000 | 1000 | 3500 |
| Custom | input | input | input |

The script declaration defaults to 3000 calculated chart bars. On TradingView adjust Settings → Inputs → Calculation → Calculated bars for longer runs. Standard needs at least 2500; Research at least 6000, plus extra prehistory for context and same-time RVOL. If Vela ignores or rejects the declaration or dynamic request branches, report the error and runtime version rather than assuming parity. A bounded window can change zone initialization, long-lived zones, EMA warmup, RVOL sample availability, and trade selection. Zero custom evaluation or request budget means full available history for that specific layer, not a guarantee of unlimited main chart history.

HTF request budget is the smaller of the preset cap and ceiling((evaluation + warmup) × chart minutes / source minutes) + max(200, 3 × ATR length), except full evaluation uses the cap and a zero cap delegates to full history. It is a heuristic, not guaranteed sufficient source history. Prior-day and prior-week requests use 30/60/120 bars by preset. SMT is skipped when disabled; equal and lower HTFs are skipped. Disabling all HTF requests is an explicit local-only diagnostic, not an equivalent strategy. No unavailable data is synthesized. Daily/weekly price requests remain present because they supply structural evidence. Same-time RVOL allocation is zero when disabled, and original sample requirement is retained.

The cache stores only immutable authority points for each registered zone. Dynamic overlaps and lifetime-sensitive calculations are not cached. The unused best-pool scans are removed; disabled pool proximity scans are skipped. Evidence strings are omitted for untouched historical zones when compatible rendering is used; scoring and expiry calculations still execute as required. No runtime benchmark or Pine compilation is claimed.

## Diagnostics

The middle-right diagnostic table is optional. Counts cover the evaluated signal window and configured session. Touches count distinct new zone interactions; scored counts zone/bar interactions, not unique zones. Entry triggers count candidates satisfying the trigger rule before the rest of the gates. Rejections are mutually exclusive first-failure categories (score, structure/chain, HTF coverage, risk/objective, lifecycle). Qualified counts all eligible candidates; selected counts actual modeled setups (one per selection bar). They may differ legitimately. Accounting checks triggers = sum of rejected + qualified, and selected <= qualified; no sample is not a pass. Neither a diagnostic dot nor a scored candidate is a trading signal. Research output counts remain separate.

HTF peak RTH coverage is calculated over evaluated confirmed RTH bars, not the last stale/closed candle. For each source, state 0 missing; 1 raw timestamp matches retained observation; 2 held; 3 expired; 4 future timestamp; 5 insufficient regime input; 6 disabled/ineligible; 7 older timestamp (when no valid held observation). State describes usable evidence, so held may mask a raw anomaly; inspect raw readiness and raw source age in Data Window. Readiness code 0 all original inputs ready; 1 fewer than 51 source closes; 2 missing/nonpositive ATR; 3 missing EMA50; 4 missing RSI; 5 missing VWAP. Missing readiness code means no returned payload. The original 2× timeframe retention limit is unchanged; expired observations excluded. Age uses chart bar opening time and confirmed source close timestamp. Negative raw age indicates future timestamp. Do not bypass the checks to get a nonzero score.

## Validation

Use QQQ 1m with unsupported-symbol allowance on. Match dates, timeframes, presets and inputs between builds. For Nov 27 2026 enable the existing 13:00 ET early-close override. Prefer a normal full session as well. Start with Lightweight, Compatible, SMT off, fixed lifetimes, no optional candidate dots. Record loading time on each platform. Then enable dots and inspect candidate counts. For diagnostic testing only, use the previously agreed 50 score / 2 categories and disable mandatory structure/displacement, stop limits, objective distance and minimum HTF coverage. If no qualified signals but triggers and rejection counts are nonzero, the engine is explaining rejection rather than proving a rendering failure. Compare Research and daily actual signals and Research accounting on the same confirmed history. Repeat with HTF requests disabled to isolate secondary-context overhead. Restore analytical settings before any practical use.

Outstanding: hosted compilation, exact runtime performance, HTF availability/secondary-context correctness, numeric state/reload parity and A7 exchange-calendar validation. The patch cannot prove that HTF coverage will be nonzero on Vela. All observed failures and status codes should be recorded before relaxing validation.
