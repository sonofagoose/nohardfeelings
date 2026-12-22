import {rng} from './sim.mjs';
const sh=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// eight guests, each player secretly rides with 3. One shields, the other cuts. Last guest standing wins it for whoever rides with them;
// if nobody does, whoever's last ride lasted longest.
function play(b0,b1,order,r){
  const d=sh([0,1,2,3,4,5,6,7],r);const own=Array(8).fill(-1);d.slice(0,3).forEach(n=>own[n]=0);d.slice(3,6).forEach(n=>own[n]=1);
  const B=[b0,b1];let alive=[0,1,2,3,4,5,6,7],lastS=[null,null];const sus=[Array(8).fill(0),Array(8).fill(0)];const outOrder=[];let i=0;
  while(alive.length>1){const h=order[i++],o=1-h;
    // o shields one: own (honest) or a decoy
    let c=alive.filter(n=>n!==lastS[o]);if(!c.length)c=alive;
    const mine=c.filter(n=>own[n]===o),not=c.filter(n=>own[n]!==o);
    let s=(mine.length&&(r()>B[o].bluff||!not.length||alive.length<=2))?mine[Math.floor(r()*mine.length)]:not.length?not[Math.floor(r()*not.length)]:c[0];
    lastS[o]=s;sus[h][s]+=B[h].read;
    let el=alive.filter(n=>n!==s);
    const t=el.map(n=>[(own[n]===h?-10:0)+sus[h][n]+r(),n]).sort((a,b)=>b[0]-a[0])[0][1];
    alive=alive.filter(n=>n!==t);outOrder.push(t);
  }
  let w=own[alive[0]];if(w<0){for(let k=outOrder.length-1;k>=0;k--)if(own[outOrder[k]]>=0){w=own[outOrder[k]];break}}return w}
for(const [name,order] of [['ABBAABB',[0,1,1,0,0,1,1]],['ABABABA',[0,1,0,1,0,1,0]],['ABBABAA',[0,1,1,0,1,0,0]],['ABBAABA',[0,1,1,0,0,1,0]]])
for(const [n,a,b] of [['honest v honest',{bluff:0,read:1},{bluff:0,read:1}],['A bluffs 35%',{bluff:.35,read:1},{bluff:0,read:1}],['B bluffs 35%',{bluff:0,read:1},{bluff:.35,read:1}],['both bluff',{bluff:.35,read:.6},{bluff:.35,read:.6}]]){const r=rng(11);let w=0;const k=20000;for(let i=0;i<k;i++)w+=play(a,b,order,r)===0;console.log(name,'|',n,'| A wins',(100*w/k).toFixed(0)+'%')}
