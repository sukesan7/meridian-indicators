// SPDX-License-Identifier: MPL-2.0
import { type FixtureBar, type FixtureScenario } from './fixtures.js';
import { type IntradayMinutes, isIntradayMinutes } from './market-data.js';
/** Two synthetic weeks of nominal CME sessions (winter ET), plus Monday. */
export function futuresFixtureBars(minutes:IntradayMinutes, scenario:FixtureScenario='normal'):FixtureBar[] {
  if(!isIntradayMinutes(minutes))throw new RangeError('Unsupported interval');
  const dates=['2026-11-09','2026-11-10','2026-11-11','2026-11-12','2026-11-13','2026-11-16','2026-11-17','2026-11-18','2026-11-19','2026-11-20','2026-11-23'];
  const result:FixtureBar[]=[]; const round=(x:number)=>Math.round(x*4)/4;
  for(let d=0;d<dates.length;d++){
    const start=Date.parse(dates[d]+'T23:00:00Z')-86400000;
    const end=scenario==='early-close'&&d===9?1140:d===10?1320:1380; // 13:00 ET
    let last=round(22000+d*12);
    for(let elapsed=0;elapsed<end;elapsed+=minutes){
      const open=last, close=round(22000+d*12+elapsed/45+18*Math.sin(elapsed/61+d));
      const high=round(Math.max(open,close)+2), low=round(Math.min(open,close)-2);
      const volume=scenario==='zero-volume'&&d===10?0:Math.round(minutes*(100+150*(1+Math.sin(elapsed/75))));
      last=close;
      if(scenario==='missing-bar'&&d===10&&elapsed===930+3*minutes)continue;
      result.push({time:start+elapsed*60000,open,high,low,close,volume});
    }
  }
  if(scenario==='revised-last'){const b=result.at(-1)!;b.close+=5;b.high=Math.max(b.high,b.close);b.volume*=2;}
  return result;
}
