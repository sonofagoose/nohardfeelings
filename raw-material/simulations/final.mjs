// structure check of the final phones-only rules: does any count get stuck, how many rounds, ties, how much each person does
const R=n=>Math.floor(Math.random()*n),pick=a=>a[R(a.length)],sh=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function game(P){
 const dbl=P<=4;let seats=[];for(let p=0;p<P;p++)for(let k=0;k<(dbl?2:1);k++)seats.push({p,id:seats.length,held:0,up:0});
 const N=seats.length,flipAt=Math.floor(N/2);let inn=[...seats],dead=[],last=[],flip=false,r=0,ties=0,pre=0,votes=Array(P).fill(0),safeN=0,firstOut=0,rides={};
 const gone=p=>!inn.some(s=>s.p===p);
 while(inn.length>2){r++;if(r>60)throw Error("stuck "+P);
  if(dbl&&inn.length===3){const c=inn.map(s=>s.p),d=c.find(p=>c.filter(x=>x===p).length===2);if(d!=null){const s=inn.find(s=>s.p===d);inn=inn.filter(x=>x!==s);dead.push(s);break}}
  const K=Math.ceil(inn.length/7),k=Math.min(K,inn.length-2);
  let can=inn.filter(s=>!last.includes(s));const want=flip?99:k+2;let up=sh(can).slice(0,want);if(up.length<k+1)up=[...up,...sh(inn.filter(s=>!up.includes(s)))].slice(0,Math.min(k+1,inn.length));
  if(up.length<=k-0&&up.length<1)throw Error("no names "+P);
  up.forEach(s=>s.up++);
  const vs=(flip?dead:inn);const t=new Map(up.map(s=>[s,0]));for(const v of vs){const o=up.filter(s=>s!==v);if(o.length){const c=pick(o);t.set(c,t.get(c)+1)}votes[v.p]++}
  const so=sh(up).sort((a,b)=>t.get(b)-t.get(a));const kn=so.slice(0,k);const tie=so[k]&&t.get(so[k-1])===t.get(so[k]);if(tie)ties++;kn.forEach(s=>s.held++);
  let safe=null;if(inn.length>3&&!tie&&so[k]&&t.get(so[k])>0&&!(so[k+1]&&t.get(so[k+1])===t.get(so[k])))safe=so[k];if(safe)safeN++;
  const cut=[];for(const h of kn){if(cut.includes(h))continue;const c=inn.filter(s=>s!==h&&s!==safe&&!kn.includes(s)&&!cut.includes(s)&&!(dbl&&s.p===h.p));if(!c.length){const c2=inn.filter(s=>s!==h&&!cut.includes(s)&&!kn.includes(s));if(!c2.length)throw Error("nobody to cut "+P+" "+inn.length);cut.push(pick(c2))}else cut.push(pick(c))}
  inn=inn.filter(s=>!cut.includes(s));dead.push(...cut);last=kn;if(!firstOut)firstOut=r;if(!flip){pre=r;if(dead.length>=flipAt)flip=true}
 }
 const two=inn[0].p===inn[1].p;const jury=new Set(dead.map(s=>s.p).filter(p=>!inn.some(s=>s.p===p)));
 return{r,pre,ties,safeN,two,jury:jury.size,held:Math.max(...seats.map(s=>s.held)),never:seats.filter(s=>!s.held).length/N,upNever:seats.filter(s=>!s.up).length/N}}
console.log("n rounds(pre+post) ties% safe% jury neverHeld% neverUp% bothSame%");
for(let P=3;P<=20;P++){const G=6000;let a={r:0,pre:0,ties:0,safeN:0,two:0,jury:0,never:0,upNever:0};let mn=99,mx=0;for(let i=0;i<G;i++){const g=game(P);for(const k in a)a[k]+=+g[k];mn=Math.min(mn,g.r);mx=Math.max(mx,g.r)}
 console.log(P,(a.r/G).toFixed(1),`${mn}-${mx}`,`(${(a.pre/G).toFixed(1)}+${((a.r-a.pre)/G).toFixed(1)})`,(100*a.ties/a.r).toFixed(0),(100*a.safeN/a.r).toFixed(0),(a.jury/G).toFixed(1),(100*a.never/G).toFixed(0),(100*a.upNever/G).toFixed(0),(100*a.two/G).toFixed(0))}
