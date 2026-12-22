import {many,pct,avg,knivesPer7} from './sim.mjs';
const temps=[];for(const G of [0.5,3])for(const R of [0,0.8])for(const threat of [0.3,1.2])temps.push({G,R,threat});
const all=(o,n=1200)=>temps.flatMap((t,i)=>many({...o,...t},n,i+1));
const f=(x,d=0)=>x.toFixed(d);
const part=process.argv[2];
if(part==='rides'){console.log('N | rides | jurors locked % | outcome already locked % | lastKnife wins | winner takes riders with them (avg) | first-out player shares the win % | early dead ever share %');
for(const N of [5,6,7,8,10,14,20])for(const rides of [null,'preflip','all']){const R=all({N,rides,K:knivesPer7},800);
 console.log(N,'|',rides??'none','|',f(100*avg(R,x=>x.locked/x.jury)),'|',f(pct(R,x=>x.decided)),'|',f(pct(R,x=>x.win===x.lastKnife)),'|',f(avg(R,x=>x.riders),2));}}
if(part==='last'){console.log('N | last cut by | lastKnife wins | 1-vote-or-tie finals % | avg margin/jury');
for(const N of [5,6,7,8,10])for(const lastCut of ['knife','dead']){const R=all({N,lastCut},1500);console.log(N,'|',lastCut,'|',f(pct(R,x=>x.win===x.lastKnife)),'|',f(pct(R,x=>x.margin<=1)),'|',f(100*avg(R,x=>x.margin/x.jury)))}}
if(part==='bloc'){console.log('N | bloc | someone from bloc wins % | fair % | ratio  (one Knife) || knivesPer7');
for(const N of [6,7,8,10,14,20])for(const bloc of [2,3]){const R=all({N,bloc},1000),Q=all({N,bloc,K:knivesPer7},1000);const fair=100*bloc/N;const a=pct(R,x=>x.win<bloc),b=pct(Q,x=>x.win<bloc);console.log(N,'|',bloc,'|',f(a),'|',f(fair),'|',f(a/fair,2),'||',f(b),f(b/fair,2))}}
