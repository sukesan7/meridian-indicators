// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { IncrementalBars, vwapReducer, vwapSummary } from '../../../dist/typescript/core/incremental.js';
import { SessionCalendar, sessionCoverage } from '../../../dist/typescript/core/calendar.js';
const start = Date.parse('2026-11-23T14:30:00Z');
const step = 300000;
const bar = (i, p = 100 + i, volume = 1) => ({ time: start + i * step, open:p, high:p, low:p, close:p, volume });
const engine = () => new IncrementalBars(vwapReducer);
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-9, `${a} != ${b}`);
const calendar = () => new SessionCalendar({market:'TEST',source:'synthetic test schedule',days:[
  {tradingDate:'2026-11-23',windows:[{open:start,close:start+3*step}]},
  {tradingDate:'2026-11-24',windows:[]}
]});
test('append and repeated last-bar replacements equal fresh batch', () => {
  const e = engine(); e.rebuild([bar(0),bar(1)]);
  for (let i=0;i<100;i++) e.update(bar(1, 105+i, 2+i));
  const b=engine(); b.rebuild([bar(0),bar(1,204,101)]);
  assert.deepEqual(e.state,b.state); assert.equal(e.length,2);
  assert.equal(e.confirmedState.mean,100);
  e.update(bar(2)); assert.equal(e.confirmedState.mean,b.state.mean);
});
test('weighted mean and population variance match independent formula', () => {
  const e=engine(); const bars=[bar(0,10,1),bar(1,20,2),bar(2,30,3)]; e.rebuild(bars);
  const weight=6, mean=140/6;
  near(vwapSummary(e.state).vwap,mean);
  near(vwapSummary(e.state).deviation,Math.sqrt(bars.reduce((s,b)=>s+b.volume*(b.close-mean)**2,0)/weight));
});
test('zero and missing volume are not interchangeable', () => {
  const e=engine(); e.update(bar(0,100,0)); assert.equal(vwapSummary(e.state).vwap,null);
  e.update(bar(1,110,1)); assert.equal(vwapSummary(e.state).vwap,110);
  e.update(bar(2,120,null)); assert.equal(vwapSummary(e.state).vwap,null);
  e.update(bar(2,120,1)); assert.equal(vwapSummary(e.state).vwap,115);
});
test('historical correction and failed rebuild are explicit and atomic', () => {
  const e=engine(); e.rebuild([bar(0),bar(1)]); const before=e.state;
  assert.throws(()=>e.update(bar(0,99)),/rebuild/);
  assert.throws(()=>e.rebuild([bar(0),bar(0)]),/increasing/);
  assert.throws(()=>e.update(bar(2,100,-1)),/volume/);
  assert.deepEqual(e.state,before); assert.equal(e.length,2);
  e.rebuild([bar(0,90),bar(1)]); assert.equal(e.state.mean,95.5);
  e.reset(); assert.equal(e.length,0); assert.equal(e.lastTime,null);
});
test('coverage distinguishes unknown, closed, future and developing sessions', () => {
  const c=calendar();
  assert.equal(sessionCoverage(c,'2026-11-25',[],5,start).status,'unknown');
  assert.equal(sessionCoverage(c,'2026-11-24',[],5,start).status,'closed');
  assert.equal(sessionCoverage(c,'2026-11-23',[],5,start-1).status,'not-started');
  const r=sessionCoverage(c,'2026-11-23',[bar(0),bar(1)],5,start+step+1);
  assert.equal(r.status,'developing'); assert.equal(r.expected,1); assert.equal(r.observed,1);
});
test('short session is complete only when every scheduled slot is present', () => {
  const c=calendar(); const end=start+3*step;
  assert.equal(sessionCoverage(c,'2026-11-23',[bar(0),bar(1),bar(2)],5,end).status,'complete');
  const r=sessionCoverage(c,'2026-11-23',[bar(0),bar(0),bar(2)],5,end);
  assert.equal(r.status,'incomplete'); assert.equal(r.missing,1); assert.equal(r.duplicates,1);
  assert.equal(sessionCoverage(c,'2026-11-23',[],5,end).missing,3);
});
test('calendar rejects overlapping windows and invalid dates', () => {
  const base={market:'TEST',source:'fixture'};
  assert.throws(()=>new SessionCalendar({...base,days:[{tradingDate:'2026-02-30',windows:[]}]}),/date/);
  assert.throws(()=>new SessionCalendar({...base,days:[{tradingDate:'2026-11-23',windows:[{open:start,close:start+2*step},{open:start+step,close:start+3*step}]}]}),/Overlapping/);
});
test('incremental operation count scales with new observations not history', () => {
  let steps=0;
  const e=new IncrementalBars({initial:()=>0,step:(s,b)=>{steps++;return s+b.close;}});
  e.rebuild(Array.from({length:10000},(_,i)=>bar(i)));
  assert.equal(steps,10000);
  for(let i=0;i<100;i++) e.update(bar(9999,100));
  assert.equal(steps,10100); assert.equal(e.length,10000);
});
test('calendar catches malformed or unaligned confirmed observations', () => {
  const r=sessionCoverage(calendar(),'2026-11-23',[bar(0),{...bar(1),high:0},{...bar(1),time:start+step+60000}],5,start+3*step);
  assert.equal(r.invalid,1); assert.equal(r.misaligned,1); assert.equal(r.missing,2);
});
