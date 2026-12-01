# Meridian — Options Context

[← Indicator documentation](../README.md) · [View source](../../src/options/meridian-options-context.pine)

**Version:** 0.4.0-preview<br>
**Status:** Preview<br>
**Primary market:** SPY; also usable on other liquid US-listed underlyings

<p align="center"><img src="../../assets/screenshots/options-context.png" alt="Meridian Options Context" width="100%"></p>

The Pine edition is a preview. Screenshots show earlier builds until the gallery is refreshed after platform validation.

## Purpose

Options Context is the environment layer used beside Options Levels. Levels answers **where**; Context answers **what directional environment exists when price gets there**.

Primary outputs are:

```text
Context Direction    -100 ... +100
Context Confidence      0 ... 100
Levels Bias           support / resistance / two-sided / low conviction
```

They are model scores, not probabilities.

## Design and calculations

- standardized the Meridian lower-pane palette and compact top-right `Options Context` HUD;
- fixed local EMA slope normalization so changing the slope lookback no longer mechanically changes score scale;
- retained the confirmed 1H / 4H / 1D / 1W quality-aware HTF model;
- retained magnitude-aware agreement and HTF conviction rather than the earlier misleading pure sign-alignment percentage;
- added explicit `LIVE`, `CONFIRMED` and `STALE / CLOSED` data-state presentation;
- removed unnecessary dashboard detail from the normal view while keeping research series available.

## Intraday model

The directional model combines:

| Component | Relative role |
|---|---|
| Trend | EMA spread and per-bar EMA slope |
| Structure | RTH VWAP, finalized Opening Range and RTH open |
| Momentum | ATR-normalized return, RSI and momentum change |
| Participation | Same-time bar/cumulative RVOL plus directional bar behavior |
| Persistence | consistency of VWAP, EMA and return direction |

Volatility is non-directional and contributes to confidence rather than bullish/bearish direction.

Same-time RVOL uses the local complete-session baseline described in the analytical preview section.

## Higher-timeframe model

Confirmed regular-session 1H, 4H, 1D and 1W states each combine:

- EMA20/EMA50 structure;
- fast and slow EMA slope **per source bar**;
- recent ATR-normalized path return;
- path efficiency;
- persistence versus the fast EMA;
- RSI as a small confirmation input.

Each timeframe produces direction and quality. The composite weights 1H/4H more heavily for intraday options while preserving daily/weekly macro context.

`HTF Conviction` combines magnitude, per-timeframe quality and cross-timeframe coherence. Breadth is presented directly as values such as `4/4 BULL`, `3/4 BEAR` or `MIXED`.

Higher-timeframe requests use completed regular-session source bars so historical states remain stable after reload.

## Levels Bias

| Context | Output |
|---|---|
| low confidence | `LOW CONVICTION` |
| strong positive direction | `PREFER SUPPORT` |
| moderate positive | `SUPPORT LEAN` |
| balanced | `TWO-SIDED` |
| moderate negative | `RESISTANCE LEAN` |
| strong negative | `PREFER RESISTANCE` |

The hidden `Zone Preference` output uses +1 / 0 / -1 for research integration.

## Recommended SPY setup

```text
Chart: SPY
Timeframe: 1–15 minutes
RTH: 09:30–16:00 ET
Opening Range: 15 minutes
RVOL history: 20 sessions
Local EMA: 9 / 21
HTF EMA: 20 / 50
HTF context: enabled
Dashboard: Detailed or Compact
```

The script intentionally rejects chart timeframes of one hour and above.

## Reading the pane

The default HUD shows Direction, Confidence, Participation and Volatility. Enable **Show numerical HUD scores** and **Detailed dashboard** for additional context. The age/closed-market row is no longer shown; historical readings can persist outside RTH and are not evidence of a current tradable market. Missing inputs are shown as `n/a`, not zero. The data integrity guards remain unchanged.

| Visual | Meaning |
|---|---|
| Thin purple / magenta direction line | Signed composite directional evidence (−100 to +100). Color follows the confirmed regime and can lag the developing value. |
| Faint lilac confidence line | Nonnegative 0–100 quality, agreement and evidence-coverage measure. It is not a price forecast or probability. |
| Brighter participation columns | Same-time **relative volume**, not raw traded volume or options flow. Height is normalized by the RVOL display cap. |
| Subdued zero line | Boundary between positive and negative directional evidence. |
| Optional directional guides | ±20, ±45 and ±75: lean, directional and strong directional regime entry thresholds. Disabled guides emit no plot values. |
| RSI Momentum (optional) | Normalized momentum evidence, not raw RSI. |
| HTF Composite (optional) | Weighted confirmed higher-timeframe directional evidence; may disagree with intraday context. |
| Legacy comparison (optional) | Earlier binary-vote score multiplied by 20; not the current model. |

### Direction: interpreting the scale

The signed score is the weighted mean of available trend, structure, momentum, participation, persistence and higher-timeframe evidence. The HTF weight is scaled by available coverage. It is bounded to −100…+100. The zero line is not a prediction of unchanged price.

| Direction | Interpretation |
|---:|---|
| +100 | Upper mathematical bound: maximally positive available directional evidence. Not a 100% chance of a rise. |
| +75 | Strong bullish entry threshold. |
| +50 | Bullish directional evidence, above the +45 threshold. |
| +20 | Bullish lean threshold. |
| 0 | Evidence is weak or opposing components offset one another. |
| −20 | Bearish lean threshold. |
| −50 | Bearish directional evidence, beyond the −45 threshold. |
| −75 | Strong bearish entry threshold. |
| −100 | Lower mathematical bound: maximally negative available directional evidence. Not a 100% chance of a decline. |

The confirmed regime uses hysteresis: strong regimes can persist to ±68, directional regimes to ±38, and lean regimes to ±14, subject to the state machine. A score transition is not a standalone trading signal.

### Confidence: interpreting the scale

Confidence combines agreement (45%), participation quality (30%), volatility relevance (15%) and absolute persistence (10%), renormalizing available components. It is then reduced by evidence coverage and directional coherence. It is independent of the sign of Direction. The upper bound is theoretical, not a promise that the model reaches it.

| Confidence | Interpretation |
|---:|---|
| 0 | Minimal confidence; unavailable inputs may instead produce `n/a`. |
| 25 | Low confidence. |
| 50 | Moderate confidence. |
| 75 | High confidence in the current contextual evidence. |
| 100 | The theoretical upper bound; not a calibrated win probability. |

The HUD uses LOW below 35, MOD from 35 through 65, and HIGH above 65. Negative confidence values are not valid.

### Participation and volatility

Participation compares current bar volume to historical same-time volume. A ratio of 0.5× means half the baseline, 1× means equal to the baseline, and 2× means twice the baseline. With the default 3× display cap, column heights of 0, 50 and 100 represent 0×, 1.5× and at least 3× respectively. Columns can be unavailable when the session or historical baseline is insufficient. The column color follows the participation score rather than trade aggressor side.

Volatility measures relative realized movement; it is a non-directional score from 0 to 100. Below 20 is CONTRACTED, 20–<40 QUIET, 40–<60 NORMAL, 60–<80 EXPANDED and 80–100 EXTREME. A 50 reading is the center of the standardized score; 100 is the upper bound. High volatility may accompany a rise or decline and is not implied volatility or an option premium forecast.

Read Direction together with Confidence, Participation and Volatility. For example, a +50 direction with 20 confidence indicates a bullish contextual reading with limited conviction. A −50 reading with 75 confidence indicates stronger bearish context, not a guarantee of profitable puts. Options Levels supplies underlying-price location; neither indicator measures option Greeks. Static alert messages are used for portability; recreate old saved alerts if necessary.

## Alerts

Confirmed events cover strong bull/bear transitions, ordinary directional transitions, high-confidence directional context, aligned RVOL surges and recent strong-regime failures.

## Research outputs

The Data Window can expose Context Direction, Confidence, agreement/coherence, component scores, RVOL, volatility, HTF composite/conviction, tactical and macro HTF values, per-timeframe direction/quality and the legacy v0.1 comparison score.

## Limitations

Strong HTF trend can coexist with opposite intraday movement. Confirmed HTF evidence is deliberately slower than a developing HTF candle. Context does not know option-chain conditions and should not replace location, execution or risk management.

## Companion

Use [Options Levels](./options-levels.md) for the reaction zones to which the Context reading is applied.

## Calculation details and data integrity

A4 (0.4.0-preview) supersedes the previous RVOL and confidence descriptions where different. The TradingView technical-analysis library import has been removed.

- Local same-time RVOL uses the configured chart RTH session, compared against earlier fully observed, aligned, volume-valid sessions. The history contains bar and cumulative volume observations for each time slot; the completed session is committed at the beginning of the next observed RTH, before the new session is evaluated. A configurable minimum sample count is capped by the requested historical days. This is a replacement methodology, not byte-for-byte parity with the imported library.
- Optional live volume projection extrapolates the current bar linearly, capped at four times observed volume; the cumulative estimate replaces only the current bar. The closing observation uses actual volume. Missing bars/volume and incomplete sessions are withheld; lack of history can prevent RVOL from appearing.
- RTH open, OR and VWAP require the exact configured start and a contiguous valid prefix. OR confirms only after its last candle closes at the configured end. No ATR-to-tick fallback is used during warmup. Session persistence uses only observed bars within the current session, excluding the opening gap from the return-persistence term.
- Volatility z-score uses preceding observations. Confirmed 1H/4H/1D/1W requests keep the previous completed HTF bar convention. Available HTF weight reduces the composite contribution and conviction when a timeframe is absent. Overall confidence is reduced by directional evidence coverage and coherence; it is not a probability. Directional and HTF coverage plus RVOL sample count are exposed in the Data Window.

The local RVOL history uses bounded collections. A session date key prevents ordinary duplicate commits, but Vela live state restoration must be independently validated. The four HTF requests remain available for matrix/research display even if their contribution to Context is disabled. Footprint data is not required.
