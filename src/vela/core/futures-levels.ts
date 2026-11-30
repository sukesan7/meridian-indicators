// SPDX-License-Identifier: MPL-2.0
import { type Bar, isValidBar, hasValidVolume, isIntradayMinutes, newYorkClock, nominalFuturesTradingDateFromClock, previousNominalWeekday } from './market-data.js';

export type Anchor = 'RTH' | 'Full Futures Session' | 'Week';
export type FibAnchor = 'Opening Range' | 'Initial Balance' | 'Overnight' | 'Previous Day' | 'Previous Week';
export interface FuturesSettings {
  minutes: number; tick: number; orMinutes: number; ibMinutes: number;
  anchor: Anchor; deviation: 'Volume-weighted' | 'Unweighted'; carry: boolean;
  dayBasis: 'RTH' | 'Full Futures Session'; bands: readonly number[];
  fib: boolean; fibAnchor: FibAnchor; retracements: readonly number[]; projections: readonly number[];
  clusterMode: 'Ticks' | 'ATR'; clusterTicks: number; clusterAtrFactor: number; clusterMinimum: number; clusterMinimumFamilies: number; clusterMaximum: number; clusterPaddingTicks: number;
  stateMode: 'Ticks' | 'ATR'; touchTicks: number; touchAtr: number; acceptTicks: number; acceptCloses: number; minimumWick: number; cooldown: number; stateContactExpiry: number;
  atrLength: number; lastBarConfirmed: boolean; states: boolean; clusters: boolean;
  showOpens: boolean; showOvernight: boolean; showOR: boolean; showIB: boolean; showVWAP: boolean; showDay: boolean; showWeek: boolean;
}
export const DEFAULT_FUTURES: FuturesSettings = {
  minutes: 5, tick: .25, orMinutes: 15, ibMinutes: 60, anchor: 'RTH', deviation: 'Volume-weighted', carry: false,
  dayBasis: 'RTH', bands: [1,2], fib: false, fibAnchor: 'Initial Balance', retracements: [.382,.5,.618], projections: [.272,.618,1],
  clusterMode: 'Ticks', clusterTicks: 8, clusterAtrFactor: .08, clusterMinimum: 2, clusterMinimumFamilies: 2, clusterMaximum: 5, clusterPaddingTicks: 1,
  stateMode: 'Ticks', touchTicks: 4, touchAtr: .04, acceptTicks: 2, acceptCloses: 2, minimumWick: .08, cooldown: 3, stateContactExpiry: 12,
  atrLength: 14, lastBarConfirmed: false, states: true, clusters: true,
  showOpens: true, showOvernight: true, showOR: true, showIB: true, showVWAP: true, showDay: true, showWeek: true
};
export const LEVEL_META = {
  sessionOpen: ['Session Open','#94A3B8',1.15], rthOpen: ['RTH Open','#C4B5FD',1.15],
  onHigh: ['ONH','#94A3B8',1.45], onLow: ['ONL','#94A3B8',1.45], onMid: ['ON midpoint','#94A3B8',0],
  orHigh: ['ORH','#F87171',1.70], orLow: ['ORL','#2DD4BF',1.70], orMid: ['OR midpoint','#C4B5FD',0],
  ibHigh: ['IBH','#F87171',1.90], ibLow: ['IBL','#2DD4BF',1.90], ibMid: ['IB midpoint','#C4B5FD',0],
  priorHigh: ['PDH','#38BDF8',2.20], priorLow: ['PDL','#38BDF8',2.20],
  weekHigh: ['PWH','#8B5CF6',2.40], weekLow: ['PWL','#8B5CF6',2.40],
  vwap: ['VWAP','#2DD4BF',1.35], upper1: ['VWAP upper 1','#64748B',1.10], lower1: ['VWAP lower 1','#64748B',1.10],
  upper2: ['VWAP upper 2','#64748B',.95], lower2: ['VWAP lower 2','#64748B',.95], upper3: ['VWAP upper 3','#64748B',.80], lower3: ['VWAP lower 3','#64748B',.80],
  fibR1: ['Fib retracement 1','#C4B5FD',.70], fibR2: ['Fib retracement 2','#C4B5FD',.75], fibR3: ['Fib retracement 3','#C4B5FD',.70],
  fibUp1: ['Fib Up 1','#C4B5FD',.75], fibUp2: ['Fib Up 2','#C4B5FD',.75], fibUp3: ['Fib Up 3','#C4B5FD',.75],
  fibDown1: ['Fib Down 1','#C4B5FD',.75], fibDown2: ['Fib Down 2','#C4B5FD',.75], fibDown3: ['Fib Down 3','#C4B5FD',.75]
} as const;
export type Key = keyof typeof LEVEL_META;
export const KEYS = Object.keys(LEVEL_META) as Key[];
export type Prices = Record<Key, number | null>;
export type Interaction = 'accepted_above' | 'accepted_below' | 'bullish_rejection' | 'bearish_rejection';
export interface LevelEvent { time: number; key: Key; price: number; state: Interaction; score: number; }
export interface Cluster { center: number; low: number; high: number; score: number; keys: Key[]; }
export interface FuturesFrame {
  time: number; tradingDate: string | null; phase: 'overnight' | 'RTH' | 'post-RTH' | 'closed';
  prices: Prices; developing: Partial<Prices>; identities: Partial<Record<Key,string>>;
  status: { full: string; overnight: string; rth: string; or: string; ib: string; vwap: string; priorDay: string; priorWeek: string };
  atr: number | null; event: LevelEvent | null;
}
export interface FuturesResult { frames: FuturesFrame[]; clusters: Cluster[]; lastEvent: LevelEvent | null; }
const blank = () => Object.fromEntries(KEYS.map(k=>[k,null])) as Prices;
const dateShift = (date: string, n: number) => { const d = new Date(date+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
function monday(date: string): string { return dateShift(date,-((new Date(date+'T00:00:00Z').getUTCDay()+6)%7)); }
interface Window { start: number; end: number; next: number; ok: boolean; open: number|null; high: number; low: number; }
const window = (start:number,end:number):Window => ({start,end,next:start,ok:true,open:null,high:-Infinity,low:Infinity});
function feed(w:Window, m:number, b:Bar, minutes:number) {
  if(m<w.start || m>=w.end) return;
  if(m!==w.next || m+minutes>w.end) w.ok=false;
  w.next=m+minutes;
  if(w.open===null) w.open=b.open;
  w.high=Math.max(w.high,b.high); w.low=Math.min(w.low,b.low);
}
const complete=(w:Window)=>w.ok&&w.open!==null&&w.next===w.end;
const usable=(w:Window)=>w.ok&&w.open!==null;
function windowStatus(w:Window,m:number):string { return m<w.start?'waiting':!usable(w)?'incomplete':m>=w.end?(complete(w)?'confirmed':'incomplete'):'developing'; }
interface Day { date:string; full:Window; overnight:Window; rth:Window; or:Window; ib:Window; }
function day(date:string,o:FuturesSettings):Day {return {date,full:window(1080,2460),overnight:window(1080,2010),rth:window(2010,2400),or:window(2010,2010+o.orMinutes),ib:window(2010,2010+o.ibMinutes)};}
interface Vwap { key:string; weight:number; mean:number; m2:number; n:number; plain:number; plainM2:number; valid:boolean; }
function freshVwap(key:string):Vwap {return {key,weight:0,mean:0,m2:0,n:0,plain:0,plainM2:0,valid:true};}
function updateVwap(v:Vwap,b:Bar) {
  if(!hasValidVolume(b)) {v.valid=false;return;}
  const x=(b.high+b.low+b.close)/3, w=b.volume!;
  v.n++; const d=x-v.plain; v.plain+=d/v.n; v.plainM2+=d*(x-v.plain);
  if(w>0){const delta=x-v.mean;v.weight+=w;v.mean+=delta*w/v.weight;v.m2+=w*delta*(x-v.mean);}
}
const TRACKED = new Set<Key>(['priorHigh','priorLow','weekHigh','weekLow','orHigh','orLow','ibHigh','ibLow','onHigh','onLow','vwap','upper1','lower1','fibUp1','fibDown1','rthOpen','sessionOpen']);
interface Track { identity:string; price:number; above:number; below:number; last:number; contact:number|null; }
function isDynamic(k:Key) {return k==='vwap'||k==='upper1'||k==='lower1';}
// Match A1 family accounting and prevent chain-bridged clusters.
function family(k:Key, fibAnchor:FibAnchor):number {
  if(k.startsWith('fib'))return fibAnchor==='Overnight'?2:fibAnchor==='Previous Day'||fibAnchor==='Previous Week'?0:1;
  if(k.startsWith('prior')||k.startsWith('week'))return 0;
  if(k.startsWith('or')||k.startsWith('ib')||k==='rthOpen')return 1;
  if(k.startsWith('on')||k==='sessionOpen')return 2;
  return 3;
}
export function clusterPrices(prices:Prices, tolerance:number, minimum:number, maximum:number, padding:number, minimumFamilies=2, fibAnchor:FibAnchor='Initial Balance'):Cluster[] {
  if(!Number.isFinite(tolerance)||tolerance<=0||!Number.isInteger(minimum)||minimum<2||!Number.isInteger(maximum)||maximum<1||!Number.isFinite(padding)||padding<0||!Number.isInteger(minimumFamilies)||minimumFamilies<1||minimumFamilies>4) throw new RangeError('Invalid cluster settings');
  if(KEYS.some(k=>prices[k]!==null&&!Number.isFinite(prices[k])))throw new RangeError('Invalid cluster price');
  const candidates=KEYS.filter(k=>prices[k]!==null&&LEVEL_META[k][2]>0).sort((a,b)=>prices[a]!-prices[b]!);
  const result:Cluster[]=[]; let keys:Key[]=[];
  const flush=()=>{
    if(keys.length<minimum)return;
    const sums=[0,0,0,0], weights=[0,0,0,0], caps=[0,0,0,0];
    for(const k of keys){const f=family(k,fibAnchor),w=LEVEL_META[k][2];sums[f]+=prices[k]!*w;weights[f]+=w;caps[f]=Math.max(caps[f],w);}
    let weight=0,sum=0,count=0;
    for(let f=0;f<4;f++)if(weights[f]>0){weight+=caps[f];sum+=caps[f]*sums[f]/weights[f];count++;}
    if(count>=minimumFamilies&&weight>0)result.push({center:sum/weight,low:prices[keys[0]]!-padding,high:prices[keys.at(-1)!]!+padding,score:weight+count*.25,keys:[...keys]});
  };
  for(const k of candidates){if(keys.length&&prices[k]!-prices[keys[0]]!>tolerance){flush();keys=[];}keys.push(k);}
  flush();return result.sort((a,b)=>b.score-a.score||a.center-b.center).slice(0,maximum);
}
function settings(partial:Partial<FuturesSettings>):FuturesSettings {
  const o={...DEFAULT_FUTURES,...partial};
  if(!isIntradayMinutes(o.minutes)||!Number.isFinite(o.tick)||o.tick<=0)throw new RangeError('Unsupported interval or tick size');
  for(const n of [o.orMinutes,o.ibMinutes])if(!Number.isInteger(n)||n<o.minutes||n>390||n%o.minutes!==0)throw new RangeError('OR/IB must align with chart interval');
  if(!['RTH','Full Futures Session','Week'].includes(o.anchor)||!['RTH','Full Futures Session'].includes(o.dayBasis)||!['Volume-weighted','Unweighted'].includes(o.deviation)||!['Opening Range','Initial Balance','Overnight','Previous Day','Previous Week'].includes(o.fibAnchor)||!['Ticks','ATR'].includes(o.clusterMode)||!['Ticks','ATR'].includes(o.stateMode))throw new RangeError('Unsupported mode');
  for(const n of [o.atrLength,o.acceptCloses,o.clusterMinimum,o.clusterMaximum])if(!Number.isInteger(n)||n<1||n>200)throw new RangeError('Invalid count');
  for(const n of [o.clusterTicks,o.clusterAtrFactor,o.clusterPaddingTicks,o.touchTicks,o.touchAtr,o.acceptTicks,o.minimumWick,o.cooldown])if(!Number.isFinite(n)||n<0)throw new RangeError('Invalid tolerance');
  if(!Number.isInteger(o.clusterMinimumFamilies)||o.clusterMinimumFamilies<1||o.clusterMinimumFamilies>4||!Number.isInteger(o.stateContactExpiry)||o.stateContactExpiry<1||o.stateContactExpiry>100||o.clusterMinimum<2||!Number.isInteger(o.cooldown)||o.bands.length>3||o.retracements.length!==3||o.projections.length!==3||o.bands.some(n=>!Number.isFinite(n)||n<=0)||o.retracements.some(n=>!Number.isFinite(n)||n<0||n>1)||o.projections.some(n=>!Number.isFinite(n)||n<0))throw new RangeError('Invalid band or Fibonacci settings');
  return o;
}
/** Full chronological recompute; nominal sessions only. Strict missing-data handling
 * is intentional, not claimed Pine parity. No event on an unconfirmed final bar. */
export function futuresLevels(bars:readonly Bar[], partial:Partial<FuturesSettings>={}):FuturesResult {
  const o=settings(partial), frames:FuturesFrame[]=[]; let active:Day|undefined, prior:Day|undefined;
  let week='', weekDays:Day[]=[]; let previousWeek: {high:number;low:number}|undefined;
  let weekHistoryComplete=false; let v:Vwap|undefined;
  let prevClose:number|undefined, prevTime=-Infinity, atr:number|null=null, trSeed=0, lastEvent:LevelEvent|null=null;
  const tracked=new Map<Key,Track>();
  for(let i=0;i<bars.length;i++){
    const b=bars[i];if(!isValidBar(b)||b.time<=prevTime)throw new RangeError('Invalid or unordered OHLC bar');prevTime=b.time;
    const tr=Math.max(b.high-b.low,prevClose===undefined?0:Math.abs(b.high-prevClose),prevClose===undefined?0:Math.abs(b.low-prevClose));
    if(i<o.atrLength){trSeed+=tr;if(i===o.atrLength-1)atr=trSeed/o.atrLength;}else if(atr!==null)atr+=(tr-atr)/o.atrLength;
    const c=newYorkClock(b.time), date=nominalFuturesTradingDateFromClock(c), m=c.minute>=1080?c.minute:c.minute+1440;
    const p=blank(), developing:Partial<Prices>={}, identities:Partial<Record<Key,string>>={};
    const status:FuturesFrame['status']={full:'closed',overnight:'closed',rth:'closed',or:'closed',ib:'closed',vwap:'unavailable',priorDay:'unavailable',priorWeek:'unavailable'};
    const frame:FuturesFrame={time:b.time,tradingDate:date,phase:date===null?'closed':m<2010?'overnight':m<2400?'RTH':'post-RTH',prices:p,developing,identities,status,atr,event:null};
    const put=(k:Key,n:number,id:string)=>{if(Number.isFinite(n)){p[k]=n;identities[k]=id;}};
    const pair=(hi:Key,lo:Key,w:Window,id:string,mid?:Key)=>{put(hi,w.high,id);put(lo,w.low,id);if(mid)put(mid,(w.high+w.low)/2,id);};
    if(date!==null){
      if(!active||active.date!==date){
        if(active){
          // A carried RTH value is invalid if the anchor never reached its close.
          if(o.anchor==='RTH'&&v&&(!complete(active.rth)||active.date!==previousNominalWeekday(date)))v.valid=false;
          weekDays.push(active);prior=active.date===previousNominalWeekday(date)?active:undefined;
        }
        const wk=monday(date);
        if(wk!==week){
          const valid=week===dateShift(wk,-7)&&weekDays.length===5&&weekDays.every((d,j)=>d.date===dateShift(wk,-7+j)&&complete(d.full));
          previousWeek=valid?{high:Math.max(...weekDays.map(d=>d.full.high)),low:Math.min(...weekDays.map(d=>d.full.low))}:undefined;
          weekDays=[];week=wk;
        }
        const weekdayIndex=(new Date(date+'T00:00:00Z').getUTCDay()+6)%7;
        weekHistoryComplete=weekDays.length===weekdayIndex&&weekDays.every(d=>complete(d.full));
        active=day(date,o);
      }
      const a=active;for(const w of [a.full,a.overnight,a.rth,a.or,a.ib])feed(w,m,b,o.minutes);
      for(const name of ['full','overnight','rth','or','ib'] as const)status[name]=windowStatus(a[name],m);
      if(o.showOpens&&usable(a.full))put('sessionOpen',a.full.open!,date);
      if(o.showOpens&&frame.phase==='RTH'&&usable(a.rth))put('rthOpen',a.rth.open!,date);
      const range=(enabled:boolean,w:Window,hi:Key,lo:Key,mid:Key)=>{if(!enabled)return;if(m>=w.end&&complete(w))pair(hi,lo,w,date,mid);else if(m>=w.start&&m<w.end&&usable(w)){developing[hi]=w.high;developing[lo]=w.low;developing[mid]=(w.high+w.low)/2;}};
      range(o.showOvernight,a.overnight,'onHigh','onLow','onMid');
      if(frame.phase==='RTH'){range(o.showOR,a.or,'orHigh','orLow','orMid');range(o.showIB,a.ib,'ibHigh','ibLow','ibMid');}
      const pw=prior&&(o.dayBasis==='RTH'?prior.rth:prior.full);
      if(pw&&complete(pw)){status.priorDay='confirmed';if(o.showDay)pair('priorHigh','priorLow',pw,prior!.date);}
      if(previousWeek){status.priorWeek='confirmed';if(o.showWeek){put('weekHigh',previousWeek.high,dateShift(week,-7));put('weekLow',previousWeek.low,dateShift(week,-7));}}
      const inside=o.anchor==='RTH'?frame.phase==='RTH':true;
      const anchorKey=o.anchor==='Week'?week:date;
      if(!v||(v.key!==anchorKey&&(o.anchor!=='RTH'||inside)))v=freshVwap(anchorKey);
      if(inside){const windowOK=o.anchor==='RTH'?usable(a.rth):usable(a.full);
        if(!windowOK||o.anchor==='Week'&&!weekHistoryComplete)v.valid=false;
        updateVwap(v,b);
      }
      if(o.anchor==='RTH'&&m>=2400&&!complete(a.rth))v.valid=false;
      if((inside||o.carry)&&v.valid&&v.weight>0){status.vwap='developing';if(o.showVWAP){put('vwap',v.mean,v.key);const sd=Math.sqrt(Math.max(0,o.deviation==='Unweighted'?v.plainM2/v.n:v.m2/v.weight));o.bands.forEach((n,j)=>{put(`upper${j+1}` as Key,v!.mean+sd*n,v!.key);put(`lower${j+1}` as Key,v!.mean-sd*n,v!.key);});}}
      if(o.fib){const source=o.fibAnchor==='Opening Range'?a.or:o.fibAnchor==='Initial Balance'?a.ib:o.fibAnchor==='Overnight'?a.overnight:o.fibAnchor==='Previous Day'?pw:undefined;
        const lo=o.fibAnchor==='Previous Week'&&previousWeek?previousWeek.low:source&&m>=source.end&&complete(source)?source.low:source===pw&&pw&&complete(pw)?pw.low:undefined;
        const hi=o.fibAnchor==='Previous Week'&&previousWeek?previousWeek.high:source&&m>=source.end&&complete(source)?source.high:source===pw&&pw&&complete(pw)?pw.high:undefined;
        if(lo!==undefined&&hi!==undefined&&hi-lo>o.tick){const id=o.fibAnchor==='Previous Week'?dateShift(week,-7):o.fibAnchor==='Previous Day'?prior!.date:date;for(let j=0;j<3;j++){put(`fibR${j+1}` as Key,lo+(hi-lo)*o.retracements[j],id);put(`fibUp${j+1}` as Key,hi+(hi-lo)*o.projections[j],id);put(`fibDown${j+1}` as Key,lo-(hi-lo)*o.projections[j],id);}}
      }
    }
    if(o.states&&atr!==null&&(i<bars.length-1||o.lastBarConfirmed)){
      const touch=o.stateMode==='ATR'?(atr??0)*o.touchAtr:o.tick*o.touchTicks, buffer=o.tick*o.acceptTicks;
      for(const k of TRACKED){const price=p[k],identity=identities[k];if(price===null||!identity){tracked.delete(k);continue;}let t=tracked.get(k);
        if(t&&(t.identity!==identity||(!isDynamic(k)&&Math.abs(t.price-price)>Math.max(touch,2*o.tick))))t=undefined;
        const next:Track={identity,price,above:t?.above??0,below:t?.below??0,last:t?.last??-Infinity,contact:t?.contact??null};
        // First eligible observation is a baseline, not an interaction.
        if(t){
          const touched=b.low<=price+touch&&b.high>=price-touch;
          if(next.contact!==null&&i-next.contact>o.stateContactExpiry){next.contact=null;next.above=0;next.below=0;}
          if(touched&&next.contact===null)next.contact=i;
          if(next.contact!==null){
            const above=b.close>price+buffer,below=b.close<price-buffer;
            next.above=above?next.above+1:0;next.below=below?next.below+1:0;
            const state:Interaction|null=next.above>=o.acceptCloses?'accepted_above':next.below>=o.acceptCloses?'accepted_below':touched&&prevClose!==undefined&&prevClose>t.price&&above&&Math.min(b.open,b.close)-b.low>=atr*o.minimumWick?'bullish_rejection':touched&&prevClose!==undefined&&prevClose<t.price&&below&&b.high-Math.max(b.open,b.close)>=atr*o.minimumWick?'bearish_rejection':null;
            if(state&&(state.startsWith('accepted')||i-next.last>o.cooldown)){
              next.last=i;next.contact=null;next.above=0;next.below=0;
              const score=(state.startsWith('accepted')?2:1)*LEVEL_META[k][2]/(1+Math.abs(b.close-price)/(atr>0?atr:o.tick));
              if(!frame.event||score>frame.event.score)frame.event={time:b.time,key:k,price,state,score};
            }
          }
        }
        tracked.set(k,next);
      }
      if(frame.event)lastEvent=frame.event;
    }
    frames.push(frame);prevClose=b.close;
  }
  const latest=frames.at(-1);const tolerance=Math.max(o.tick,o.clusterMode==='ATR'?(latest?.atr??0)*o.clusterAtrFactor:o.clusterTicks*o.tick);
  return {frames,clusters:o.clusters&&latest&&(o.clusterMode!=='ATR'||latest.atr!==null)?clusterPrices(latest.prices,tolerance,o.clusterMinimum,o.clusterMaximum,o.clusterPaddingTicks*o.tick,o.clusterMinimumFamilies,o.fibAnchor):[],lastEvent};
}
