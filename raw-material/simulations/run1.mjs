import {many,pct,avg,knivesPer7} from './sim.mjs';
const temps=[];for(const G of [0.5,1.5,3])for(const R of [0,0.8])for(const threat of [0.3,1.2])temps.push({G,R,threat});
const band=(o,f)=>{const v=temps.map((t,i)=>f(many({...o,...t},2500,i+1)));return [Math.min(...v),v.reduce((a,b)=>a+b)/v.length,Math.max(...v)].map(x=>x.toFixed(0)).join('/')};
console.log('min/mean/max across 12 temperaments');
console.log('N | rounds pre+post | real MC picks | tie% of votes | lastKnife wins | winner never held knife | first-round knife wins | fair | first shield wins | final tie');
for(const N of [5,6,7,8,9,10]){
 const R0=many({N},4000,9);
 console.log(N,'|',avg(R0,x=>x.pre).toFixed(0)+'+'+avg(R0,x=>x.post).toFixed(0),'|',avg(R0,x=>x.realPicks).toFixed(1),'|',(100*avg(R0,x=>x.ties)/avg(R0,x=>x.votes)).toFixed(0),
 '|',band({N},R=>pct(R,x=>x.win===x.lastKnife)),'|',band({N},R=>pct(R,x=>x.held[x.win]===0)),'|',band({N},R=>pct(R,x=>x.win===x.firstKnife)),'|',(100/N).toFixed(0),'|',band({N},R=>pct(R.filter(x=>x.firstShield!==null),x=>x.win===x.firstShield)),'|',band({N},R=>pct(R,x=>x.tie)));
}
