# Meridian — Options Levels

[← Indicator documentation](../README.md) · [Pine source](../../src/options/meridian-options-levels.pine) · [TypeScript preview](../../src/options/meridian-options-levels.ts)

**Version:** 0.4.0-preview<br>
**Status:** Preview<br>
**Primary market:** SPY; also usable on other liquid US-listed underlyings

<p align="center"><img src="../../assets/screenshots/options-levels.png" alt="Meridian Options Levels" width="100%"></p>

The feature descriptions and screenshots below refer to the Pine edition. See [Vela integration](../vela.md) for the native preview’s available features.

The current Pine version is an analytical preview. See the [preview methodology](#a2a4-analytical-preview) below; previous screenshots are illustrative.

## Purpose

Options Levels is the location layer for the options-underlying workflow. It reduces a large reference universe to one active support reaction zone and one active resistance reaction zone while keeping the calculations explainable and bounded.

The script analyzes the **underlying**. It does not read the option chain, Greeks, implied volatility, dealer positioning or contract-specific liquidity.

## v0.3 revamp

- standardized Meridian palette, small adjustable text and a simple top-right `Meridian -- Options Levels` HUD;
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

## VWAP and Opening Range

RTH VWAP resets from the detected RTH session identity. ±1σ and ±2σ bands can be displayed in normal modes. Whether a VWAP band also participates as a zone candidate is configured separately.

The Opening Range only becomes a zone source after its window finishes. A transparent box can highlight the actual collection period.

## Dashboard

The normal HUD shows only:

- active resistance range;
- active support range;
- nearest-zone state;
- session/data context.

Internal scoring remains in research outputs and tooltips.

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

## A2–A4 analytical preview

A2 (0.4.0-preview) supersedes the previous calculation descriptions where they differ. The chart layout and alert names are unchanged.

- Daily ATR normalization uses confirmed regular-session daily ATR only; warmup is unavailable, not a chart-ATR substitute. Previous-day custom RTH references require a complete observed session. Previous-week high/low now use confirmed exchange regular-session weekly bars, not the previous custom-session aggregation.
- Premarket and OR references require their configured opening boundary, contiguous standard minute candles and an exact ending boundary for confirmation. Developing premarket remains available while its observed prefix is valid. Missing premarket coverage withholds the reference after RTH begins. Shortened sessions are conservatively excluded; no exchange calendar is inferred.
- RTH VWAP and both bands share a single weighted centered-moment calculation; missing source or volume invalidates the anchor until the next RTH. Actual zero volume contributes zero weight. Event AVWAP also rejects missing volume/source; automatic earnings requests run only when enabled.
- Reaction samples require known reference age, historical ATR, unambiguous prior side and complete forward observations. Overlapping outcome windows are excluded, recent samples are preferred, and reaction/impulse/volume means use two neutral pseudo-observations (50 each). Unknown reaction evidence has neutral prior values; missing touch evidence is zero. Volume baseline excludes the observation being evaluated.
- Confirmed pivot observations remain distinct for equal-high/low detection; the newest exact source/price duplicate wins. Clusters use a bounded member span and weighted centered variance. Related session, prior-period and pivot families do not earn duplicate diversity bonuses. Within-family contributions are still discounted, not fully capped.
- Material geometry changes reset consecutive-close counters. A single close beyond a zone no longer qualifies as acceptance unless the configured count is one; hard-break displacement remains a separate invalidation rule. Expired flip watches cannot activate.

The resulting scores are heuristics, not calibrated probabilities. Expect changed zone selections and strengths. Test closed-bar decisions before/after reload. The remaining persistent pivot collections and user-defined zone objects require hosted PineTS runtime validation. Footprint data is not required.

## A2–A4.1 compatibility follow-up

See [compatibility and performance notes](../compatibility-a2341.md). The Pine preview version is unchanged; this is a development follow-up.

## A2–A4.2 follow-up

See [shortlist, HTF retention and peer diagnostics](../compatibility-a2342.md). Platform validation pending.
