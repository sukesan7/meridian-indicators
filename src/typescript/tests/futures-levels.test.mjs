// SPDX-License-Identifier: MPL-2.0
import test from 'node:test';
import assert from 'node:assert/strict';
import { futuresLevels, clusterPrices, KEYS } from '../../../dist/typescript/core/futures-levels.js';
import { futuresFixtureBars } from '../../../dist/typescript/core/futures-fixtures.js';
const b=(t,p=100,v=10)=>({time:Date.parse(t),open:p,high:p+1,low:p-1,close:p,volume:v});
const rth=(date,base=100,minutes=5)=>Array.from({length:390/minutes},(_,i)=>b(new Date(Date.parse(date+'T14:30Z')+i*minutes*60000).toISOString(),base+i));
const full=(date,base=100,minutes=5)=>Array.from({length:1380/minutes},(_,i)=>b(new Date(Date.parse(date+'T23:00Z')-86400000+i*minutes*60000).toISOString(),base+i));
const frames=(bars,options={})=>futuresLevels(bars,options).frames;
const last=(bars,options={})=>frames(bars,options).at(-1);
test('overnight belongs to next trading date and resets at evening open',()=>{
  const f=frames([...full('2026-11-20'),b('2026-11-22T23:00Z',300)]);
  assert.equal(f.at(-1).tradingDate,'2026-11-23');assert.equal(f.at(-1).prices.sessionOpen,300);assert.equal(f.at(-1).prices.onHigh,null);assert.equal(f.at(-1).prices.rthOpen,null);
});
test('overnight range is confirmed only at RTH open',()=>{
  const f=frames(full('2026-11-23'));
  assert.equal(f[185].prices.onHigh,null);assert.equal(f[185].developing.onHigh,286);
  assert.equal(f[186].prices.onHigh,286);assert.equal(f[186].prices.onLow,99);assert.equal(f[186].prices.rthOpen,286);
});
test('OR and IB remain developing until completed and midpoint matches',()=>{
  const f=frames(rth('2026-11-23'));assert.equal(f[2].prices.orHigh,null);assert.equal(f[2].developing.orHigh,103);assert.equal(f[3].prices.orHigh,103);assert.equal(f[3].prices.orMid,101);assert.equal(f[11].prices.ibHigh,null);assert.equal(f[12].prices.ibHigh,112);
});
test('RTH-only history never invents overnight or full session open',()=>{const f=last(rth('2026-11-23'));assert.equal(f.prices.onHigh,null);assert.equal(f.prices.sessionOpen,null);assert.equal(f.status.full,'incomplete');assert.notEqual(f.prices.vwap,null);});
test('full VWAP fails closed on RTH-only data',()=>{assert.equal(last(rth('2026-11-23'),{anchor:'Full Futures Session'}).prices.vwap,null);});
test('RTH VWAP weighted and unweighted deviation use known values',()=>{const bars=[b('2026-11-23T14:30Z',100,1),b('2026-11-23T14:35Z',104,3)];let f=last(bars);assert.equal(f.prices.vwap,103);assert.ok(Math.abs(f.prices.upper1-(103+Math.sqrt(3)))<1e-10);f=last(bars,{deviation:'Unweighted'});assert.equal(f.prices.upper1,105);});
test('full session VWAP resets at evening boundary',()=>{const f=last([...full('2026-11-20'),b('2026-11-22T23:00Z',300)],{anchor:'Full Futures Session'});assert.equal(f.prices.vwap,300);});
test('previous RTH and full day bases are distinct and completed',()=>{const bars=[...full('2026-11-20'),b('2026-11-22T23:00Z',300)];assert.equal(last(bars).prices.priorHigh,364);assert.equal(last(bars,{dayBasis:'Full Futures Session'}).prices.priorHigh,376);});
test('missing entire weekday or shortened prior session invalidates prior day',()=>{assert.equal(last([...rth('2026-11-19'),b('2026-11-23T14:30Z')]).prices.priorHigh,null);assert.equal(last([...rth('2026-11-20').slice(0,42),b('2026-11-23T14:30Z')]).prices.priorHigh,null);});
test('completed full previous week and weekly anchor reset',()=>{const bars=['16','17','18','19','20'].flatMap((d,i)=>full('2026-11-'+d,100+i*10,15));bars.push(b('2026-11-22T23:00Z',300));const f=last(bars,{minutes:15,anchor:'Week'});assert.equal(f.prices.weekHigh,232);assert.equal(f.prices.weekLow,99);assert.equal(f.prices.vwap,300);});
test('partial previous week and midweek weekly VWAP are unavailable',()=>{const bars=[...full('2026-11-19'),...full('2026-11-20'),b('2026-11-22T23:00Z')];assert.equal(last(bars).prices.weekHigh,null);assert.equal(last(full('2026-11-19'),{anchor:'Week'}).prices.vwap,null);});
test('fib uses completed range only and exact configured ratios',()=>{const f=frames(rth('2026-11-23'),{fib:true,fibAnchor:'Opening Range'});assert.equal(f[2].prices.fibR2,null);assert.equal(f[3].prices.fibR2,101);assert.ok(Math.abs(f[3].prices.fibUp1-104.088)<1e-10);});
test('cluster family caps, ranking and padding match A1 Pine formula',()=>{const p=Object.fromEntries(KEYS.map(k=>[k,null]));p.priorHigh=100;p.weekHigh=101;p.orHigh=101;const c=clusterPrices(p,2,2,5,.25);assert.equal(c.length,1);assert.ok(Math.abs(c[0].score-4.6)<1e-10);assert.ok(Math.abs(c[0].center-(2.4*(220+242.4)/4.6+1.7*101)/4.1)<1e-10);assert.equal(c[0].low,99.75);assert.equal(c[0].high,101.25);});
test('missing bar suppresses affected anchors but completed OR stays valid',()=>{const bars=rth('2026-11-23');bars.splice(5,1);const f=last(bars);assert.equal(f.prices.vwap,null);assert.equal(f.prices.orHigh,103);assert.equal(f.prices.ibHigh,null);});
test('missing volume suppresses VWAP, zero volume is not invented',()=>{const bars=rth('2026-11-23');bars[3].volume=null;assert.equal(last(bars).prices.vwap,null);assert.equal(last(rth('2026-11-23').map(x=>({...x,volume:0}))).prices.vwap,null);});
test('revised final candle preserves historical frames, no forming-bar events',()=>{const bars=rth('2026-11-23').slice(0,10);const a=futuresLevels(bars),changed=[...bars.slice(0,-1),{...bars.at(-1),volume:80}];const z=futuresLevels(changed);assert.deepEqual(a.frames.slice(0,-1),z.frames.slice(0,-1));assert.equal(z.frames.at(-1).event,null);});
test('confirmed acceptance event and source reset',()=>{const bars=[b('2026-11-23T14:30Z',100),b('2026-11-23T14:35Z',101),b('2026-11-23T14:40Z',102)];const o={atrLength:1,minimumWick:2,showVWAP:false,showOvernight:false,showOR:false,showIB:false,showDay:false,showWeek:false};assert.equal(last(bars,o).event,null);assert.equal(last(bars,{...o,lastBarConfirmed:true}).event.state,'accepted_above');const f=last([...bars,b('2026-11-24T14:30Z',110)],{...o,lastBarConfirmed:true});assert.equal(f.event,null);});
test('futures fixture exercises all references, scenarios and supported intervals',()=>{for(const minutes of [1,5,15]){const bars=futuresFixtureBars(minutes);const f=last(bars,{minutes});assert.equal(f.tradingDate,'2026-11-23');assert.equal(f.phase,'RTH');assert.notEqual(f.prices.weekHigh,null);assert.notEqual(f.prices.vwap,null);assert.notEqual(f.prices.onHigh,null);}assert.equal(last(futuresFixtureBars(5,'missing-bar')).prices.vwap,null);assert.equal(last(futuresFixtureBars(5,'early-close')).prices.priorHigh,null);});
test('invalid settings and unordered bars fail closed',()=>{const bars=rth('2026-11-23');assert.throws(()=>futuresLevels(bars,{orMinutes:7}));assert.throws(()=>futuresLevels([bars[0],bars[0]]));assert.throws(()=>futuresLevels(bars,{anchor:'other'}));});
