# Native infrastructure (B0)

Meridian Indicators is Pine-first. The native SDK previews and this development infrastructure are not replacements for hosted Vela Charts or TradingView scripts. Further native indicator ports are deferred.

## Components

- `src/typescript/core/data-contracts.ts`: provider-neutral instrument metadata, capability declarations, bars, trades, quotes, footprint rows and options contract types. No live provider, credentials or entitlement is included.
- `src/typescript/core/calendar.ts`: explicit UTC trading windows with source provenance. An empty day is a scheduled closure; an absent date is unknown. Provide exchange-specific calendars from a verified source before production use. No official schedules are bundled. Coverage checks confirmed slots as of a specified UTC timestamp, not volume, prices, or market-wide feed completeness.
- `src/typescript/core/incremental.ts`: pure-reducer runner retaining the confirmed prefix and a provisional latest bar. A repeated timestamp replaces rather than adds to the last observation; a newer timestamp commits the previous bar. Older corrections require rebuilding the complete authoritative snapshot. Reset the engine when instrument, interval or settings change. Reducers must not mutate their state or inputs. The newest bar remains provisional even in a historical snapshot; this interface does not receive explicit exchange finalization events.
- The weighted-moments reference reducer uses HLC3, volume weighting and population deviation. Missing volume makes its result unavailable; zero volume contributes nothing. It is not an anchored indicator and deliberately does not change either existing Levels preview.

## Testing

From the repository root:

```sh
npm ci
npm test
npm run typecheck
npm run build:playground
python tools/validate_native.py
npm run dev
```

B0 tests are discovered automatically by the existing Node test command. They verify revisions, batch equivalence, weighted variance, invalid data, resets, calendar coverage, and operation counts. Operation counts are deterministic, not a claim about real-time SDK performance.

The playground diagnostics report reference calculation duration, existing pure indicator calculation duration, and elapsed time to SDK readiness. Readiness includes chart initialization and is not an isolated rendering benchmark. The reference VWAP aggregates the entire fixture; it should not be compared with session-anchored VWAP. Timing varies by machine and browser.

## Remaining development

Existing native indicators still use their existing engines and nominal session rules. Calendar injection, authoritative exchange schedules, streaming adapter wiring, indicator-specific incremental reducers, replay controls, renderer assertions and numerical Pine parity remain future work. Do not publish the SDK previews as stable or claim real market coverage based on synthetic tests.

[Back to Vela development playground](./vela-development.md)
