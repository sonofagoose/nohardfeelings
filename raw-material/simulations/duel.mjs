import {rng} from './sim.mjs';
const sh=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// strategy: opts per player {sac:cut own first if you are the first hand / first chance}
function play(sa,sb,r){
  const d=sh([1,2,3,4,5,6,7,8],r);const back={0:new Set(d.slice(0,3)),1:new Set(d.slice(3,6))};
  const own=n=>back[0].has(n)?0:back[1].has(n)?1:-1;const S=[sa,sb];
  let alive=[1,2,3,4,5,6,7,8],cut=[],lastK=null;const hand=[0,1,1,0,0,1];const sus=[{},{}];// suspicion that n is opponent's
  for(let rd=0;rd<6;rd++){const h=hand[rd],o=1-h;let prot=[];
    const val=(p,n)=>(back[p].has(n)?-10:0)+(sus[p][n]||0)+r()*0.5; // higher: cut
    if(rd<4){ // hand names three, wants them to be ones it does NOT want to cut: own + random
      const names=sh(alive,r).sort((a,b)=>val(h,a)-val(h,b)).slice(0,3);
      // other protects two of the three; Knife not on last knife
      const pr=[...names].sort((a,b)=>(back[o].has(b)?1:0)-(back[o].has(a)?1:0)||r()-.5);let kn=pr.find(n=>n!==lastK)??pr[0];const shd=pr.find(n=>n!==kn);prot=[kn,shd];lastK=kn;
      // protecting is a tell
      sus[h][kn]=(sus[h][kn]||0)+.4;sus[h][shd]=(sus[h][shd]||0)+.2;for(const n of names)sus[o][n]=(sus[o][n]||0)+.3;
    }else{const c=alive.filter(n=>n!==lastK).sort((a,b)=>(back[o].has(b)?1:0)-(back[o].has(a)?1:0)||r()-.5);prot=[c[0]];lastK=c[0]}
    let el=alive.filter(n=>!prot.includes(n));let t;
    const first=!cut.some(n=>own(n)>=0); // no backed number known cut... player only knows own
    const iLost=cut.some(n=>back[h].has(n));
    if(S[h].sac&&!iLost&&rd<=S[h].sacUntil&&el.some(n=>back[h].has(n)))t=el.find(n=>back[h].has(n));
    else t=el.sort((a,b)=>val(h,b)-val(h,a))[0];
    alive=alive.filter(n=>n!==t);cut.push(t);
  }
  const [x,y]=alive.map(own);let win,contested=false;
  if(x===y&&x>=0)win=x;else if((x===-1)!==(y===-1))win=x===-1?y:x;else{contested=true;win=own(cut.find(n=>own(n)>=0))}
  return {win,contested,firstBacked:own(cut.find(n=>own(n)>=0))};
}
const T=(n,a,b)=>{const r=rng(3);let w=0,c=0,f=0,k=20000;for(let i=0;i<k;i++){const g=play(a,b,r);w+=g.win===0;c+=g.contested;f+=g.contested&&g.win===g.firstBacked}console.log(n,'| A wins',(100*w/k).toFixed(1)+'%','| contested ending',(100*c/k).toFixed(0)+'%')};
const H={},Z={sac:true,sacUntil:0},Z2={sac:true,sacUntil:1};
T('both protect their own',H,H);T('A throws away one of their own first',Z,H);T('B does it in round 2',H,Z2);T('both',Z,Z2);
