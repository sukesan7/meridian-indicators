// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditBars, isValidBar, newYorkClock, nominalFuturesTradingDate, isRegularSession } from '../../../dist/typescript/core/market-data.js';
import { fixtureBars } from '../../../dist/typescript/core/fixtures.js';
import { sessionLevels } from '../../../dist/typescript/core/session-levels.js';
const t = s => Date.parse(s);
test('nominal CME session uses evening trading date and maintenance gap', () => {
  assert.equal(nominalFuturesTradingDate(t('2026-11-22T23:00Z')), '2026-11-23');
  assert.equal(nominalFuturesTradingDate(t('2026-11-23T21:59Z')), '2026-11-23');
  assert.equal(nominalFuturesTradingDate(t('2026-11-23T22:00Z')), null);
  assert.equal(nominalFuturesTradingDate(t('2026-11-23T23:00Z')), '2026-11-24');
  assert.equal(nominalFuturesTradingDate(t('2026-11-20T23:00Z')), null);
  assert.equal(nominalFuturesTradingDate(t('2026-11-21T14:30Z')), null);
});
test('ET clock respects DST and RTH endpoints', () => {
  assert.equal(newYorkClock(t('2026-10-30T13:30Z')).minute, 570);
  assert.equal(newYorkClock(t('2026-11-02T14:30Z')).minute, 570);
  assert.equal(isRegularSession(t('2026-11-02T21:00Z')), false);
  assert.equal(isRegularSession(t('2026-11-02T14:30Z')), true);
});
test('fixture data is deterministic, aligned and valid at every supported interval', () => {
  for (const market of ['equity', 'index-futures']) for (const minutes of [1, 5, 15]) {
    const bars = fixtureBars(market, minutes);
    assert.equal(bars.length, 3 * 390 / minutes);
    assert.deepEqual(bars, fixtureBars(market, minutes));
    assert.ok(bars.every(isValidBar));
    assert.deepEqual(Object.values(auditBars(bars, minutes)), [0, 0, 0, 0, 0]);
  }
});
test('data audit detects missing intraday bars and invalid OHLC', () => {
  const bars = fixtureBars('equity', 5, 'missing-bar');
  assert.equal(auditBars(bars, 5).rthGaps, 1);
  const b = bars[0];
  const audit = auditBars([b, b, {...b, high: b.low - 1}, {...bars[1], volume: null}], 5);
  assert.equal(audit.invalidBars, 1);
  assert.equal(audit.nonIncreasingTimes, 1);
  assert.equal(audit.missingVolume, 1);
});
test('zero volume leaves VWAP unavailable while price levels remain', () => {
  const out = sessionLevels(fixtureBars('equity', 5, 'zero-volume'), 5).at(-1);
  assert.equal(out.vwap, null); assert.notEqual(out.open, null);
});
test('shortened prior session is not misrepresented as complete', () => {
  const out = sessionLevels(fixtureBars('index-futures', 5, 'early-close'), 5).at(-1);
  assert.equal(out.priorHigh, null);
});
test('revised last fixture preserves all earlier bars and outputs', () => {
  const a = fixtureBars('equity', 5), b = fixtureBars('equity', 5, 'revised-last');
  assert.deepEqual(a.slice(0,-1), b.slice(0,-1));
  assert.deepEqual(sessionLevels(a,5).slice(0,-1), sessionLevels(b,5).slice(0,-1));
  assert.notEqual(sessionLevels(a,5).at(-1).vwap, sessionLevels(b,5).at(-1).vwap);
});
