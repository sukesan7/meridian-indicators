# Pine performance and validation

## Principles

- Keep stateful history-dependent functions running on every bar when their module is enabled. Gate only using stable user inputs; never skip a state machine merely because the current bar is forming or a reference is temporarily unavailable.
- Reuse invariant session settings and common calculations. Preserve time zones, full timestamp comparisons, previous-bar state and missing-data semantics.
- Consolidate requests for the same symbol/timeframe/options into tuples. Never shorten requested history without validating warmup, prior-session values and replay.
- Bound drawing pools and avoid traversing past-day objects when only current-day markers need updating. Do not rely on array drawing handles as a verified live PineTS workaround.
- Keep optional diagnostics off by default; preserve their complete historical window when enabled.
- Profile before deeper changes. Never exchange correctness for a faster chart.

## Benchmark protocol

Use identical settings, history, browser, symbol, candle type, timeframe, feed and session settings. Keep only one version installed at a time. Compare A1 with A1.1 in TradingView and hosted Vela separately. Alternate versions; record three warm loads and a cold load separately. Time from Run/Add to chart until the HUD, drawings and price series stabilize. Record history length if visible, browser version and any network delays. A settings change may trigger a full recalculation; measure it separately.

Test default settings, actual user settings, time markers on/off, state engine on/off, clusters on/off, research on/off, and all optional modules off. Compare closed-bar numerical outputs and event sequence before interpreting a speed difference. Compare replay around 09:30, 09:45 and 10:30 ET, markers across midnight and DST, and confirmed values before/after reload. Check RTH/full-session/weekly VWAP, weighted/unweighted bands, previous-period references, Fibonacci and confluence. Test both enabled and disabled features, including dynamic alerts. No paid footprint data is required.

A provisional warm-load target is under five seconds per indicator on a fixed already-loaded chart; actual runtime and history length are platform dependent. If both versions remain slow only in Vela, compare a minimal Pine indicator, chart without an indicator, and a fixed small history where possible. This can help separate data loading/transpilation overhead from script execution, but cannot establish the upstream cause without profiling.

## Known limitations

A1.1 does not fix upstream numerical array or dynamic drawing rollback issues. It does not reduce the chart's history, change the input defaults, change scoring weights, change alerts, or introduce a footprint dependency. Cross-platform compilation, runtime and performance must be validated on the real platforms. Python reference checks are not a Pine compiler.
