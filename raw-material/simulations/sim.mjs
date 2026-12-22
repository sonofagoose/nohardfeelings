// My own toy model of the game. Bots act on likes, grudges and threat. It tests STRUCTURE, not people.
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const gauss=r=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185*r())}
export function knivesNow(L){return 1}
export const knivesPer7=L=>Math.max(1,Math.ceil(L/7)); // 1 up to 7, 2 up to 14, 3 up to 21
export function game(o,r){
  const {N,G=1.5,R=0.5,threat=0.7,noise=1,K=knivesNow,rides=null,lastCut='knife',bloc=0,talk=1}=o;
  const pop=Array.from({length:N},()=>gauss(r)*0.5);
  const A=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>i===j?0:gauss(r)*0.8+pop[j]));
  for(let i=0;i<bloc;i++)for(let j=0;j<bloc;j++)if(i!==j)A[i][j]+=3;
  let alive=[...Array(N).keys()],dead=[],mc=null,lastK=[],flipped=false,round=0;
  const held=Array(N).fill(0),shields=Array(N).fill(0),outAt=Array(N).fill(null);
  const ride=Array(N).fill(null);const flipAt=Math.floor(N/2);
  const st={rounds:0,pre:0,post:0,realPicks:0,ties:0,votes:0,forcedVotes:0,firstKnife:null,firstShield:null,lastKnife:null};
  const pick1=a=>a[Math.floor(r()*a.length)];
  while(alive.length>2){
    round++;const k=Math.min(K(alive.length),alive.length-2);
    if(flipped)st.post++;else st.pre++;
    let c=alive.filter(i=>!lastK.includes(i));
    const boss=mc??pick1(alive);
    if(!flipped){
      if(mc===null)c=c.filter(i=>i!==boss);
      const want=k+2;
      if(c.length>want){st.realPicks++;c=[...c].sort((a,b)=>(A[boss][b]+(ride[boss]===b?3:0)+gauss(r)*noise)-(A[boss][a]+(ride[boss]===a?3:0)+gauss(r)*noise)).slice(0,want)}
    }
    const voters=flipped?dead:alive;const t=Object.fromEntries(c.map(x=>[x,0]));const by={};
    for(const v of voters){let best=null,bu=-1e9;for(const x of c){if(x===v)continue;const u=A[v][x]+(ride[v]===x?4:0)+gauss(r)*noise*0.6;if(u>bu){bu=u;best=x}}if(best!==null){t[best]++;by[v]=best}}
    st.votes++;
    const ord=[...c].sort((a,b)=>t[b]-t[a]||(r()-.5));
    if(ord.length>1&&ord.length>k&&t[ord[k-1]]===t[ord[k]])st.ties++;
    if(c.length<=k)st.forcedVotes++;
    const K_=ord.slice(0,k);let sh=null;const rest=ord.slice(k);
    if(rest.length&&alive.length>k+2&&t[rest[0]]>0&&(rest.length<2||t[rest[0]]>t[rest[1]]))sh=rest[0];
    if(round===1){st.firstKnife=K_[0];st.firstShield=sh}
    K_.forEach(x=>held[x]++);if(sh!==null)shields[sh]++;
    if(alive.length===3)st.lastKnife=K_[0];
    if(alive.length===3&&lastCut==='dead'){
      const tt=Object.fromEntries(alive.map(x=>[x,0]));for(const v of dead){let b=null,bu=-1e9;for(const x of alive){const u=A[v][x]+(ride[v]===x?4:0)+gauss(r)*noise*0.6;if(u>bu){bu=u;b=x}}tt[b]++}
      const out=[...alive].sort((a,b)=>tt[a]-tt[b]||(r()-.5))[0];
      alive=alive.filter(x=>x!==out);dead.push(out);outAt[out]=round;lastK=[];break;
    }
    const outs=[];
    for(const kn of K_){
      const el=alive.filter(x=>!K_.includes(x)&&x!==sh&&!outs.includes(x));if(!el.length)continue;
      const endgame=alive.length-outs.length<=4?2:1;
      const u=x=>{const sup=dead.length?dead.reduce((s,d)=>s+A[d][x],0)/dead.length:pop[x];return A[kn][x]+(by[x]===kn?0.8:0)-threat*endgame*sup+gauss(r)*noise*0.6};
      const tgt=[...el].map(x=>[u(x),x]).sort((a,b)=>a[0]-b[0])[0][1];
      outs.push(tgt);A[tgt][kn]-=G;for(const i of alive)if(i!==kn&&i!==tgt)A[i][kn]-=0.15*G*Math.max(0,A[i][tgt]);
    }
    for(const x of outs){alive=alive.filter(y=>y!==x);dead.push(x);outAt[x]=round;if(mc===null)mc=x}
    for(const x of outs){
      if(rides==='all'||(rides==='preflip'&&!flipped)){let b=null,bu=-1e9;for(const y of alive){const s=dead.length?dead.reduce((s,d)=>s+A[d][y],0)/dead.length:pop[y];const u=A[x][y]+0.8*s+gauss(r)*0.5;if(u>bu){bu=u;b=y}}ride[x]=b}
    }
    lastK=K_;
    if(!flipped&&dead.length>=flipAt)flipped=true;
  }
  const [a,b]=alive;let va=0,vb=0,lockA=0,lockB=0;
  const s=[gauss(r)*0.5*talk,gauss(r)*0.5*talk];
  let mcv=null;
  for(const d of dead){let v;if(ride[d]===a){v=a;lockA++}else if(ride[d]===b){v=b;lockB++}else{const ua=A[d][a]+R*held[a]+s[0]+gauss(r)*noise*0.6,ub=A[d][b]+R*held[b]+s[1]+gauss(r)*noise*0.6;v=ua>ub?a:b}
    if(v===a)va++;else vb++;if(d===mc)mcv=v}
  const tie=va===vb;const win=va>vb?a:vb>va?b:mcv;
  return {...st,rounds:round,win,finalists:[a,b],margin:Math.abs(va-vb),jury:dead.length,tie,held,shields,outAt,locked:lockA+lockB,decided:Math.max(lockA,lockB)>dead.length/2,riders:ride.filter((x)=>x===win).length,firstOutRound:Math.min(...outAt.filter(x=>x!==null)),pop};
}
export function many(o,n=4000,seed=1){
  const r=rng(seed);const R=[];for(let i=0;i<n;i++)R.push(game(o,r));return R}
export const pct=(R,f)=>100*R.filter(f).length/R.length;
export const avg=(R,f)=>R.reduce((s,x)=>s+f(x),0)/R.length;
