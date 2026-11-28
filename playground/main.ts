// SPDX-License-Identifier: MPL-2.0
import { Vela } from '@luxalgo/vela';
import { FUTURES_LEVELS, OPTIONS_LEVELS, registerMeridianIndicators } from '../src/vela/register';
import { fixtureBars, type FixtureScenario } from '../src/vela/core/fixtures';
import { auditBars, isIntradayMinutes, type MarketKind } from '../src/vela/core/market-data';
import { sessionLevels } from '../src/vela/core/session-levels';
import './style.css';

function element<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing playground element: ${id}`);
  return el as T;
}
const market = element<HTMLSelectElement>('market');
const interval = element<HTMLSelectElement>('minutes');
const scenario = element<HTMLSelectElement>('scenario');
const history = element<HTMLSelectElement>('history');
const bands = element<HTMLInputElement>('bands');
const prior = element<HTMLInputElement>('prior');
const status = element<HTMLParagraphElement>('status');
const chartHost = element<HTMLDivElement>('chart');
let chart: Vela | undefined;
let revision = 0;
function report(message: string, error = false) { status.textContent = message; status.dataset.error = String(error); }
function dispose() { chart?.destroy(); chart = undefined; chartHost.replaceChildren(); }
function mount() {
  const current = ++revision;
  dispose();
  report('Loading synthetic chart…');
  try {
    const minutes = Number(interval.value);
    if (!isIntradayMinutes(minutes)) throw new Error('Unsupported interval');
    const kind = market.value as MarketKind;
    let bars = fixtureBars(kind, minutes, scenario.value as FixtureScenario);
    if (history.value !== 'all') {
      const end = Date.parse('2026-11-23T14:30:00Z') + (history.value === 'open' ? 15 : 60) * 60000;
      bars = bars.filter(b => b.time < end);
    }
    const audit = auditBars(bars, minutes);
    element('audit').textContent = JSON.stringify({ bars: bars.length, intervalMinutes: minutes, ...audit }, null, 2);
    const latest = sessionLevels(bars, minutes).at(-1);
    element('levels').textContent = JSON.stringify(latest, null, 2);
    const instance = new Vela('#chart', { data: bars, timeframe: `${minutes}`, live: false, theme: 'dark' });
    chart = instance;
    const handle = instance.addNativeIndicator(kind === 'index-futures' ? FUTURES_LEVELS : OPTIONS_LEVELS,
      { inputs: { minutes, bands: bands.checked, prior: prior.checked } });
    let failed = false;
    handle.on('error', ({ error }) => { failed = true; if (current === revision) report(String(error), true); });
    instance.ready().then(() => {
      if (current === revision && !failed) report(`Chart ready · ${bars.length} synthetic bars · ${minutes}m`);
    }).catch(error => { if (current === revision) report(String(error), true); });
  } catch (error) { dispose(); report(String(error), true); }
}
try {
  registerMeridianIndicators();
  for (const control of [market, interval, scenario, history, bands, prior]) control.addEventListener('change', mount);
  element('reset').addEventListener('click', mount);
  window.addEventListener('resize', () => chart?.resize());
  window.addEventListener('pagehide', () => { revision++; dispose(); });
  mount();
} catch (error) { report(String(error), true); }
