// minutes per game: today's rulebook table vs my proposal on phones
const old={2:[6,15],3:[4,40],4:[6,60],5:[3,30],6:[4,40],7:[5,50],8:[6,60],9:[7,70],10:[8,80],11:[6,60],12:[7,70],13:[8,80],14:[8,80],15:[9,90],16:[10,100],17:[11,115],18:[11,115],19:[12,125],20:[13,135]};
const K=L=>Math.max(1,Math.ceil(L/7));
export function plan(N){
  const two=N<=4;let L=two?2*N:N,H=L;let r=0,sec=0,pre=0;const flip=Math.floor(H/2);let dead=0,first=null;
  const rows=[];
  while(L>2){r++;const k=Math.min(K(L),L-2);
    const talkers=two?N:L;
    const pick=(dead<flip)?20:0, vote=35, reveal=20, suck=Math.min(180,Math.max(90,30*talkers)), cut=k*(12+20+8), beat=15;
    sec+=pick+vote+reveal+suck+cut+beat;L-=k;const was=dead;dead+=k;if(first===null&&!two)first=sec;if(two&&L===3&&r>1){}
    if(was<flip&&dead>=flip){pre=r;sec+=45+Math.min(150,6*H)}
    rows.push(k)}
  const jurors=two?Math.max(1,N-2):N-2;sec+=2*45+Math.min(240,30*jurors)+25+Math.min(75,20+6*jurors)+30;
  return {N,H,rounds:r,pre:pre,post:r-pre,cuts:rows.join('+'),min:sec/60*1.15,first:first?first/60*1.15:null,jurors}
}
if(process.argv[1].endsWith('time.mjs')){console.log('N | today rounds/min | proposal: numbers, rounds pre+post, cuts per round, min | first out at min → waits min');
for(let N=3;N<=20;N++){const p=plan(N);console.log(N,'|',old[N].join(' / '),'|',p.H,p.rounds,`${p.pre}+${p.post}`,p.cuts,Math.round(p.min),'|',p.first?Math.round(p.first)+' → '+Math.round(p.min-p.first):'')}}
