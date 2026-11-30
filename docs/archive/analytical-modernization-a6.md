# A6 — Futures Setups analytical preview

## Scope and compatibility

This preview modifies the existing two standalone Pine v6 scripts together. It preserves FVG/IFVG, OB/BB, liquidity pools, VWAP, RSI, z-score, SMT, opening-range, RVOL, directional qualification, structural stops and target milestones. It does not add a new trading strategy, direct communication with other indicators, or footprint requests. The experimental A5.1 footprint companion is unchanged, ensuring that standard scripts do not incur the footprint entitlement restriction. Native SDK integration, additional footprint-aware qualification, full exchange calendars and comprehensive statistical calibration remain separate work.

## Causal rules

- A BOS/MSS crosses the swing known on the previous chart bar; the origin timestamp is consumed so repeated recrosses cannot issue another break for that same pivot.
- HTF payloads carry the confirmed source candle closing timestamp, must be nonfuture and at most one source period old at registration, and may be consumed once per source call site. Equal/lower timeframe zone sources are excluded. FVGs require adjacent observed bars; gaps cannot become ordinary three-bar FVGs.
- Structure qualification is bounded by the existing wall-clock same-leg structure validity setting and must match the current trend direction. The earlier immediate-bar and zone-leg flags remain in the source but do not independently extend this bound. Sweep > structure > displacement points require strictly ordered chart bars, not inferred within-bar order. The full chain can optionally be a mandatory gate; it is off by default. The first-touch entry mode now requires the first distinct post-detection touch. Entry is always modeled at the confirmed chart close, even in first-touch mode.
- Expired zones are not transformed into new IFVG/BB records. Newly created zones cannot be invalidated or counted as interacted with on their detection bar. Zone eviction is deferred until after setup selection so insertion cannot shift the selected index; terminal records are preferred for eviction. Active capacity eviction is counted. Historical zone state and drawings remain capacity bounded.
- SMT uses gap-preserving, timestamp-aligned peer pivots; missing symbols are tolerated. Alignment is a necessary, not sufficient, condition for matched swing interpretation. SMT remains an OHLC proxy.
- Opening Range requires exact 09:30 NY start, contiguous confirmed bars and exact configured end. A missing or oversized final bar invalidates the range. This model assumes the existing 09:30 opening configuration; custom RTH windows do not redefine OR start. The optional one-date override restricts regular and signal windows only.

## HTF regime and missing evidence

The five requests return prior confirmed HTF values and source timestamps. The full regime score requires history of at least 51 source candles and valid ATR, EMA, RSI and VWAP. Independent scalar call-site states retain only newer confirmed observations for up to two source periods; old and future-dated observations cannot replace them. This is elapsed-clock freshness, not an exchange calendar. Available weights are normalized; the optional coverage gate and coverage-scaled regime points avoid assigning full weight to limited evidence. A 5-minute chart excludes the same-timeframe 5-minute component from possible HTF coverage. The eight original request sites now return 117 tuple elements in total, below TradingView's published 127 limit. Hosted PineTS handling of function-local scalar persistence remains to be tested. Daily and weekly objective references retain the prior implementation and still need gap/coverage audit.

Same-time RVOL retains the original slot-based ring buffer; storage now scales with configured sessions, invalid volumes and repeat timestamps are not written, and disabled/missing RVOL does not earn the local volume boost. It still uses persistent collections and does not provide an exchange-calendar-aware baseline. Vela collection rollback is an outstanding A7 risk.

## Performance and rendering

Default expensive zone registry window is 2,000 evaluation bars plus 500 warmup bars, while context and RVOL continue processing loaded history. Use zero for full history. With fixed lifetimes, expensive zone scoring is restricted to intersecting zones and the last confirmed bar; score-adjusted lifetime mode retains scoring every eligible bar. Nonintersecting historical research scores can therefore remain old until refreshed. The overlap scan exits at the existing 25-point cap. Pool objective scans only run on entry-trigger bars; active-trade counts are reused for qualification. These are workload bounds, not measured speed improvements.

The Compatible renderer avoids dynamic drawing creation and shows historical signal markers plus newest-active setup entry, stop and 2R plots. Chart objects retains the existing extended chart view and can expose drawing lifecycle problems on Vela. Both builds preserve the same qualification logic. Neither eliminates persistent analytical UDT arrays; count reconciliation cannot prove row-level correctness. The moving window can change initialization on reload and cumulative statistics during uninterrupted live use.

## Modeled outcomes, not executed trades

The entry reference is the qualifying confirmed candle close. Intrabar high/low from the entry candle is never used to resolve that setup. Stop, 1R, 1.5R and 2R references remain fixed. The model holds the entire hypothetical position until stop, 2R or timeout. The 1R and 1.5R milestones are touches, not partial fills or booked profits. The deadline is aligned down to a whole chart interval.

| Situation | Modeled treatment |
|---|---|
| Contiguous bar opens beyond stop | Exit at its opening price, permitting loss beyond 1R |
| Contiguous bar opens beyond 2R | Exit at 2R (no favorable price improvement assumed) |
| Both stop and 2R touched, open between them | Stop first; count as ambiguous |
| Only stop touched | Stop price |
| Only 2R touched | 2R price |
| Deadline bar closes without stop or 2R | Close price |
| Missing candle, invalid OHLC or bar crossing deadline | Censor; no realized R assigned |

Gross R = direction × (exit − entry) / abs(entry − stop). Net R = gross R − (configured round-trip cost ticks × minimum tick / initial risk). Default cost is zero; configure an appropriate estimate for the instrument. This is not a broker simulator, execution backtest, bid/ask model or fill guarantee. No partial fills, commissions schedule, size, market impact, queue priority or capital constraints are simulated. Stop-first is a conservative convention only for unresolved OHLC ordering. An open gap across missing timestamps is censored rather than inventing fills.

MFE and MAE (both reported as nonnegative observed magnitudes) use entire nonterminal bars, and the known modeled exit movement on terminal bars. Unknown terminal-bar extremes are not attributed to the position; they are lower bounds on excursion under the model, not exact intrabar MFE/MAE. Time exits at a bar close include that full bar. A still-active setup is neither a winner nor a loser.

## Research table

Score buckets: below 60, 60–69, 70–79, 80–89, 90–100. The table shows confirmed qualified signals, resolved observations and mean net R over resolved observations; censored and active observations are not included in the mean. Default minimum score 80 intentionally leaves lower bins empty. It does not evaluate rejected candidates or establish score calibration; lowering the threshold changes the population, competition for active slots and selection. Score is an evidence heuristic, not a probability. A positive mean is not evidence of future profitability, particularly with censoring and limited samples. Count reconciliation compares signal and outcome accounting and bucket totals, but is not a full numerical integrity proof.

## Verification status

Reviewed branch: `c8ffa8dbccc3f91d4641abf2ec273b0eca3ad494`. Both source blobs were fetched using the GitHub connector and original parity checked. Source transformation anchors were inspected against the actual source. Package tests cover independent reference outcomes, freshness, session coverage and installer refusal, but are not actual Pine execution tests. The complete source was not cloned into the container; full transformed-source compilation, performance, rendering, collection integrity and controlled cross-platform parity are pending. No remote writes were made.

## References

- [TradingView — Other timeframes and data](https://www.tradingview.com/pine-script-docs/concepts/other-timeframes-and-data/)
- [TradingView — Strategies and broker-emulator assumptions](https://www.tradingview.com/pine-script-docs/concepts/strategies/)
