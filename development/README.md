# Development and experimental tools

The public indicator catalog is in the [repository README](../README.md). These scripts are intended for reproducibility and engineering validation.

## Active Pine diagnostics

| Purpose | Script |
|---|---|
| Numeric array state vs direct history | [Array integrity V3](pine/array-integrity-v3.pine) |
| Persistent drawing regressions | [Array labels](pine/label-array-repro.pine), [fixed label helper](pine/label-helper-repro.pine), [array lines](pine/line-array-repro.pine), [fixed line helper](pine/fixed-line-helper-repro.pine) |
| Confirmed higher-timeframe semantics | [Confirmed close](pine/htf-confirmed-close-audit.pine), [retention](pine/htf-retention-audit.pine) |
| Peer coverage and history | [Intermarket](pine/intermarket-data-audit.pine), [peer window](pine/peer-window-audit.pine) |
| Zone history | [Zone history window](pine/zone-history-window-audit.pine) |
| Footprint and delta | [Footprint integrity](pine/footprint-integrity.pine), [confirmed CVD](pine/confirmed-cvd.pine) |

Use matching instruments, feeds, intervals and settings. Compare confirmed values before/after reload and live ticks. A historical pass is not proof of live rollback correctness. Superseded exploratory diagnostics are in [archive](pine/archive/README.md).

## Experimental indicators

- [Futures Setups Research](pine/meridian-futures-setups-research.pine): shared qualification engine, research visuals and diagnostic/outcome tables.
- [Footprint Profile Preview](pine/meridian-footprint-profile-preview.pine): requires available footprint data and compatible account entitlements. Not part of the free core catalog.

## Native development

Use the [SDK playground guide](../docs/development/vela-development.md). Native TypeScript lives in `src/typescript/`; tests and the platform-independent calculation core are retained. The root package commands remain unchanged.
