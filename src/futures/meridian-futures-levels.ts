// SPDX-License-Identifier: MPL-2.0
import { registerNativeIndicator, stableSeriesId, type NativeIndicator, type NativeIndicatorContext, type InputValue } from '@luxalgo/vela/plugin';
import { futuresLevels, KEYS, LEVEL_META, type FuturesSettings, type Anchor, type FibAnchor } from '../vela/core/futures-levels';

export const FUTURES_LEVELS = 'meridian.futures-levels-preview';
/** Public ID is unchanged so existing playground and host registrations continue working. */
export function registerFuturesLevels(): void {
  registerNativeIndicator({
    type:FUTURES_LEVELS,title:'Meridian — Futures Levels (preview)',shortTitle:'Meridian Futures Levels',paneHint:'price',overlay:true,waitsForHistory:true,
    inputsSchema:()=>[
      {key:'minutes',title:'Chart minutes (1, 5, 15; match chart)',type:'int',defval:5,min:1,max:15},
      {key:'tick',title:'Instrument tick size',type:'float',defval:.25,min:.00001},
      {key:'orMinutes',title:'Opening Range minutes',type:'int',defval:15,min:1,max:390},
      {key:'ibMinutes',title:'Initial Balance minutes',type:'int',defval:60,min:1,max:390},
      {key:'anchor',title:'VWAP anchor (RTH / Full Futures Session / Week)',type:'string',defval:'RTH'},
      {key:'deviation',title:'Deviation (Volume-weighted / Unweighted)',type:'string',defval:'Volume-weighted'},
      {key:'dayBasis',title:'Prior day basis (RTH / Full Futures Session)',type:'string',defval:'RTH'},
      {key:'carry',title:'Carry VWAP outside anchor',type:'bool',defval:false},
      {key:'opens',title:'Show session opens',type:'bool',defval:true},
      {key:'overnight',title:'Show overnight range',type:'bool',defval:true},
      {key:'or',title:'Show Opening Range',type:'bool',defval:true},
      {key:'ib',title:'Show Initial Balance',type:'bool',defval:true},
      {key:'developingOR',title:'Show developing OR',type:'bool',defval:true},
      {key:'developingIB',title:'Show developing IB',type:'bool',defval:false},
      {key:'midpoints',title:'Show OR / IB / overnight midpoints',type:'bool',defval:true},
      {key:'vwap',title:'Show VWAP',type:'bool',defval:true},
      {key:'bands',title:'Show deviation bands',type:'bool',defval:true},
      {key:'band3',title:'Show third deviation band',type:'bool',defval:false},
      {key:'prior',title:'Show prior day references',type:'bool',defval:true},
      {key:'week',title:'Show prior week references',type:'bool',defval:true},
      {key:'fib',title:'Show Fibonacci levels',type:'bool',defval:false},
      {key:'fibAnchor',title:'Fib anchor (Opening Range / Initial Balance / Overnight / Previous Day / Previous Week)',type:'string',defval:'Initial Balance'},
      {key:'clusters',title:'Show current confluence centers',type:'bool',defval:true},
      {key:'clusterTicks',title:'Confluence tolerance (ticks)',type:'float',defval:8,min:.25,max:100},
      {key:'states',title:'Calculate confirmed interactions',type:'bool',defval:true}
    ],
    defaultInputs:()=>({minutes:5,tick:.25,orMinutes:15,ibMinutes:60,anchor:'RTH',deviation:'Volume-weighted',dayBasis:'RTH',carry:false,opens:true,overnight:true,or:true,ib:true,developingOR:true,developingIB:false,midpoints:true,vwap:true,bands:true,band3:false,prior:true,week:true,fib:false,fibAnchor:'Initial Balance',clusters:true,clusterTicks:8,states:true}),
    create:():NativeIndicator=>{
      let ctx:NativeIndicatorContext|null=null,inputs:Record<string,InputValue>={},suspended=false;
      const compute=()=>{
        if(!ctx||suspended)return;
        const bars=ctx.bars();const flag=(k:string,d:boolean)=>Boolean(inputs[k]??d);
        const settings:Partial<FuturesSettings>={minutes:Number(inputs.minutes??5),tick:Number(inputs.tick??.25),orMinutes:Number(inputs.orMinutes??15),ibMinutes:Number(inputs.ibMinutes??60),anchor:String(inputs.anchor??'RTH') as Anchor,deviation:String(inputs.deviation??'Volume-weighted') as FuturesSettings['deviation'],dayBasis:String(inputs.dayBasis??'RTH') as FuturesSettings['dayBasis'],carry:flag('carry',false),showOpens:flag('opens',true),showOvernight:flag('overnight',true),showOR:flag('or',true),showIB:flag('ib',true),showVWAP:flag('vwap',true),bands:flag('bands',true)?flag('band3',false)?[1,2,3]:[1,2]:[],showDay:flag('prior',true),showWeek:flag('week',true),fib:flag('fib',false),fibAnchor:String(inputs.fibAnchor??'Initial Balance') as FibAnchor,clusters:flag('clusters',true),clusterTicks:Number(inputs.clusterTicks??8),states:flag('states',true)};
        let result:ReturnType<typeof futuresLevels>;
        try{result=futuresLevels(bars,settings);}catch{ctx.emit({series:[],priceLines:[]});return;}
        const instanceId=ctx.id;
        const keys=KEYS.filter(k=>(flag('midpoints',true)||!k.endsWith('Mid'))&&result.frames.some(f=>f.prices[k]!==null));
        const series=keys.map(k=>({id:stableSeriesId({instanceId,kind:'line',title:k,ordinal:0}),title:LEVEL_META[k][0],paneId:'',kind:'line' as const,points:bars.map((bar,i)=>({time:bar.time,value:result.frames[i].prices[k]})),style:{color:LEVEL_META[k][1],width:k==='vwap'?2:1,lineStyle:'solid' as const}}));
        const devKeys=KEYS.filter(k=>(!k.startsWith('or')||flag('developingOR',true))&&(!k.startsWith('ib')||flag('developingIB',false))&&(flag('midpoints',true)||!k.endsWith('Mid'))&&result.frames.some(f=>f.developing[k]!=null));
        const developing=devKeys.map(k=>({id:stableSeriesId({instanceId,kind:'line',title:`developing-${k}`,ordinal:0}),title:`${LEVEL_META[k][0]} (developing)`,paneId:'',kind:'line' as const,points:bars.map((bar,i)=>({time:bar.time,value:result.frames[i].developing[k]??null})),style:{color:'#A1A1AA',width:1,lineStyle:'dashed' as const}}));
        const priceLines=result.clusters.map((c,i)=>({id:stableSeriesId({instanceId,kind:'hline',title:'confluence',ordinal:i}),paneId:'',price:c.center,lineStyle:'dashed' as const,width:1,color:'#8B5CF6'}));
        ctx.emit({series:[...series,...developing],priceLines});
      };
      return {start:(context,initial)=>{ctx=context;inputs=initial;suspended=false;compute();},onBars:compute,onViewport:()=>{},setInputs:next=>{inputs={...inputs,...next};compute();},suspend:()=>{suspended=true;},resume:()=>{suspended=false;compute();},stop:()=>{ctx=null;}};
    }
  });
}
