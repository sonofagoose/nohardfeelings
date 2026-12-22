import {rng} from './sim.mjs';
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*r())};
// heads: each has owner (human index) or stray (-1)
export function g(o,r){
  const {P,mode,strays=0,G=1.5,R=0.5,threat=0.7,strayCost=1,K=L=>Math.max(1,Math.ceil(L/7))}=o;
  const own=[];if(mode==='two'){for(let k=0;k<2;k++)for(let p=0;p<P;p++)own.push(p)}else{for(let p=0;p<P;p++)own.push(p);for(let s=0;s<strays;s++)own.push(-1)}
  const H=own.length;const pop=Array.from({length:P},()=>gauss(r)*.5);
  const A=Array.from({length:P},(_,i)=>Array.from({length:P},(_,j)=>i===j?0:gauss(r)*.8+pop[j]));
  let alive=[...own.keys()],dead=[],flipped=false,lastK=[],round=0;const cutter=Array(H).fill(null),held=Array(P).fill(0);
  const outRound=Array(P).fill(null);const flipAt=Math.floor(H/2);const strayCuts=[];
  const lik=(i,h)=>own[h]===-1?-0.2:A[i][own[h]];
  while(alive.length>2){round++;const k=Math.min(K(alive.length),alive.length-2);
    let c=alive.filter(h=>!lastK.includes(h));
    if(!flipped&&c.length>k+2)c=[...c].sort(()=>r()-.5).slice(0,k+2);
    const voters=flipped?dead:alive;const t={};c.forEach(x=>t[x]=0);
    for(const v of voters){let b=null,bu=-1e9;for(const x of c){if(x===v)continue;if(own[v]!==-1&&own[v]===own[x])continue;const u=own[v]===-1?r():lik(own[v],x)+gauss(r)*.6;if(u>bu){bu=u;b=x}}if(b!==null)t[b]++}
    const ord=[...c].sort((a,b)=>t[b]-t[a]||r()-.5);const kn=ord.slice(0,k),rest=ord.slice(k);
    const sh=rest.length&&alive.length>k+2&&t[rest[0]]>0&&(rest.length<2||t[rest[0]]>t[rest[1]])?rest[0]:null;
    const outs=[];
    for(const q of kn){let el=alive.filter(x=>!kn.includes(x)&&x!==sh&&!outs.includes(x)&&!(own[q]!==-1&&own[x]===own[q]));if(!el.length)el=alive.filter(x=>x!==q&&!outs.includes(x));
      const tgt=own[q]===-1?el[Math.floor(r()*el.length)]:el.map(x=>[own[x]===-1?strayCost+gauss(r)*.6:lik(own[q],x)-threat*pop[own[x]]+gauss(r)*.6,x]).sort((a,b)=>a[0]-b[0])[0][1];
      outs.push(tgt);cutter[tgt]=own[q];if(own[q]!==-1){held[own[q]]++;if(own[tgt]!==-1)A[own[tgt]][own[q]]-=G}}
    for(const x of outs){alive=alive.filter(y=>y!==x);dead.push(x);if(own[x]===-1)strayCuts.push(round);else if(!alive.some(y=>own[y]===own[x])&&outRound[own[x]]===null)outRound[own[x]]=round}
    lastK=kn;if(!flipped&&dead.length>=flipAt)flipped=true;
    if(mode==='two'&&own[alive[0]]===own[alive[1]]&&alive.length===2)break;
  }
  const [a,b]=alive;const same=own[a]===own[b]&&own[a]!==-1;
  let va=0,vb=0,hj=new Set(),hvotes=0;let win=null;
  if(!same){for(const d of dead){if(mode==='two'&&(own[d]===own[a]||own[d]===own[b]))continue;let v;if(own[d]===-1){v=cutter[d]===own[a]&&own[a]!==-1?b:cutter[d]===own[b]&&own[b]!==-1?a:(r()<.5?a:b)}else{hj.add(own[d]);hvotes++;const s=h=>own[h]===-1?-1.5:A[own[d]][own[h]]+R*held[own[h]];v=s(a)+gauss(r)*.8>s(b)+gauss(r)*.8?a:b}if(v===a)va++;else vb++}win=va>vb?a:vb>va?b:(r()<.5?a:b)}else win=a;
  const outs=outRound.filter(x=>x!==null);const first=outs.length?Math.min(...outs):null;
  return {rounds:round,first,firstWait:first?(round-first)/round:0,noHumanOutBeforeLast:first===null||first===round,same,humanJurors:hj.size,strayWins:win!==null&&own[win]===-1,strayFinal:own[a]===-1||own[b]===-1,firstCutStray:strayCuts.includes(1),humansCut:outs.length}
}
const run=(o,n=6000)=>{const r=rng(7);return Array.from({length:n},()=>g(o,r))};
const p=(R,f)=>(100*R.filter(f).length/R.length).toFixed(0),av=(R,f)=>(R.reduce((s,x)=>s+f(x),0)/R.length).toFixed(1);
console.log('setup | rounds | first human fully out: round | share of rounds they sit out % | same player holds both finalists % | human jurors | first cut is a stray % | stray reaches final % | stray wins %');
const row=(n,o)=>{const R=run(o);console.log(n,'|',av(R,x=>x.rounds),'|',av(R.filter(x=>x.first),x=>x.first),'|',(100*R.reduce((s,x)=>s+x.firstWait,0)/R.length).toFixed(0),'|',p(R,x=>x.same),'|',av(R,x=>x.humanJurors),'|',p(R,x=>x.firstCutStray),'|',p(R,x=>x.strayFinal),'|',p(R,x=>x.strayWins))};
row('3p two numbers (one Knife)',{P:3,mode:'two',K:()=>1});row('4p two numbers (one Knife)',{P:4,mode:'two',K:()=>1});
row('3p two numbers',{P:3,mode:'two'});row('4p two numbers',{P:4,mode:'two'});row('5p two numbers',{P:5,mode:'two'});
row('5p alone',{P:5,mode:'one'});row('6p alone',{P:6,mode:'one'});
for(const [P,s] of [[2,5],[3,4],[3,3],[4,3],[4,2],[5,2],[6,1]])for(const strayCost of [0,1])row(`${P}p + ${s} strays cost ${strayCost}`,{P,mode:'one',strays:s,strayCost});
