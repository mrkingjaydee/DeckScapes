// @ts-nocheck
const rawMotifs = [
[1,'Gentle central',280,80,'C240 35 223 61 180 61 C137 61 120 35 80 35',1],
[3,'Shallow rounded',290,70,'C253 35 234 51 180 51 C126 51 107 35 70 35',1],
[5,'Full rounded',280,80,'C236 35 242 73 200 79 C155 85 130 35 80 35',1.5],
[6,'Gentle double',291,65,'C267 35 254 61 228 61 C200 61 198 48 180 48 C162 48 151 65 127 65 C100 65 94 35 65 35',2],
[7,'Uneven double',290,60,'C264 35 257 52 236 52 C215 52 203 44 185 44 C165 44 157 79 126 79 C95 79 91 35 60 35',2],
[8,'Close rounded pair',275,70,'C245 35 243 70 215 70 C190 70 193 55 178 55 C163 55 159 76 130 76 C101 76 100 35 70 35',2],
[9,'Wide shallow drape',296,64,'C267 35 244 57 180 57 C116 57 93 35 64 35',1.5],
[10,'Wide deep drape',296,64,'C251 35 250 80 180 80 C110 80 109 35 64 35',1.5],
[11,'Sweeping wave',295,65,'C242 35 222 74 158 74 C112 74 108 35 65 35',1.5],
[12,'Long low wave',296,59,'C264 35 238 46 202 46 C157 46 146 60 111 60 C86 60 81 35 59 35',1.5],
[13,'Flowing double drape',296,58,'C263 35 257 70 218 70 C184 70 190 54 165 54 C140 54 131 65 104 65 C77 65 80 35 58 35',2.3],
[14,'Deep sweeping drape',295,58,'C260 35 265 52 237 65 C207 79 156 84 122 65 C102 54 91 35 58 35',1.5],
[15,'Left-weighted',245,53,'C192 35 165 72 117 72 C78 72 88 35 53 35',1.5],
[16,'Right-weighted',302,113,'C271 35 280 72 241 72 C193 72 166 35 113 35',1.5],
[17,'Offset deep',230,59,'C189 35 181 44 165 67 C151 88 121 90 107 70 C94 51 93 35 59 35',1.5],
[18,'Offset shallow',245,56,'C214 35 190 44 156 54 C110 68 91 35 56 35',1],
[19,'Heavy and light',294,57,'C265 35 258 56 233 56 C205 56 202 43 181 43 C153 43 156 84 120 84 C84 84 86 35 57 35',2.3],
[20,'Offset flowing pair',291,57,'C270 35 271 48 248 48 C224 48 213 41 195 41 C172 41 158 72 118 72 C91 72 86 35 57 35',2],
[21,'Single tapered',288,195,'C264 35 257 40 253 56 C250 68 249 83 245 83 C240 83 240 66 235 54 C229 39 218 35 195 35',1.2],
[22,'Uneven pair',270,82,'C249 35 239 39 233 51 C227 63 225 70 220 70 C215 70 212 61 207 51 C201 39 191 35 177 35 C163 35 152 41 146 57 C140 73 139 86 133 86 C127 86 126 71 121 56 C115 38 103 35 82 35',2.3],
[23,'Short gentle taper',255,151,'C229 35 221 41 216 51 C211 62 209 66 204 66 C199 66 195 57 191 49 C185 38 174 35 151 35',1],
[24,'Long slender taper',260,163,'C235 35 228 41 224 58 C220 75 221 95 215 95 C209 95 209 75 204 57 C199 39 188 35 163 35',1.2],
[25,'Wide soft taper',267,125,'C241 35 230 40 219 57 C210 72 205 84 196 84 C187 84 181 70 173 55 C163 38 151 35 125 35',1.2],
[26,'Asymmetric taper',254,138,'C232 35 225 43 219 57 C214 71 207 86 200 86 C192 86 197 71 189 55 C179 37 163 35 138 35',1.2],
[27,'Grouped triple',276,56,'C252 35 244 43 240 60 C237 74 237 85 232 85 C227 85 227 67 222 53 C216 36 195 35 178 35 C162 35 154 39 151 50 C148 60 148 66 144 66 C140 66 140 56 137 49 C132 36 124 37 118 51 C112 65 112 80 107 80 C102 80 101 64 96 51 C90 36 75 35 56 35',3],
[28,'Rounded and tapered',290,40,'C266 35 259 44 255 60 C252 71 251 84 246 84 C241 84 241 69 237 57 C231 39 218 35 199 35 C176 35 165 48 149 60 C130 74 107 75 88 61 C67 45 59 35 40 35',2.4],
[29,'Close tapered pair',268,121,'C244 35 235 42 230 57 C225 72 223 85 218 85 C213 85 212 68 207 55 C202 42 194 43 188 55 C182 67 182 74 177 74 C172 74 170 60 164 49 C157 37 145 35 121 35',2.3],
[30,'Rounded with short drip',289,59,'C268 35 260 41 255 53 C251 64 248 69 244 69 C239 69 237 59 232 49 C225 38 214 35 196 35 C169 35 158 75 125 75 C92 75 91 35 59 35',2.4],
[31,'Rounded with slender twins',295,58,'C277 35 270 42 267 58 C264 72 264 84 259 84 C254 84 254 66 250 53 C246 40 236 41 231 53 C226 65 226 73 221 73 C216 73 215 61 210 50 C204 37 193 35 178 35 C150 35 146 68 115 68 C84 68 86 35 58 35',3],
[32,'Rounded flowing into taper',294,60,'C262 35 255 65 226 65 C203 65 190 48 173 48 C153 48 148 57 144 71 C140 85 137 92 132 92 C126 92 126 74 119 58 C110 39 94 35 60 35',2.4]
];
// Preserve motif order for deterministic seeded layouts.
const order=[1,3,6,11,22,23,21,31,28,18];
const motifs=[...order.map(id=>rawMotifs.find(m=>m[0]===id)),...rawMotifs.filter(m=>!order.includes(m[0]))].map(([id,name,s,e,c,weight])=>({id,name,s,e,c,weight,segments:c.match(/C[^C]+/g).map(s=>s.slice(1).trim().split(/\s+/).map(Number))}));
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const random=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const fmt=v=>v.toFixed(5);
const gradient='<linearGradient id="snow" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="#ffffff"/><stop offset="40%" stop-color="#f7fbff"/><stop offset="75%" stop-color="#dceaf6"/><stop offset="100%" stop-color="#adc7de"/></linearGradient>';
function hangingPlan(n,format,library=motifs){
 const placed=[],budget=format==='portrait'?3.4:4.4,limit=format==='portrait'?3:4,target=1+Math.floor(random(n+73)*limit);let used=0;
 for(let k=0;k<40&&placed.length<target;k++){
  const q=n+k*83,idx=Math.floor(random(q+11)*library.length),m=library[idx];if(used+m.weight>budget)continue;
  const w=(m.weight>=2?118:m.weight>=1.5?105:m.s-m.e>150?74:48)+random(q+12)*(m.weight>=2?47:32);
  const l=58+random(q+13)*(239-w),r=l+w,gap=m.weight>=2?22:13;
  if(!placed.every(a=>r+Math.max(gap,a.gap)<=a.l||l>=a.r+Math.max(gap,a.gap)))continue;
  placed.push({m,l,r,gap,depth:.66+random(q+15)*.22,mirror:random(q+16)>.5,delay:.38+random(q+22)*.17});used+=m.weight;
 }return placed.sort((a,b)=>b.r-a.r);
}
function depositPlan(n){
 const roll=random(n+1),count=roll<.4?2:roll<.8?3:4,first=Math.floor(random(n+19)*count);
 const a=Array.from({length:count},(_,j)=>{const k=n+j*43;return {center:24+312*(j+.15+random(k+5)*.7)/count,type:Math.floor(random(k+6)*4),delay:j===first?0:.04+random(k+9)*.21}});
 return a.map((v,i)=>({...v,L:i===0?12:(a[i-1].center+v.center)/2-8,R:i===a.length-1?348:(a[i+1].center+v.center)/2+8}));
}
function plan(seed,format,reference=false){return {seed,format,deposits:depositPlan(seed),hangings:hangingPlan(seed,format,reference?motifs.slice(0,10):motifs)}}
function motifSegments(a){
 const m=a.m,sx=x=>a.l+(x-m.e)/(m.s-m.e)*(a.r-a.l),sy=y=>35+(y-35)*a.depth;
 if(!a.mirror)return m.segments.map(s=>s.map((v,k)=>k%2?sy(v):sx(v)));
 const points=m.segments.map((s,j)=>({start:j===0?[m.s,35]:m.segments[j-1].slice(4),s}));
 return points.reverse().map(q=>[q.s[2],q.s[3],q.s[0],q.s[1],...q.start].map((v,k)=>k%2?sy(v):a.l+a.r-sx(v)));
}
function maturePath(P){return 'M36 8 H324 C334 8 338 22 338 34 C338 48 331 50 321 46 C313 42.8 312 35 302 35'+P.hangings.map(a=>' H'+fmt(a.r)+motifSegments(a).map(s=>' C'+s.map(fmt).join(' ')).join('')).join('')+' H53 C43 35 38 48 29 48 C23 48 22 41 22 34 C22 22 26 8 36 8 Z'}
function activeDeposits(P,p){
 return P.deposits.map(a=>{const g=clamp((p-a.delay)/(1-a.delay));const opening=smooth(g/.045);const w=8*opening+([30,65,110,195][a.type]-8)*smooth((g-.045)/.955);const spread=smooth((p-.48)/.52);const l0=a.center-w/2,r0=a.center+w/2;return {...a,g,l:l0+(Math.min(l0,a.L)-l0)*spread,r:r0+(Math.max(r0,a.R)-r0)*spread,activation:smooth(g/.12)}}).filter(a=>a.g>0);
}
function coverageAt(A,x){let empty=1;for(const a of A){if(x<=a.l||x>=a.r)continue;const shoulder=Math.min(8,(a.r-a.l)*.24);const t=clamp(Math.min(x-a.l,a.r-x)/Math.max(.00001,shoulder));const cap=Math.sqrt(Math.max(0,1-(1-t)**2));empty*=1-cap*a.activation;}return 1-empty;}
// Exact cubic subdivision (de Casteljau), then continuous vertical deformation of the control net.
function split(s){const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];const [a,b,c,d]=s,ab=mid(a,b),bc=mid(b,c),cd=mid(c,d),abc=mid(ab,bc),bcd=mid(bc,cd),m=mid(abc,bcd);return [[a,ab,abc,m],[m,bcd,cd,d]]}
function subdivide(s,out){const xs=s.map(q=>q[0]),ys=s.map(q=>q[1]);if(Math.max(...xs)-Math.min(...xs)>1.5||Math.max(...ys)-Math.min(...ys)>5){for(const t of split(s))subdivide(t,out)}else out.push(s);}
function prepare(P){
 const pieces=[];let at=[36,8];
 const C=(values,tag)=>{const s=[at,values.slice(0,2),values.slice(2,4),values.slice(4,6)],sub=[];subdivide(s,sub);for(const q of sub)pieces.push({q,tag});at=s[3]};
 const H=(x,tag)=>{const [a,y]=at;C([a+(x-a)/3,y,a+2*(x-a)/3,y,x,y],tag)};
 H(324,'top');C([334,8,338,22,338,34],'cap');C([338,48,331,50,321,46],'cap');C([313,42.8,312,35,302,35],'cap');
 P.hangings.forEach((a,i)=>{H(a.r,'base');for(const s of motifSegments(a))C(s,i)});
 H(53,'base');C([43,35,38,48,29,48],'cap');C([23,48,22,41,22,34],'cap');C([22,22,26,8,36,8],'cap');return pieces;
}
// Contact times are derived once from the unchanged interior deposition plan.
// The endpoints expand monotonically; no separate corner spawn events.
const cornerContacts=new WeakMap();
function contactTimes(P){
 let result=cornerContacts.get(P);if(result)return result;
 const contact=(right)=>{const edge=right?336:24;let lo=0,hi=1;
  for(let i=0;i<24;i++){const mid=(lo+hi)/2;const reached=activeDeposits(P,mid).some(a=>right?a.r>=edge:a.l<=edge);if(reached)hi=mid;else lo=mid;}
  return hi;};
 result=[contact(false),contact(true)];cornerContacts.set(P,result);return result;
}
function cornerGrowth(P,p,right){
 const t=contactTimes(P)[right?1:0];
 const g=p===1?1:clamp((p-t)/Math.max(1e-8,1-t));
 return {extension:smooth(g),hang:smooth(g)};
}
// Wait for a continuous, fully covered attachment and a settled
// neighboring-deposit seam. Derive once per plan; no per-frame search.
const hangingStartCache=new WeakMap();
function hangingStarts(P){
 let cached=hangingStartCache.get(P);if(cached)return cached;
 cached=P.hangings.map(a=>{
  const center=(a.l+a.r)/2;
  let seam=0;
  for(let i=1;i<P.deposits.length-1;i++){
   const mid=j=>(P.deposits[j].center+P.deposits[j+1].center)/2;
   if(Math.abs(mid(i)-center)<Math.abs(mid(seam)-center))seam=i;
  }
  const ready=p=>{
   const A=activeDeposits(P,p);
   const core=d=>{const shoulder=Math.min(2,(d.r-d.l)*.12);return [d.l+shoulder,d.r-shoulder]};
   const left=A.find(d=>d.center===P.deposits[seam].center),right=A.find(d=>d.center===P.deposits[seam+1].center);
   if(!left||!right||left.activation<1||right.activation<1||core(left)[1]+1e-9<core(right)[0])return false;
   const intervals=A.filter(d=>d.activation===1).map(core).sort((x,y)=>x[0]-y[0]);
   let end=a.l;
   for(const [l,r] of intervals){if(r<end)continue;if(l>end+1e-9)return false;end=Math.max(end,r);if(end>=a.r-1e-9)return true;}
   return false;
  };
  let lo=0,hi=1;
  for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(ready(mid))hi=mid;else lo=mid;}
  return Math.max(a.delay,hi);
 });hangingStartCache.set(P,cached);return cached;
}
function render(P,p,fullness){
 p=clamp(p);if(p===0)return '';if(p===1&&fullness===undefined)return maturePath(P);
 const A=activeDeposits(P,p),height=.12+.88*smooth(p),thickness=2*smooth(p/.12)*(1-smooth((p-.42)/.48));
 const depths=P.hangings.map((a,i)=>{const start=hangingStarts(P)[i];return p===1?1:smooth((p-start)/Math.max(1e-8,1-start));});
 const leftCorner=cornerGrowth(P,p,false),rightCorner=cornerGrowth(P,p,true);
 const cachedCoverage=new Map();
 const cov=x=>{let v=cachedCoverage.get(x);if(v===undefined){
  v=coverageAt(A,x);
  if(p<1&&x<24)v=coverageAt(A,24);
  else if(p<1&&x>336)v=coverageAt(A,336);
  cachedCoverage.set(x,v)}return v;};
 const move=(q,tag)=>{const [x,y]=q,c=cov(x);let v;if(y<35)v=(y-35)*height*c;else if(typeof tag==='number')v=(y-35)*depths[tag]+thickness*c;else if(tag==='cap')v=(y-35)*height*c*(p===1?1:(x<180?leftCorner.hang:rightCorner.hang))+thickness*c*smooth((y-33)/3);else v=thickness*c;const Y=35+v;const X=x<24?24+(x-24)*leftCorner.extension:x>336?336+(x-336)*rightCorner.extension:x;if(fullness===undefined||Y>=35)return [X,Y];const f=clamp(fullness);return [X+(180-X)*(4/144)*(1-f)*smooth((35-Y)/27),35+v*(1+f*3/27)]};
 const pieces=P.pieces||(P.pieces=prepare(P));const precision=p===1?fmt:v=>v.toFixed(2);let d='M'+move(pieces[0].q[0],pieces[0].tag).map(precision).join(' ');
 for(const {q,tag} of pieces)d+=' C'+q.slice(1).flatMap(v=>move(v,tag)).map(precision).join(' ');
 return d+' Z';
}
// Scale uniformly with artwork width.
function mapping(width){return {scale:width/312,translateX:-24,translateY:-35};}
const SnowbankRenderer={motifs,plan,render,maturePath,activeDeposits,coverageAt,mapping,gradient};
export { SnowbankRenderer };
