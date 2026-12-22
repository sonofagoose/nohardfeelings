import {rng} from './sim.mjs';
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*r())};
function g({P,smart,K,fix},r){
  const own=[];for(let k=0;k<2;k++)for(let p=0;p<P;p++)own.push(p);
  const A=Array.from({length:P},(_,i)=>Array.from({length:P},(_,j)=>i===j?0:gauss(r)*.9));
  let alive=[...own.keys()],dead=[],flipped=false,lastK=[],round=0;const cnt=p=>alive.filter(h=>own[h]===p).length;const outRound=Array(P).fill(null);
  while(alive.length>2){round++;const k=Math.min(K(alive.length),alive.length-2);
    if(fix&&alive.length===3){const d=[...Array(P).keys()].find(p=>cnt(p)===2);if(d!==undefined){const x=alive.find(h=>own[h]===d);alive=alive.filter(h=>h!==x);dead.push(x);break}}
    let c=alive.filter(h=>!lastK.includes(h));if(!flipped&&c.length>k+2)c=[...c].sort(()=>r()-.5).slice(0,k+2);
    const t={};c.forEach(x=>t[x]=0);
    for(const v of flipped?dead:alive){let b=null,bu=-1e9;for(const x of c){if(own[v]===own[x])continue;const u=A[own[v]][own[x]]-(alive.length<=4?smart*(cnt(own[x])===2?2:0):0)+gauss(r)*.6;if(u>bu){bu=u;b=x}}if(b!==null)t[b]++}
    const ord=[...c].sort((a,b)=>t[b]-t[a]||r()-.5);const kn=ord.slice(0,k),rest=ord.slice(k);const sh=rest.length&&alive.length>k+2&&t[rest[0]]>0&&(rest.length<2||t[rest[0]]>t[rest[1]])?rest[0]:null;
    const outs=[];for(const q of kn){let el=alive.filter(x=>!kn.includes(x)&&x!==sh&&!outs.includes(x)&&own[x]!==own[q]);if(!el.length)el=alive.filter(x=>x!==q&&x!==sh&&!outs.includes(x));if(!el.length)continue;
      outs.push(el.map(x=>[A[own[q]][own[x]]-smart*(cnt(own[x])===2?1.5:0)+gauss(r)*.6,x]).sort((a,b)=>a[0]-b[0])[0][1])}
    for(const x of outs){alive=alive.filter(y=>y!==x);dead.push(x);if(cnt(own[x])===0&&outRound[own[x]]===null)outRound[own[x]]=round}
    lastK=kn;if(!flipped&&dead.length>=P)flipped=true}
  return {same:own[alive[0]]===own[alive[1]],round,first:Math.min(...outRound.map(x=>x??99))}
}
for(const P of [3,4,5])for(const [n,K] of [['one Knife',()=>1],['Knife per 7',L=>Math.ceil(L/7)]])for(const smart of [0,.5,1]){const r=rng(5);const R=Array.from({length:8000},()=>g({P,smart,K},r));console.log(P+'p',n,'| target the doubles:',smart,'| both finalists one player',(100*R.filter(x=>x.same).length/8000).toFixed(0)+'%','| rounds',(R.reduce((s,x)=>s+x.round,0)/8000).toFixed(1))}
