# A2–A4 analytical modernization

These Pine previews preserve existing product roles and charts. Options Levels describes underlying reaction zones; Futures Context describes futures market conditions; Options Context describes directional environment on the underlying. No option-chain, footprint, DOM or external data dependency is introduced. The native TypeScript versions are not modified. The updated Options Levels TypeScript preview is not feature-equivalent to this Pine version.

## Shared rules

- Use standard time-based candles. A configured daytime session needs matching open/close timestamps, uninterrupted observed price data, and nonmissing nonnegative volume for volume-based measures. Non-aligned intervals and unavailable history are withheld. No automatic holiday or early-close schedule is assumed.
- Weighted VWAP: update total weight W, mean m and centered M2 with delta = p - m_old, m_new = m_old + w/W_new * delta, M2_new = M2_old + w * delta * (p - m_new). Population deviation = sqrt(M2/W). Zero volume does not move the mean. Anchors are based on preceding scalar state, not accumulated intrabar mutations.
- RVOL: bar and cumulative volumes are compared separately to historical observations of the same slot, not a trailing ordinary SMA. Both Context indicators commit the preceding session at the next RTH start; the current day is excluded from its own baseline. Futures Context may accept complete valid prefixes when the user opts out of incomplete-session exclusion; Options Context requires a complete session. Sample size is reported. A missing baseline is not low participation.
- Peer residuals: return = log(close_t / close_previous), beta = corr * sd_chart / sd_peer from the preceding paired return window, residual = chart horizon return - beta * peer horizon return; z-score uses preceding residual history. Exact same-time paired observations required; no forward filling. No causal relationship is inferred.
- Zone scores, context confidence and regime confidence are heuristic evidence measures. No calibration, backtested edge or trading return is claimed.

## Verification strategy

1. Compile each Pine script in TradingView. Use QQQ and SPY five-minute standard candles with regular and extended sessions, then test Futures Context on NQ/ES with appropriate feeds. Check 1m/5m/15m and invalid OR alignment (e.g. 30m and a 15m OR).
2. Compare each indicator against the prior version in the same symbol/session/feed. Differences in reaction ranking, previous-week reference basis, cumulative participation, and context confidence are intended. Independently check the numbers, not just visual similarity.
3. Options Levels: verify RTH start, premarket missing behavior, daily ATR, OR, equal-high/low observations and a zone's accepted/rejected/broken/flipped state. Confirm alerts occur only on confirmed bars. Test manual Event AVWAP and automatic earnings only on a supported feed. Check no expired flip can activate.
4. Futures Context: verify same-time volume and cumulative volume against manually sampled past sessions, including an intentionally incomplete history; compare peer timestamps and residual values on chart/peer data. Disable peers and check that the chart still runs. Check RTH reset and missing volume do not create spurious compression or quiet-volume signals.
5. Options Context: verify RVOL warmup, baseline sample counts, first regular bar, prior/current session isolation, partial volume and live projection, and HTF coverage when only some timeframes are available. Compare closed-bar values with the old indicator only as a qualitative reference because its RVOL methodology differs.
6. Run all three on hosted Vela; compare closed-bar values after multiple live updates, at a new bar and after reloading. Retain the A0 diagnostics. The known collection-state rollback defect can affect both mutable numerical history and UDTs. Do not certify Vela numerical parity without these tests. QQQ equity footprints and CME data were not validated in the prior investigation; order-flow upgrades remain separate.
7. Benchmark identical history/inputs with three repeated loads per platform, record median and live responsiveness; target 5–15 seconds initially but avoid cutting valid history for speed. Defer suite-wide styling, full empirical calibration, statistical outcome studies and final performance audit to later phases.

## Scope of automated tests

`tools/test_analytical_a234.py` implements independent Python reference checks of selected formulas and invariants. It does not compile or execute Pine, validate market feeds, or establish that PineTS restores arrays correctly. Full platform validation is required before promoting the previews to stable.
