// SPDX-License-Identifier: MPL-2.0
// Run from the repository after npm test. Optional argument: old compiled core directory.
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { futuresLevels } from '../../dist/typescript/core/futures-levels.js';
import { futuresFixtureBars } from '../../dist/typescript/core/futures-fixtures.js';
const bars=futuresFixtureBars(1);
const settings={minutes:1,states:false,clusters:false,anchor:'Week',fib:true,fibAnchor:'Previous Week'};
function measure(fn){
  fn(bars,settings);
  const times=[];
  for(let i=0;i<5;i++){const start=performance.now();fn(bars,settings);times.push(performance.now()-start);}
  times.sort((a,b)=>a-b);return {medianMs:+times[2].toFixed(2),samplesMs:times.map(t=>+t.toFixed(2))};
}
const old=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2],'futures-levels.js')).href):null;
console.log(JSON.stringify({bars:bars.length,settings,node:process.version,baseline:old?measure(old.futuresLevels):null,a7:measure(futuresLevels)},null,2));
