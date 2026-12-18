import assert from 'node:assert/strict';
import {calculateRisk,getRiskLevel} from '../src/engines/risk.engine.js';
import {getAffectedComponents} from '../src/engines/graph.engine.js';
let n=0;
for(let a=0;a<=8;a++)for(let i=0;i<=6;i++)for(const c of [false,true])for(const f of [false,true])for(const o of [false,true]){
 const r=calculateRisk({affectedCount:a,recentIncidentCount:i,hasCriticalComponent:c,previousReleaseFailed:f,hasOpenIncident:o});
 const raw=Math.min(a*10,30)+Math.min(i*10,30)+20*c+20*f+30*o;
 assert.equal(r.score,Math.min(raw,100)); assert.equal(r.reasons.reduce((s,x)=>s+x.points,0),raw); assert.equal(r.level,raw>=60?'high':raw>=30?'medium':'low'); n++;
}
for(const [s,l] of [[0,'low'],[29,'low'],[30,'medium'],[59,'medium'],[60,'high'],[100,'high']])assert.equal(getRiskLevel(s),l);
assert.deepEqual(getAffectedComponents([{_id:'A',dependsOn:['B']},{_id:'B',dependsOn:['A']}],'A'),[{componentId:'B',depth:1}]);
assert.deepEqual(getAffectedComponents([{_id:'A',dependsOn:['B','C']},{_id:'B',dependsOn:['C']},{_id:'C',dependsOn:[]}],'C'),[{componentId:'A',depth:1},{componentId:'B',depth:1}]);
assert.deepEqual(getAffectedComponents([{_id:'A',dependsOn:['B']},{_id:'B',dependsOn:[]}],'A'),[]);
console.log(`${n} risk combinations, 6 threshold checks, 3 graph assertions passed`);
