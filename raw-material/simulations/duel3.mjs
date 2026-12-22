import {rng} from './sim.mjs';
const sh=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// N strangers, each rides with 3 (dealt, no overlap). Each round both at once: shield one, cut one. Shield blocks. First to have no ride left loses.
function play(N,b,r){const d=sh([...Array(N).keys()],r);const own=Array(N).fill(-1);d.slice(0,3).forEach(n=>own[n]=0);d.slice(3,6).forEach(n=>own[n]=1);
 let al=[...Array(N).keys()];const last=[null,null];const sus=[Array(N).fill(0),Array(N).fill(0)];let rd=0;
 while(rd<40){rd++;const S=[],C=[];
  for(const p of [0,1]){let c=al.filter(n=>n!==last[p]);const mine=c.filter(n=>own[n]===p);const pool=mine.length&&r()>b[p].decoy?mine:c;S[p]=pool[Math.floor(r()*pool.length)];last[p]=S[p];
   const el=al.filter(n=>own[n]!==p);C[p]=el.map(n=>[sus[p][n]*b[p].read+r(),n]).sort((x,y)=>y[0]-x[0])[0][1]}
  const outs=[];for(const p of [0,1]){const o=1-p;if(S[o]===C[p])sus[p][C[p]]+=1;else outs.push(C[p]);sus[p][C[o]]-=2}
  al=al.filter(n=>!outs.includes(n));const a=al.filter(n=>own[n]===0).length,bb=al.filter(n=>own[n]===1).length;
  if(!a||!bb)return {w:a?0:bb?1:2,rd}}
 return {w:2,rd}}
for(const N of [8,9,10])for(const [n,b] of [['same',[{decoy:.2,read:1},{decoy:.2,read:1}]],['A reads, B guesses',[{decoy:.2,read:1},{decoy:.2,read:0}]],['A never decoys',[{decoy:0,read:1},{decoy:.3,read:1}]]]){const r=rng(4);const k=30000;let w=0,t=0,l=0;for(let i=0;i<k;i++){const g=play(N,b,r);w+=g.w===0;t+=g.w===2;l+=g.rd}console.log(N,n,'A',(100*w/k).toFixed(0),'B',(100*(k-w-t)/k).toFixed(0),'both lose last ride at once',(100*t/k).toFixed(0),'rounds',(l/k).toFixed(1))}
