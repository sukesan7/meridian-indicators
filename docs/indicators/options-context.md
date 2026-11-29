# Meridian — Options Context

[← Indicator documentation](../README.md) · [View source](../../src/options/meridian-options-context.pine)

**Version:** 0.4.0-preview<br>
**Status:** Preview<br>
**Primary market:** SPY; also usable on other liquid US-listed underlyings

<p align="center"><img src="../../assets/screenshots/options-context.png" alt="Meridian Options Context" width="100%"></p>

The current Pine version is an analytical preview. See the [preview methodology](#a2a4-analytical-preview) below; previous screenshots are illustrative.

## Purpose

Options Context is the environment layer used beside Options Levels. Levels answers **where**; Context answers **what directional environment exists when price gets there**.

Primary outputs are:

```text
Context Direction    -100 ... +100
Context Confidence      0 ... 100
Levels Bias           support / resistance / two-sided / low conviction
```

They are model scores, not probabilities.

## v0.3 revamp

- standardized the Meridian lower-pane palette and compact top-right `Meridian -- Options Context` HUD;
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

## Alerts

Confirmed events cover strong bull/bear transitions, ordinary directional transitions, high-confidence directional context, aligned RVOL surges and recent strong-regime failures.

## Research outputs

The Data Window can expose Context Direction, Confidence, agreement/coherence, component scores, RVOL, volatility, HTF composite/conviction, tactical and macro HTF values, per-timeframe direction/quality and the legacy v0.1 comparison score.

## Limitations

Strong HTF trend can coexist with opposite intraday movement. Confirmed HTF evidence is deliberately slower than a developing HTF candle. Context does not know option-chain conditions and should not replace location, execution or risk management.

## Companion

Use [Options Levels](./options-levels.md) for the reaction zones to which the Context reading is applied.

## A2–A4 analytical preview

A4 (0.4.0-preview) supersedes the previous RVOL and confidence descriptions where different. The TradingView technical-analysis library import has been removed.

- Local same-time RVOL uses the configured chart RTH session, compared against earlier fully observed, aligned, volume-valid sessions. The history contains bar and cumulative volume observations for each time slot; the completed session is committed at the beginning of the next observed RTH, before the new session is evaluated. A configurable minimum sample count is capped by the requested historical days. This is a replacement methodology, not byte-for-byte parity with the imported library.
- Optional live volume projection extrapolates the current bar linearly, capped at four times observed volume; the cumulative estimate replaces only the current bar. The closing observation uses actual volume. Missing bars/volume and incomplete sessions are withheld; lack of history can prevent RVOL from appearing.
- RTH open, OR and VWAP require the exact configured start and a contiguous valid prefix. OR confirms only after its last candle closes at the configured end. No ATR-to-tick fallback is used during warmup. Session persistence uses only observed bars within the current session, excluding the opening gap from the return-persistence term.
- Volatility z-score uses preceding observations. Confirmed 1H/4H/1D/1W requests keep the previous completed HTF bar convention. Available HTF weight reduces the composite contribution and conviction when a timeframe is absent. Overall confidence is reduced by directional evidence coverage and coherence; it is not a probability. Directional and HTF coverage plus RVOL sample count are exposed in the Data Window.

The local RVOL history uses bounded collections. A session date key prevents ordinary duplicate commits, but Vela live state restoration must be independently validated. The four HTF requests remain available for matrix/research display even if their contribution to Context is disabled. Footprint data is not required.

## A2–A4.1 compatibility follow-up

See [compatibility and performance notes](../compatibility-a2341.md). The Pine preview version is unchanged; this is a development follow-up.

## A2–A4.2 follow-up

See [shortlist, HTF retention and peer diagnostics](../compatibility-a2342.md). Platform validation pending.
