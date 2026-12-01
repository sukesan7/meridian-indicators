# Meridian Indicators

<p align="center">
  <img src="./assets/meridian-banner.png" alt="Meridian Indicators by Vaelorn Labs" width="100%">
</p>

`meridian-indicators` is an open-source collection of technical analysis indicators for futures, US equities and options trading, created by Vaelorn Labs, the software development arm of Vaelorn Research, an independent market information and research organization.

The indicators help traders identify important price levels, understand market conditions and study potential trade setups. No coding knowledge is required to use the Pine Script indicators.

## Indicator catalog

| Indicator | Description | Pine Script | TypeScript (Vela SDK) | Guide |
|---|---|---|---|---|
| **Futures Levels** | Session levels, VWAP and key price references. | [Source](./src/futures/meridian-futures-levels.pine) | [Preview](./src/typescript/futures/meridian-futures-levels.ts) | [Guide](./docs/indicators/futures-levels.md) |
| **Futures Context** | Trend, participation and volatility. | [Source](./src/futures/meridian-futures-context.pine) | — | [Guide](./docs/indicators/futures-context.md) |
| **Futures Profile** | Market profile, value area and auction structure. | [Source](./src/futures/meridian-futures-profile.pine) | — | [Guide](./docs/indicators/futures-profile.md) |
| **Futures Setups** | Experimental qualified trade hypotheses and risk levels. | [Source](./src/futures/meridian-futures-setups.pine) | — | [Guide](./docs/indicators/futures-setups.md) |
| **Options Levels** | Support and resistance on the underlying asset. | [Source](./src/options/meridian-options-levels.pine) | [Preview](./src/typescript/options/meridian-options-levels.ts) | [Guide](./docs/indicators/options-levels.md) |
| **Options Context** | Directional context and momentum on the underlying asset. | [Source](./src/options/meridian-options-context.pine) | — | [Guide](./docs/indicators/options-context.md) |

Options indicators are applied to the underlying stock or ETF (such as SPY), not the individual option contract.

The Pine editions are the public trading-chart scripts. They remain previews, with Futures Setups experimental. TypeScript links are partial SDK development previews, not scripts for the hosted Vela Pine editor.

## Getting started

Choose an indicator from the catalog and follow the instructions for your charting platform.

<details>
<summary><b>TradingView</b></summary>

1. Open the indicator’s Pine Script source and select **Raw** on GitHub.
2. Copy the entire script.
3. Open a chart on [TradingView](https://www.tradingview.com/).
4. Open **Pine Editor**, create a blank indicator and paste the script.
5. Save and select **Add to chart**.

See the [TradingView guide](./docs/getting-started.md) for chart settings and alerts.

</details>

<details>
<summary><b>Vela Charts</b></summary>

1. Open the indicator’s Pine Script source and select **Raw**.
2. Copy the entire script.
3. Open [Vela Charts](https://vela.luxalgo.com/) and sign in.
4. Open the **Pine editor** from the right-hand panel, create a new script and paste the source.
5. Select **Run** and check that the indicator displays correctly.

Pine compatibility varies by indicator. Native TypeScript previews require a Vela SDK application; see the [Vela integration guide](./docs/vela.md).

</details>

The experimental [Setups Research build](./development/pine/meridian-futures-setups-research.pine) is maintained for development and validation, not ordinary trading.

## Gallery

Screenshots show earlier builds until the new visual edition is validated and captured.

<table>
  <tr>
    <td width="50%" align="center"><a href="./docs/indicators/futures-levels.md"><img src="./assets/screenshots/futures-levels.png" alt="Futures Levels on TradingView" width="100%"></a><br><sub><b>Futures Levels</b> · TradingView</sub></td>
    <td width="50%" align="center"><a href="./docs/indicators/futures-context.md"><img src="./assets/screenshots/futures-context.png" alt="Futures Context on TradingView" width="100%"></a><br><sub><b>Futures Context</b> · TradingView</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><a href="./docs/indicators/futures-profile.md"><img src="./assets/screenshots/futures-profile.png" alt="Futures Profile on TradingView" width="100%"></a><br><sub><b>Futures Profile</b> · TradingView</sub></td>
    <td width="50%" align="center"><a href="./docs/indicators/futures-setups.md"><img src="./assets/screenshots/futures-setups.png" alt="Futures Setups on TradingView" width="100%"></a><br><sub><b>Futures Setups</b> · TradingView</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><a href="./docs/indicators/options-levels.md"><img src="./assets/screenshots/options-levels.png" alt="Options Levels on Vela Charts" width="100%"></a><br><sub><b>Options Levels</b> · Vela Charts</sub></td>
    <td width="50%" align="center"><a href="./docs/indicators/options-context.md"><img src="./assets/screenshots/options-context.png" alt="Options Context on Vela Charts" width="100%"></a><br><sub><b>Options Context</b> · Vela Charts</sub></td>
  </tr>
</table>

## Documentation

- [Getting started](./docs/getting-started.md)
- [Indicator guides](./docs/README.md)
- [Vela integration](./docs/vela.md)
- [Troubleshooting](./docs/troubleshooting.md)
- [Data integrity](./docs/data-integrity.md)

For contributions, see [Contributing](./CONTRIBUTING.md). Report bugs and request features through [GitHub Issues](https://github.com/sukesan7/meridian-indicators/issues).

## License

Licensed under the [Mozilla Public License 2.0 (MPL-2.0)](./LICENSE).

## Disclaimer

Meridian Indicators is an independent open-source project by Vaelorn Labs. The indicators are provided for informational, educational and research purposes only and do not constitute financial or investment advice. Trading involves risk. This project is not affiliated with or endorsed by TradingView or LuxAlgo. See the [full disclaimer](./DISCLAIMER.md).
