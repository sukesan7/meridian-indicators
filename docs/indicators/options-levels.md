# Meridian — Options Levels

[← Indicator documentation](../README.md) · [Pine source](../../src/options/meridian-options-levels.pine) · [TypeScript preview](../../src/typescript/options/meridian-options-levels.ts)

**Version:** 0.4.0-preview<br>
**Status:** Preview<br>
**Primary market:** SPY; also usable on other liquid US-listed underlyings

<p align="center"><img src="../../assets/screenshots/options-levels.png" alt="Meridian Options Levels" width="100%"></p>

The feature descriptions and screenshots below refer to the Pine edition. See [Vela integration](../vela.md) for the native preview’s available features.

The Pine edition is a preview. Screenshots show earlier builds until the gallery is refreshed after platform validation.

## Purpose

Options Levels is the location layer for the options-underlying workflow. It reduces a large reference universe to one active support reaction zone and one active resistance reaction zone while keeping the calculations explainable and bounded.

The script analyzes the **underlying**. It does not read the option chain, Greeks, implied volatility, dealer positioning or contract-specific liquidity.

## Design and calculations

- standardized Meridian palette, small adjustable text and a simple top-right `Options Levels` HUD;
- added confirmed Equal High / Equal Low candidates with ATR/tick-aware tolerance and age limits;
- added optional research-only `POTENTIAL SUPPORT` / `POTENTIAL RESISTANCE` ghost zones below the normal qualification threshold;
- retained the confirmed zone lifecycle, actionability, anti-flicker switching and BUY/SELL edge areas;
- changed Event AVWAP to **Disabled** by default for SPY-focused use; manual and earnings modes remain available;
- kept confirmed daily ATR normalization and robust RTH/premarket date identity.

## Reaction-zone engine

Candidates can come from:

- prior RTH high, low and close;
- prior week high and low;
- premarket high and low;
- finalized Opening Range;
- RTH open;
- RTH VWAP and optional VWAP deviation bands;
- confirmed swing pivots;
- confirmed equal highs/equal lows;
- current-session gap structure;
- adaptive round numbers;
- optional ATR projections;
- optional Event AVWAP.

Candidates are scored from source authority, historical reaction quality, reaction impulse, touch quality, recency and available participation. Nearby candidates are clustered using ATR-, tick- and percentage-aware tolerances. Cluster width is derived from the weighted distribution of the members rather than a fixed arbitrary box.

Selection adds **actionability** so a strong nearby area can outrank a marginally stronger zone several ATR away. Hysteresis prevents small score changes from constantly replacing the displayed zone.

## Zone states

`DISTANT → APPROACHING → INSIDE → REJECTING / ACCEPTING → BROKEN → FLIPPED`

Breaks require configured confirmation rather than a wick alone. A broken zone only flips after a later retest/hold from the opposite side.

## BUY / SELL edge areas

A qualifying support zone can display a brighter `BUY` band at its lower edge; qualifying resistance can display a `SELL` band at its upper edge. These are location cues gated by actionability, not complete trade signals.

## Display modes

| Mode | Use |
|---|---|
| `Reaction Zones` | Clean default view |
| `Zones + Key References` | Adds important raw references |
| `Legacy / Debug` | Investigation and validation |

Potential ghost zones are separate research controls and are off by default.

## SPY starting configuration

```text
Chart: SPY
Timeframe: 1–15 minutes
Candles: standard
Extended hours: enabled when premarket references are wanted
Timezone: America/New_York
RTH: 09:30–16:00 ET
Premarket: 04:00–09:30 ET
Opening Range: 15 minutes
Display: Reaction Zones
Event AVWAP: Disabled unless intentionally anchored
```

## Reading the chart: VWAP and opening range

| Visual | Meaning and interpretation |
|---|---|
| Daily VWAP (bright purple) | Volume-weighted average of the configured source (default HLC3) for the observed regular session. For positive total weight, VWAP = sum(volume × source) / sum(volume). |
| ±1σ (muted rose above / mint below) | One weighted standard deviation above and below daily VWAP by default. The variance uses volume-weighted centered squared deviations divided by total volume. |
| ±2σ (more faded rose / mint) | Two weighted standard deviations by default. Both band multipliers and visibility are configurable. These are empirical dispersion references, not a normal-distribution probability guarantee. |
| Weekly VWAP (pale lilac) | Separate cumulative regular-session VWAP anchored at Monday's configured RTH open, with no bands. It is a display-only reference and does not enter the zone score. Toggle it under VWAP. |
| OR · 5m (gray box and horizontal extensions) | High and low of the first five minutes of RTH, confirmed only after that interval closes. It is separate from the existing analytical Opening Range, which remains 15 minutes by default. On a chart that cannot resolve five minutes, the box falls back to the configured analytical OR if valid, and labels its actual duration. Disable the first-five-minute toggle to use the configured analytical range. The two gray lines start at the confirmed range end and project horizontally to the configured RTH close (including a configured early-close override). They show the current calendar day only; no line is drawn before the range is finalized. |
| Support / Resistance | Current selected reaction-zone price ranges (mint support, rose resistance). Text is simplified to the side only; state transitions remain in the engine, alerts and research output. |
| Raw reference lines (optional) | PDH/PDL/PDC are previous-day high/low/close; PWH/PWL are prior-week extremes; PMH/PML are premarket extremes; analytical OR and RTH open identify their configured session references. |

Daily and weekly VWAP use RTH volume, excluding premarket and postmarket observations. The weekly calculation starts only at a valid Monday RTH opening, retains previous eligible days, and rejects missing source/volume, missing intraday bars, incomplete earlier sessions or missing weekdays. Since there is no authoritative holiday calendar, a Monday holiday or missing weekday can withhold Weekly VWAP for the rest of that week; this is intentional rather than silently rebasing. Use the configured early-close override when applicable. A zero-volume bar adds zero weight. Weekly VWAP does not change the support/resistance engine or the daily VWAP bands.

The upper red and lower green bands are dispersion/location references, not automatic sell or buy signals. VWAP describes the weighted price of observed activity; deviations describe distance from that reference, not automatic long/short entries. The optional BUY/SELL edge highlights are off by default and remain location cues only.

## Dashboard

Resistance and Support display selected price ranges. The Data status row is removed. The existing guards still control availability, and a displayed level can be historical outside the live session. Nearest-zone state and session name have been removed from the normal panel. Historical state transitions and zone scores remain available for research and alerts.

## Alerts

Confirmed transitions include zone entry, support/resistance rejection, acceptance/break, confirmed flip and materially stronger zone selection.

## Data integrity

- daily ATR uses the previous completed daily value for normalization;
- confirmed pivots become eligible after right-side confirmation;
- reaction evidence is not credited before the reference was knowable;
- RTH/premarket session starts use calendar identity as well as session membership;
- internal candidate and reaction histories are bounded.

## Limitations

Scores rank evidence; they are not probabilities or expected returns. Premarket references require an extended-hours feed. Event AVWAP quality depends on the chosen anchor. The script does not select an option contract or model execution.

## Companion

Use [Options Context](./options-context.md) to decide whether the current environment favors support reactions, resistance reactions, both sides or neither side with sufficient conviction.

## Calculation details and data integrity

A2 (0.4.0-preview) supersedes previous calculation descriptions where they differ. Later visual updates changed the chart presentation; see the reading guide above.

- Daily ATR normalization uses confirmed regular-session daily ATR only; warmup is unavailable, not a chart-ATR substitute. Previous-day custom RTH references require a complete observed session. Previous-week high/low now use confirmed exchange regular-session weekly bars, not the previous custom-session aggregation.
- Premarket and OR references require their configured opening boundary, contiguous standard minute candles and an exact ending boundary for confirmation. Developing premarket remains available while its observed prefix is valid. Missing premarket coverage withholds the reference after RTH begins. Shortened sessions are conservatively excluded; no exchange calendar is inferred.
- RTH VWAP and both bands share a single weighted centered-moment calculation; missing source or volume invalidates the anchor until the next RTH. Actual zero volume contributes zero weight. Event AVWAP also rejects missing volume/source; automatic earnings requests run only when enabled.
- Reaction samples require known reference age, historical ATR, unambiguous prior side and complete forward observations. Overlapping outcome windows are excluded, recent samples are preferred, and reaction/impulse/volume means use two neutral pseudo-observations (50 each). Unknown reaction evidence has neutral prior values; missing touch evidence is zero. Volume baseline excludes the observation being evaluated.
- Confirmed pivot observations remain distinct for equal-high/low detection; the newest exact source/price duplicate wins. Clusters use a bounded member span and weighted centered variance. Related session, prior-period and pivot families do not earn duplicate diversity bonuses. Within-family contributions are still discounted, not fully capped.
- Material geometry changes reset consecutive-close counters. A single close beyond a zone no longer qualifies as acceptance unless the configured count is one; hard-break displacement remains a separate invalidation rule. Expired flip watches cannot activate.

The resulting scores are heuristics, not calibrated probabilities. Expect changed zone selections and strengths. Test closed-bar decisions before/after reload. The remaining persistent pivot collections and user-defined zone objects require hosted PineTS runtime validation. Footprint data is not required.
