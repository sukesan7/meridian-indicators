# Meridian — Futures Profile

[← Indicator documentation](../README.md) · [View source](../../src/futures/meridian-futures-profile.pine)

**Version:** 0.2.0<br>
**Status:** Preview<br>
**Primary markets:** NQ, MNQ, ES and MES

<p align="center"><img src="../../assets/screenshots/futures-profile.png" alt="Meridian Futures Profile" width="100%"></p>

## Purpose

Futures Profile is the auction layer. It builds current and previous RTH Time Price Opportunity profiles, estimates value and profile structure, and classifies how the current auction relates to the completed prior session.

## Design and calculations

- standardized profile colors, small adjustable text and the fixed top-right `Futures Profile` HUD;
- added historical Initial Balance quality using bounded IB-range and IB-volume percentile baselines;
- added IB efficiency from net RTH-open displacement relative to the completed IB range;
- fixed a session-roll defect where a profile already finalized at RTH end could have its true RTH close/end bar overwritten by the last premarket bar when the next RTH opened;
- retained bounded maps and drawing limits for profile safety;
- aligned dynamic telemetry with v0.2.0.

## TPO construction

The RTH session is divided into configured time blocks. Each completed block contributes one TPO to every price row traversed by that block. The active block can be included for display while completed-block accounting remains separate.

Row size can be automatic or manual. Automatic sizing uses the previous session range and a target row count, bounded by the instrument tick size.

## Core outputs

- TPO POC, VAH and VAL;
- profile high/low/midpoint;
- Initial Balance and extensions;
- TPO counts above/below POC;
- rotation factor;
- single-print rows;
- poor high / poor low;
- profile shape and auction state;
- current-vs-previous value and POC migration.

## Initial Balance quality

After the configured IB completes, its range and confirmed IB volume are compared with a bounded history of prior completed IBs. The dashboard classifies the current IB as `NARROW`, `NORMAL`, `WIDE` or `EXTREME` and can show its range and volume percentiles.

The statistic is descriptive. It is intended to help study range-consumption/day-type behavior rather than assert that a particular IB percentile guarantees expansion or rotation.

## Estimated volume profile

Optional estimated volume distributes each confirmed chart bar's volume uniformly across every price row the bar traversed. Estimated VPOC/VAH/VAL are useful approximations but are **not** exchange-native volume-at-price, bid/ask delta or footprint data.

## Recommended setup

```text
Market: active NQ/MNQ or ES/MES contract
Chart: 1–15 minutes, standard candles
RTH: 09:30–16:00 ET
TPO block: 30 minutes
Row size: Auto initially
Estimated volume: optional
```

## Reading the chart and dashboard

| Line or label | Meaning and use |
|---|---|
| TPO POC | Price-row center with the greatest number of time blocks visiting the row. It identifies the most visited row under the configured TPO method. |
| Value high (VAH) / Value low (VAL) | Boundaries of the contiguous TPO value area grown around the POC to cover the configured fraction of TPOs (normally 70%). Above/below value describes location, not a guaranteed reversion. |
| IB high / IB low | Extremes of the configured initial balance, normally the first hour. Width is contextualized against completed historical IBs. |
| TPO midpoint (optional) | Midpoint of the profile high and low, not the POC or average traded price. |
| Prior POC / VAH / VAL | References from the previous eligible completed profile. They can help assess whether current value overlaps, migrates higher/lower or separates. |
| IB extensions (optional) | Multiples of the measured IB range projected beyond its extremes. |
| Single prints (optional) | Rows visited in only one TPO block. They indicate limited time at those prices under this aggregation, not an absence of actual transactions. |
| Poor high/low (optional) | Profile extremes with repeated visits under the configured rule, rather than a clear single-print extreme. |
| Estimated VPOC/VAH/VAL (optional) | Volume-distribution approximations based on uniform allocation of bar volume across traversed price rows; not actual footprint or exchange volume-at-price. |

The default **Histogram** mode restores a price-aligned current TPO distribution. Its horizontal width represents the TPO count relative to the largest row count. The POC is brighter lilac, value-area rows are muted purple, and outside-value rows are faded gray. A zero-count group is omitted. When analytical rows exceed the display limit (at most 64 per profile in Histogram mode), adjacent rows are grouped and their maximum constituent count determines width. The POC and value-area calculations themselves are not rebinned or changed. A grouped bar can straddle a value-area boundary; use the exact plotted VAH and VAL to identify it.

**Show previous profile** is optional (off by default); enable it for side-by-side comparison. Width, offset, gap, transparency and count/name toggles remain configurable. The compatible reference plots and independent level labels remain visible alongside the histogram. Histogram mode does not draw the legacy estimated-volume histogram or historical single-print boxes; use Chart objects for those overlays on a host where they work. Estimated-volume reference plots remain available. The histogram counts time blocks, not transaction volume.

Rendering choices:

- **Histogram**: up to 64 independent scalar boxes per session, with no drawing-handle arrays. This is the new default; hosted persistence still needs testing.
- **Compatible**: scalar reference plots plus current/prior VAH, POC, VAL table (enable Detailed TPO distribution for grouped rows).
- **Chart objects**: original array-managed renderer, including optional estimated-volume profile and single-print zones; known Vela drawing persistence limitations.
- **Plots only**: reference plots without histogram/table.

The compact HUD shows auction state, location, IB quality and data status. Detailed dashboard adds shape, migration and IB percentiles. No TPO analytics, session integrity, scoring or value-area definitions have changed.

## Alerts

Confirmed conditions cover previous POC/VAH/VAL tests, previous single-print interaction, poor-extreme repair and auction-state changes. Optional JSON telemetry mirrors the same confirmed events.

## Limitations

TPO precision depends on chart timeframe, session alignment and row size. Rendering is bounded. Automatic row sizing is a usability heuristic. IB percentiles require enough completed sessions to warm up. Estimated volume is not native footprint data.
