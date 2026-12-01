# Meridian visual and interaction standard

The suite uses dark panels, muted hues and thin secondary lines. Futures and Options have related but distinct palettes; bullish/support and bearish/resistance are always identified by text as well as color.

| Role | Futures | Options |
|---|---|---|
| Header / accent | `#8B73C9` | `#9365DF` |
| Secondary / confidence | `#C8BCE9` | `#D5C5FA` |
| Bullish / support | `#B6A0E6` | `#BBA0FF` |
| Bearish / resistance | `#C77DAA` | `#DA87B4` |
| Information | `#A5A6C7` | `#ADA4E9` |
| Neutral | `#A3A6B4` | `#B1AFBD` |
| Warning | `#D8B477` | `#E0B97B` |
| Panel | `#111119` | `#13111B` |
| Border | `#343240` | `#40354F` |
| Text | `#ECEAF2` | `#F5F1FB` |
| Options daily / weekly VWAP | — | `#B66CFA` / `#D7CDEF` |

These are default Pine color inputs. Native previews are migrated but retain their earlier presentation pending the native feature ports.

## Display policy

- Default HUD headers contain the indicator's own name; Setups explicitly says Experimental.
- Default panels prioritize immediately interpretable readings and data integrity. Details, raw scores and research data are opt-in.
- Preserve plot identities used by alerts and Data Window wherever practical. Show the actual duration of a range. Do not imply unavailable evidence is zero.
- Confirmed lines, developing references and projected references should remain distinguishable. Use line labels, restrained fills and spacing rather than color alone.
- Compatible rendering favors ordinary plots and independent persistent drawing handles. Hosted drawing persistence remains a manual validation requirement.
- Display settings must not alter qualification mathematics unless the relevant analytical input is explicitly changed. Daily and research Setups qualification must remain equivalent.

Data states: `LIVE` is developing, `CONFIRMED` describes an observed confirmed state, and `STALE / CLOSED` denotes old data rather than verified exchange closure. Missing/incomplete data warnings take precedence where implemented. Individual guide files document remaining differences.

## A8.1 refinements

Options Context uses thinner, softer purple/magenta directional lines, a subdued confidence line and brighter relative-volume columns. Options Levels uses muted mint `#82C5A5` for support/lower bands and rose `#E49A9F` for resistance/upper bands; daily and weekly VWAP remain purple/lilac. Options HUDs omit data-age status, but availability and confirmation safeguards remain. Futures Profile defaults to a bounded price-aligned TPO histogram, with compatible tables available as a fallback.
