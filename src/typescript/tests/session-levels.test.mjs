// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionLevels } from '../../../dist/typescript/core/session-levels.js';
const bar = (time, p = 100, volume = 10) => ({ time: Date.parse(time), open: p, high: p + 1, low: p - 1, close: p, volume });
const day = (date, hour = 14) => Array.from({length: 78}, (_, i) => bar(new Date(Date.parse(`${date}T${hour}:30:00Z`) + i * 300000).toISOString(), 100 + i));
test('OR and IB appear only once their windows have ended', () => {
  const r = sessionLevels(day('2026-11-23'), 5);
  assert.equal(r[2].orHigh, null); assert.equal(r[3].orHigh, 103);
  assert.equal(r[11].ibHigh, null); assert.equal(r[12].ibHigh, 112);
});
test('VWAP and weighted deviation match known values', () => {
  const r = sessionLevels([bar('2026-11-23T14:30Z', 100, 1), bar('2026-11-23T14:35Z', 104, 3)], 5);
  assert.equal(r[1].vwap, 103); assert.ok(Math.abs(r[1].upper1 - (103 + Math.sqrt(3))) < 1e-10);
});
test('session rolls after weekend and retains completed prior RTH', () => {
  const r = sessionLevels([...day('2026-11-20'), ...day('2026-11-23')], 5);
  assert.equal(r[78].vwap, 100); assert.equal(r[78].priorHigh, 178); assert.equal(r[78].priorClose, 177);
});
test('New York daylight saving changes do not shift the open', () => {
  const r = sessionLevels([bar('2026-10-30T13:30Z'), bar('2026-11-02T14:30Z', 110)], 5);
  assert.equal(r[0].open, 100); assert.equal(r[1].open, 110);
});
test('missing open or intraday gap suppresses incomplete references', () => {
  assert.equal(sessionLevels([bar('2026-11-23T14:35Z')], 5)[0].vwap, null);
  const r = sessionLevels([bar('2026-11-23T14:30Z'), bar('2026-11-23T14:40Z')], 5);
  assert.equal(r[1].vwap, null);
});
test('missing volume is not invented', () => {
  const r = sessionLevels([bar('2026-11-23T14:30Z', 100, null), bar('2026-11-23T14:35Z')], 5);
  assert.equal(r[1].vwap, null); assert.equal(r[1].open, 100);
});
test('a shortened session is not represented as a complete prior session', () => {
  const r = sessionLevels([...day('2026-11-27').slice(0,42), bar('2026-11-30T14:30Z')], 5);
  assert.equal(r.at(-1).priorHigh, null);
});
test('recomputing a mutable final candle does not double count or alter previous outputs', () => {
  const a = day('2026-11-23').slice(0, 4);
  const before = sessionLevels(a, 5);
  const after = sessionLevels([...a.slice(0,-1), {...a.at(-1), volume: 20}], 5);
  assert.deepEqual(after.slice(0,-1), before.slice(0,-1)); assert.equal(after.at(-1).vwap, 101.8);
});
test('duplicate times and unsupported intervals fail closed', () => {
  const b = bar('2026-11-23T14:30Z');
  assert.throws(() => sessionLevels([b,b], 5)); assert.throws(() => sessionLevels([b], 3));
});
