# Vela development playground

See [B0 native infrastructure](./native-infrastructure.md) for the shared contracts, incremental reference engine and calendar coverage audit. The existing indicators remain partial previews.

The Phase 1 Futures Levels playground uses extended-hours synthetic fixtures and supports anchor, prior-day basis, Fibonacci and confluence settings. See [Futures Levels native guide](./futures-levels-vela.md).

[Documentation index](../README.md) · [Vela integration](../vela.md)

This is a development-only host for native Meridian indicators. It does not connect to a broker, data vendor or hosted Vela Charts account. Fixtures are synthetic and are not tradable or historical market prices.

## Setup

Use Node 22.12+ (prefer the latest Node 22 LTS patch) and npm. From the repository root:

```sh
npm ci
npm test
npm run typecheck
python tools/validate_native.py
npm run dev
```

Open the localhost URL printed by Vite. For a production-style bundle check use `npm run build:playground`. Build output is ignored by Git.

## Manual smoke test

- Open the chart and confirm the selected native indicator appears without browser console errors.
- Switch between synthetic index futures and equity fixtures; check the appropriate indicator is registered.
- Test 1, 5 and 15-minute intervals; the host passes the selected interval to the preview.
- Toggle VWAP bands and prior references. The options preview should not plot IB; the futures preview should.
- Select the missing-bar scenario; later RTH references should be unavailable for the affected session.
- Select zero volume; VWAP should be unavailable, while price references remain.
- Select shortened prior session; no complete prior-session levels should be invented.
- Select revised last bar; compare calculations against normal data. This tests a revised snapshot, not streaming updates.
- Select a truncated history snapshot and verify that OR/IB are absent before the relevant window ends.
- Resize the browser, switch settings repeatedly and verify the old chart is disposed.

Diagnostics display pure calculation outputs, not independent renderer assertions. Confirm plotted values, gaps and labels visually. Capture screenshots only after the browser checks pass. The playground intentionally remounts charts to make fixture changes reproducible; it does not yet exercise native live `onBars` updates or a real replay provider.

## Shared data contracts

`src/typescript/core/market-data.ts` defines millisecond bar timestamps, chronological OHLCV validation, nominal New York regular hours, nominal index-futures trading-date identity and data audit utilities. `fixtures.ts` defines deterministic scenarios. Session levels use the shared clock and OHLC validation. The futures trading-date helper is not an exchange calendar: holidays and special closes still require an authoritative calendar. Missing volume is not equivalent to zero reported volume. Missing complete sessions cannot be detected by inspecting observed bars alone.

Options Levels remains unchanged; Futures Levels now uses its dedicated engine. Real market data, automated timeframe inference in arbitrary SDK hosts, native render assertions, full session/calendar coverage, and incremental live calculation remain development tasks. No API keys or proprietary feeds should enter the repository.
