<p align="center">
  <img src="./assets/meridian-banner.svg" alt="Meridian Indicators — Market structure, context and execution research by Vaelorn Research" width="100%">
</p>

<p align="center"><b>Understand where price is, what the market is doing, and which setups deserve a closer look.</b></p>

<p align="center">
  <a href="https://vela.luxalgo.com/">Vela Charts</a> ·
  <a href="./docs/getting-started.md">TradingView guide</a> ·
  <a href="https://discord.gg/greFd258NP">Meridian Desk</a> ·
  <a href="./LICENSE">MPL-2.0</a>
</p>

Meridian is an open-source collection of chart indicators for intraday traders researching US index futures and liquid stocks or ETFs such as SPY. Use one indicator on its own or combine them into a consistent workflow. No coding knowledge is required to use the original Pine edition.

> **Platform transition:** Native TypeScript development targets the Vela SDK. The original Pine v6 edition remains available at its existing paths as the legacy edition. The native Levels previews cover regular-session references only, not the full original feature set. Hosted Vela accepts Pine through its editor; compatibility with each original script is not yet verified. Native previews require a developer-controlled Vela application.

## Find the right indicator

| If you want to… | Indicator | Legacy source and guide | Vela native |
|---|---|---|---|
| Find important intraday futures prices | Futures Levels | [Pine](./src/futures/meridian-futures-levels.pine) · [Guide](./docs/indicators/futures-levels.md) | Partial preview |
| Identify possible support and resistance on SPY | Options Levels | [Pine](./src/options/meridian-options-levels.pine) · [Guide](./docs/indicators/options-levels.md) | References only; zones pending |
| Understand whether futures are trending, rotating or expanding | Futures Context | [Pine](./src/futures/meridian-futures-context.pine) · [Guide](./docs/indicators/futures-context.md) | Planned |
| Assess directional conditions on an options underlying | Options Context | [Pine](./src/options/meridian-options-context.pine) · [Guide](./docs/indicators/options-context.md) | Planned |
| Study where the market spent time and how value moved | Futures Profile | [Pine](./src/futures/meridian-futures-profile.pine) · [Guide](./docs/indicators/futures-profile.md) | Planned |
| Investigate qualified trade hypotheses | Futures Setups | [Daily](./src/futures/meridian-futures-setups.pine) · [Research](./src/futures/meridian-futures-setups-research.pine) · [Guide](./docs/indicators/futures-setups.md) | Planned |

Options tools analyze the **underlying asset**, not individual options contracts, Greeks, dealer positioning or the options chain.

## Get started

### TradingView — legacy Pine edition

1. Choose an indicator in the table above and open its Pine source.
2. Copy the full script into a blank TradingView Pine Editor tab.
3. Save and select **Add to chart**.
4. Start with standard 1–15 minute candles on SPY or the appropriate index futures contract. See the indicator guide for specific settings.

The previous release and status information remains in the [legacy manifest](./manifest.json). Stable, preview and beta describe the original Pine builds, not native Vela readiness.

### Vela Charts — hosted platform

You can try the original Pine source in the Vela Pine editor. Some features, including external series, imported libraries, drawings and alerts, may not behave identically. Do not assume successful execution or use an unverified script for live decisions.

### Vela SDK — native preview for developers

The new [TypeScript implementation](./src/vela/register.ts) contains two regular-session reference previews. See the [native installation and validation guide](./docs/vela.md). These are not scripts to paste into the hosted editor.

## A simple workflow

**1. Location.** Start with Levels to identify important prices and potential reaction areas.

**2. Context.** Add Context to understand trend quality, participation and directional conditions.

**3. Auction.** Futures traders can add Profile to study value and auction structure.

**4. Qualification.** Use Setups to examine whether a trade hypothesis satisfies the original model's conditions. This is a research aid, not an automated trading recommendation.

## See the original indicators

The images below show the **legacy TradingView edition**, not native Vela results.

<table>
  <tr>
    <td width="50%"><a href="./docs/indicators/futures-levels.md"><img src="./assets/screenshots/futures-levels.png" alt="Futures Levels chart"></a><br><b>Futures Levels</b> · Session references</td>
    <td width="50%"><a href="./docs/indicators/futures-context.md"><img src="./assets/screenshots/futures-context.png" alt="Futures Context chart"></a><br><b>Futures Context</b> · Market conditions</td>
  </tr>
  <tr>
    <td width="50%"><a href="./docs/indicators/options-levels.md"><img src="./assets/screenshots/options-levels.png" alt="Options Levels chart"></a><br><b>Options Levels</b> · Reaction zones</td>
    <td width="50%"><a href="./docs/indicators/options-context.md"><img src="./assets/screenshots/options-context.png" alt="Options Context chart"></a><br><b>Options Context</b> · Directional environment</td>
  </tr>
  <tr>
    <td width="50%"><a href="./docs/indicators/futures-profile.md"><img src="./assets/screenshots/futures-profile.png" alt="Futures Profile chart"></a><br><b>Futures Profile</b> · Auction structure</td>
    <td width="50%"><a href="./docs/indicators/futures-setups.md"><img src="./assets/screenshots/futures-setups.png" alt="Futures Setups chart"></a><br><b>Futures Setups</b> · Research hypotheses</td>
  </tr>
</table>

## Documentation and development

The original Pine source stays in `src/options/` and `src/futures/`; new native code is isolated in `src/vela/`. The [migration plan](./docs/vela.md) explains what has been ported and what has not. For the original implementation, read the [documentation index](./docs/README.md), [architecture](./docs/architecture.md), [visual design](./docs/design-system.md) and [data integrity](./docs/data-integrity.md) guides.

To contribute, see [CONTRIBUTING.md](./CONTRIBUTING.md). Please report bugs with a symbol, timeframe, session, timestamp, platform and expected behavior. Use [GitHub Issues](https://github.com/sukesan7/meridian-indicators/issues) or [Meridian Desk](https://discord.gg/greFd258NP).

## License and risk

Meridian Indicators is licensed under [Mozilla Public License 2.0](./LICENSE). It is independent of TradingView and LuxAlgo. Indicators are educational and research tools, not financial advice, execution signals or a guarantee of performance. See the [risk notice](./DISCLAIMER.md).
