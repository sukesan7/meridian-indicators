// SPDX-License-Identifier: MPL-2.0
import { Vela } from '@luxalgo/vela';
import { FUTURES_LEVELS, OPTIONS_LEVELS, registerMeridianIndicators } from '../../src/typescript/register';
import { fixtureBars, type FixtureScenario } from '../../src/typescript/core/fixtures';
import { auditBars, isIntradayMinutes, type MarketKind } from '../../src/typescript/core/market-data';
import { sessionLevels } from '../../src/typescript/core/session-levels';
import { futuresLevels, type Anchor, type FibAnchor } from '../../src/typescript/core/futures-levels';
import { futuresFixtureBars } from '../../src/typescript/core/futures-fixtures';
import { IncrementalBars, vwapReducer, vwapSummary } from '../../src/typescript/core/incremental';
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
const anchor = element<HTMLSelectElement>('anchor');
const basis = element<HTMLSelectElement>('basis');
const fib = element<HTMLInputElement>('fib');
const fibAnchor = element<HTMLSelectElement>('fib-anchor');
const clusters = element<HTMLInputElement>('clusters');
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
    const futures = kind === 'index-futures';
    for (const control of [anchor,basis,fib,fibAnchor,clusters]) control.disabled = !futures;
    let bars = futures ? futuresFixtureBars(minutes, scenario.value as FixtureScenario) : fixtureBars(kind, minutes, scenario.value as FixtureScenario);
    if (history.value !== 'all') {
      const end = Date.parse('2026-11-23T14:30:00Z') + (history.value === 'open' ? 15 : 60) * 60000;
      bars = bars.filter(b => b.time < end);
    }
    const audit = auditBars(bars, minutes);
    const referenceStarted = performance.now();
    const reference = new IncrementalBars(vwapReducer);
    reference.rebuild(bars);
    const referenceMs = performance.now() - referenceStarted;
    const referenceAudit = { ...vwapSummary(reference.state), scope: 'Entire fixture; not session anchored', calculationMs: referenceMs };
    const calculationStarted = performance.now();
    const settings = { minutes, anchor: anchor.value as Anchor, dayBasis: basis.value as 'RTH' | 'Full Futures Session', fib: fib.checked, fibAnchor: fibAnchor.value as FibAnchor, clusters: clusters.checked, showDay: prior.checked, bands: bands.checked ? [1,2] : [] };
    const result = futures ? futuresLevels(bars, settings) : undefined;
    const latest = result ? { frame: result.frames.at(-1), clusters: result.clusters, lastConfirmedEvent: result.lastEvent } : sessionLevels(bars, minutes).at(-1);
    const calculationMs = performance.now() - calculationStarted;
    const diagnostics = { bars: bars.length, intervalMinutes: minutes, ...audit, reference: referenceAudit, calculationMs };
    element('audit').textContent = JSON.stringify(diagnostics, null, 2);
    element('levels').textContent = JSON.stringify(latest, null, 2);
    const chartStarted = performance.now();
    const instance = new Vela('#chart', { data: bars, timeframe: `${minutes}`, live: false, theme: 'dark' });
    chart = instance;
    const handle = instance.addNativeIndicator(kind === 'index-futures' ? FUTURES_LEVELS : OPTIONS_LEVELS,
      { inputs: { minutes, bands: bands.checked, prior: prior.checked, ...(futures ? { anchor: anchor.value, dayBasis: basis.value, fib: fib.checked, fibAnchor: fibAnchor.value, clusters: clusters.checked } : {}) } });
    let failed = false;
    handle.on('error', ({ error }) => { failed = true; if (current === revision) report(String(error), true); });
    instance.ready().then(() => {
      if (current === revision && !failed) {
        report(`Chart ready · ${bars.length} synthetic bars · ${minutes}m`);
        element('audit').textContent = JSON.stringify({ ...diagnostics, sdkReadyMs: performance.now() - chartStarted }, null, 2);
      }
    }).catch(error => { if (current === revision) report(String(error), true); });
  } catch (error) { dispose(); report(String(error), true); }
}
try {
  registerMeridianIndicators();
  for (const control of [market, interval, scenario, history, bands, prior, anchor, basis, fib, fibAnchor, clusters]) control.addEventListener('change', mount);
  element('reset').addEventListener('click', mount);
  window.addEventListener('resize', () => chart?.resize());
  window.addEventListener('pagehide', () => { revision++; dispose(); });
  mount();
} catch (error) { report(String(error), true); }
