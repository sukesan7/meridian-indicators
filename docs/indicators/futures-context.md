# Meridian — Futures Context

[← Indicator documentation](../README.md) · [View source](../../src/futures/meridian-futures-context.pine)

**Version:** 0.3.0-preview<br>
**Status:** Preview<br>
**Primary markets:** NQ, MNQ, ES and MES

<p align="center"><img src="../../assets/screenshots/futures-context.png" alt="Meridian Futures Context" width="100%"></p>

The Pine edition is a preview. Screenshots show earlier builds until the gallery is refreshed after platform validation.

## Purpose

Futures Context classifies the current futures environment from same-time participation, realized volatility, range development, RTH VWAP location, trend quality and intermarket behavior.

The regime confidence value measures agreement within the model. It is not a win probability.

## Design and calculations

- standardized lower-pane colors and the compact `Futures Context` HUD;
- corrected EMA and VWAP slope normalization to measure slope per lookback bar before ATR normalization;
- expanded the former single NQ/ES relative-strength anchor into a multi-peer intermarket engine;
- added beta-adjusted residual z-scores, rolling correlation quality, market breadth and explicit divergence/decoupling states;
- kept the same-time baseline engine isolated from the current session until bars confirm;
- reduced optional plot clutter in the default view.

## Same-time baselines

For each RTH chart-time slot the script stores bounded historical samples. Current bar volume, cumulative volume and developing range are compared with prior sessions at the equivalent stage of the day. The active observation is read against the prior baseline before it is committed after confirmation.

## Trend and volatility

Trend quality combines EMA structure/separation, ADX/DI, directional efficiency and VWAP slope. Realized volatility is compared with its own history and developing range is compared with same-time session history.

## Intermarket engine

Automatic peers are selected from NQ, ES, YM and RTY according to the chart market. For each available peer the engine calculates:

- one-bar return;
- rolling beta and correlation;
- horizon return;
- beta-adjusted residual;
- residual z-score.

Peer residuals are combined with correlation-quality weighting. The model also measures the sign breadth of the chart and available peers.

Possible states include:

- `Broad Risk-On` / `Broad Risk-Off`;
- `Leading` / `Lagging`;
- `Leading / Diverging` / `Lagging / Diverging`;
- `In Line`;
- `Warming Up`.

A large residual is treated as more meaningful when peer correlation remains sufficiently high. This is statistical context, not a guaranteed lead/lag relationship.

## Regime model

The deterministic engine separates direction, trend quality, expansion, compression and balance. Outputs include bullish/bearish trend, directional expansion, balanced rotation, compression, volatility expansion, transition and optional outside-RTH state.

## Recommended setup

```text
Market: NQ/MNQ, ES/MES, YM/MYM or RTY/M2K
Chart: 1–15 minutes
RTH: 09:30–16:00 ET
Same-time baseline: enough loaded sessions for minimum samples
Intermarket: Automatic
```

## Reading the chart and dashboard

The pane is a measure of relative activity, not a price forecast. Purple/lilac denotes positive directional or participation evidence; muted magenta denotes negative directional evidence; gray means neutral or unavailable according to the label.

| Visual | Calculation and interpretation |
|---|---|
| Same-time Bar RVOL columns | Current bar volume divided by average volume for the equivalent RTH slot across eligible historical sessions. A value of 1.5 means 50% above that baseline, not a 50% chance of a price move. |
| Cumulative RVOL (lilac line) | Current session cumulative volume divided by the historical cumulative volume at the same time. Sustained values above 1 indicate unusually active participation. |
| Normal baseline (gray dotted) | 1.0 is normal for the historical comparison; it is not support or resistance. |
| Realized volatility ratio (optional) | Rolling root-sum-squared log returns relative to a preceding volatility baseline; elevated values indicate larger observed movement, not its direction. |
| Developing range ratio (optional) | Current RTH high–low divided by the prior same-time average range. A small range with high participation need not predict a breakout. |

The compact HUD displays regime, trend, participation, volatility and data status. Enable **Detailed dashboard** for intermarket, price location and the heuristic regime score. Alerts cover confirmed regime changes, RVOL spikes, volatility expansion and intermarket dislocations.

On a 1-minute chart the default ten-sample minimum requires at least ten eligible earlier RTH sessions (roughly 3,900 regular-session bars, plus the current session; extended-hours bars consume additional history). A partial session, unavailable volume or missing peer feed may withhold individual outputs. The A8 compatibility mitigation retains the conservative original 500-slot allocation on 1-minute charts; whether this resolves the observed Vela issue must be verified. Use the Data Window sample count and the dashboard's chart/session warning to distinguish warmup from invalid coverage.

## Limitations

Same-time baselines need comparable history. Early closes and missing bars can reduce sample quality. Continuous futures and peer feeds can differ. Intermarket residuals describe abnormal relative movement; they do not prove causality.

## Calculation details and data integrity

A3 (0.3.0-preview) supersedes the older baseline and scoring description where different. Later updates simplified the presentation. Dynamic alert metadata retains the indicator preview version.

- Same-time bar volume, cumulative volume and developing range are stored as separate historical observations. The current session is excluded until the next session begins. A session must have the exact configured opening and closing boundaries, aligned minute candles and an uninterrupted valid prefix to qualify as complete. With the incomplete-session exclusion disabled, only the observed valid prefix may enter the per-slot history. A slot must have the configured minimum sample count; invalid or zero denominators produce unavailable ratios. Missing data is not replaced with zero.
- A date guard prevents a second commitment of the same session into the same slot under ordinary execution. It does not prove runtime rollback safety. RTH VWAP uses a weighted centered-moment variance calculation and rejects an incomplete or missing-volume anchor. Cross counts are restricted to the current session.
- Realized volatility requires a complete return window; its reference EMA and z-score baseline exclude the current observation. It measures rolling unannualized log-return variation, including observed session gaps, not an annualized forecast.
- Same-time peer requests use gaps-on and matching timestamps, reject missing paired windows, fit beta/correlation on preceding observations, and standardize the current residual against preceding residuals. Peers below the configurable minimum absolute correlation are excluded from residual aggregation. The automatic mode also provides QQQ/SPY/DIA/IWM comparison peers for testing on equities; symbol availability depends on the feed. Exact self/duplicate ticker IDs are skipped. Continuous futures rolls and different venue coverage remain limitations.
- Direction and trend quality normalize by observed evidence. Missing range/volume is not evidence of compression or quiet participation. Directional coverage reduces heuristic regime confidence, and missing core trend/volatility information withholds a classified regime. Data Window exposes sample count and directional coverage.

The model describes context rather than causality or trade probability. Confirmed session storage remains collection-based; reload and live-bar equivalence are release gates, especially on Vela.
