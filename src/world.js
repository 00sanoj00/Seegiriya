// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// World data: terrain, the rock, the summit, gardens and water. x = east, y = metres above 200 m a.s.l., z = south.
import {NEAR,FAR,CAP,PHOTO,POLYS,CAPP} from './data.js';
export {CAPP};

// ---------- noise ----------
const P=new Uint8Array(512);{let s=1337;const r=()=>(s=(s*16807)%2147483647)/2147483647;const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]];}for(let i=0;i<512;i++)P[i]=a[i&255];}
const gr=(h,x,y,z)=>{h&=15;const u=h<8?x:y,v=h<4?y:h===12||h===14?x:z;return((h&1)?-u:u)+((h&2)?-v:v);};
const fd=t=>t*t*t*(t*(t*6-15)+10),lp=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const u=fd(x),v=fd(y),w=fd(z);const xi=X&255,yi=Y&255,zi=Z&255;
 const A=P[xi]+yi,AA=P[A]+zi,AB=P[A+1]+zi,B=P[xi+1]+yi,BA=P[B]+zi,BB=P[B+1]+zi;
 return lp(lp(lp(gr(P[AA],x,y,z),gr(P[BA],x-1,y,z),u),lp(gr(P[AB],x,y-1,z),gr(P[BB],x-1,y-1,z),u),v),lp(lp(gr(P[AA+1],x,y,z-1),gr(P[BA+1],x-1,y,z-1),u),lp(gr(P[AB+1],x,y-1,z-1),gr(P[BB+1],x-1,y-1,z-1),u),v),w);}
export function fbm(x,y,z,o){let a=.5,s=0;for(let i=0;i<o;i++){s+=a*noise(x,y,z);x=x*2.03+17.1;y=y*2.03+3.7;z=z*2.03+9.2;a*=.5;}return s;}
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

async function inflate(b64){const b=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}
async function dem(b64,N,q){const r=await inflate(b64),o=new Float32Array(N*N),M=N*N;for(let j=0;j<N;j++){let a=0;for(let i=0;i<N;i++){const k=j*N+i;let v=r[k]|(r[M+k]<<8);if(v&0x8000)v-=65536;a+=v;o[k]=a/q;}}return o;}

// ---------- constants shared with the shaders ----------
export const HF={W:1152,H:1152,x0:-770,z0:-468};
export const NR={N:321,half:3200},FR={N:451,half:27000};
export const RC={x:-5,z:44};
export const RT={W:1024,H:256,y0:0,y1:170};
export const CP={W:456,H:671,x0:-68.9,n0:73.1,s:.166};

// Sigiriya garden axis: from the west gate to the boulder garden
const AX=[.9905,-.1375],BX=[.1375,.9905],O=[-672,64];
export const g2w=(u,v)=>[O[0]+AX[0]*u+BX[0]*v,O[1]+AX[1]*u+BX[1]*v];          // -> [E,N]
export const w2g=(e,n)=>{const a=e-O[0],b=n-O[1];return[a*AX[0]+b*AX[1],a*BX[0]+b*BX[1]];};

// ---------- polygons (E,N) ----------
const cropW=(a)=>a.map(([x,y])=>[.166*x-68.9,73.1-.166*y]);
const RIM=cropW([[235,78],[300,88],[365,100],[425,130],[480,185],[560,240],[600,290],[660,310],[700,400],[708,560],[705,700],[690,800],[640,900],[600,1000],[540,1060],[500,1150],[470,1240],[400,1285],[300,1285],[215,1240],[165,1180],[135,1080],[125,1000],[120,900],[125,800],[135,650],[130,500],[140,400],[150,260],[190,180],[215,110]]);
const SIL=cropW([[235,70],[330,86],[430,108],[505,150],[580,210],[645,270],[705,320],[716,450],[714,650],[702,800],[662,920],[592,1030],[532,1130],[482,1235],[400,1290],[290,1292],[200,1255],[140,1170],[110,1050],[80,900],[62,700],[60,480],[75,380],[105,330],[120,270],[150,210],[175,130],[205,85]]);
function polar(poly){const N=720,o=new Float32Array(N);for(let i=0;i<N;i++){const a=(i+.5)/N*2*Math.PI,dx=Math.sin(a),dn=Math.cos(a);let best=30;for(let k=0;k<poly.length;k++){const[x1,y1]=poly[k],[x2,y2]=poly[(k+1)%poly.length];const px=x1-RC.x,py=y1+RC.z,ex=x2-x1,ey=y2-y1;const D=dx*ey-dn*ex;if(Math.abs(D)<1e-9)continue;const t=(px*ey-py*ex)/D,s=(px*dn-py*dx)/D;if(t>0&&s>=0&&s<=1)best=Math.max(best,t);}o[i]=best;}
 const s=new Float32Array(N);for(let i=0;i<N;i++){let q=0,w=0;for(let k=-7;k<=7;k++){const g=Math.exp(-k*k/18);q+=o[(i+k+N)%N]*g;w+=g;}s[i]=q/w;}return s;}
const samp1=(A,a)=>{const N=A.length;let f=(a/(2*Math.PI)%1+1)%1*N-.5;const i=Math.floor(f);f-=i;return A[(i+N)%N]*(1-f)+A[(i+1)%N]*f;};

// Radial offsets from the silhouette, by compass direction (N, NE, E, SE, S, SW, W, NW), read from the photographs
const LV=[20,45,65,85.4,86.6,96,106,118,130,142,150,160];
const PR=[[22,18,12,5,4,2,-1,-5,-1,1,1,0],[26,22,15,8,7,4,0,-5,0,0,-1,-2],[32,27,18,9,8,5,1,-2,1,1,0,0],[28,22,14,7,6,3,0,-2,1,1,0,0],[24,17,10,4,3,1,-2,-3,1,1,0,-1],[26,18,9,1,-4,-6,-6,-3,1,0,-1,-2],[24,16,7,-4,-10,-11,-10,-5,0,0,-1,-2],[22,14,6,-1,-6,-8,-7,-4,1,1,0,-1]];
const BASE=[101,82,48,44,54,57,64,86];
const cyc=(A,a)=>{let f=(a/(2*Math.PI)%1+1)%1*8;const i=Math.floor(f);f-=i;const p=A[(i+7)%8],q=A[i%8],r=A[(i+1)%8],s=A[(i+2)%8];return q+.5*f*(r-p+f*(2*p-5*q+4*r-s+f*(3*(q-r)+s-p)));};
function prof(a,y){let k=0;while(k<LV.length-2&&y>LV[k+1])k++;const t=fd(clamp((y-LV[k])/(LV[k+1]-LV[k]),0,1));let col0=[],col1=[];for(let d=0;d<8;d++){col0.push(PR[d][k]);col1.push(PR[d][k+1]);}return lp(cyc(col0,a),cyc(col1,a),t);}

export const TERRACE=[[-8,57],[-6,96],[8,102],[36,104],[47,94],[47,58]];
// metres outside the edge of the lion terrace (negative on it)
export const terD=(e,n)=>{let m=1e9,k=false;const p=TERRACE;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[j],[c,d]=p[i],x=c-a,y=d-b,t=clamp(((e-a)*x+(n-b)*y)/(x*x+y*y),0,1);m=Math.min(m,Math.hypot(e-a-x*t,n-b-y*t));if((b>n)!==(d>n)&&e<(a-c)*(n-d)/(b-d)+c)k=!k;}return k?-m:m;};
// the ground round it: a retaining wall, a rough shoulder with what is left of a second wall, then the wooded slope of the hill
export const terWall=(e,n)=>3.5+2.3*noise(e/15,4.4,n/15)+.8*noise(e/5,1.2,n/5);
export const terStep=(e,n)=>[8.2+4.2*noise(e/15,9.1,n/15),sstep(-.10,.16,noise(e/20,2.3,n/20))*2.7];
const terSlope=(e,n,D)=>{if(D<=.3)return 103;const w=terWall(e,n);if(D<1.5)return 103-w*(D-.3)/1.2;const[b,s]=terStep(e,n),q=D-1.5;return 103-w-(.50+.22*noise(e/23,6,n/23))*q-.012*q*q-s*sstep(b,b+1.2,D)+sstep(0,3,q)*(2.6*noise(e/8.5,3,n/8.5)+.9*noise(e/3.1,8,n/3.1));};
export const PATHS={
 main:[[-775,78],[-672,64],[-498,40],[-325,17],[-211,0],[-194,-6],[-166,-24],[-143,-39],[-126,-49],[-101,-59],[-80,-68],[-67,-72]],
 boulder:[[-126,-49],[-118,-62],[-116.5,-80],[-116,-110],[-124,-119],[-155,-126],[-175,-126],[-225,-100],[-251,-91],[-271,-96],[-280,-109],[-287,-152],[-292,-200],[-280,-300],[-268,-380],[-262,-470]],
 cobra:[[-225,-100],[-222,-76],[-236,-49],[-226,-18],[-222,0]],
 aligala:[[23.8,101.4],[26.4,115],[30,125],[60,140],[110,110],[150,60],[165,10],[160,-60],[130,-140],[60,-210],[-40,-250],[-150,-230],[-225,-200],[-287,-152]],
 tank:[[62,-212],[74,-246],[83,-288],[86,-322],[80,-350],[78,-372]],
 north:[[23.8,101.4],[26.4,115],[10,150],[-30,240],[-60,372],[-60,466]]};
export const POOLS=[]; // {p:[[E,N]..], y, name, wall}
export const BOULDERS=[[-256,78,12,17,13,.5],[-204,-30,8,13,10,.2],[-191,-36,8,7,7,1],[-146,-37,11,7,9,.3],[-156,-7,8,6,7,0],[-192,-81,15,11,12,.6],[-165,-97,9,11,10,.4],[-136,-85,7,5,6,1.2],[-178,-66,6,5,6,.2],[-359,90,9,11,4,.3],[-348,82,8,6,3,.8],[-118,-20,6,7,6,.7],[-107,26,7,5,5,.1],[-98,-118,9,8,8,.9],[120,120,10,8,7,.4],[150,64,9,7,6,.8],[95,-10+90,6,6,5,1],[-60,190,9,7,6,.2],[-20,-255,12,9,8,.5],[60,-235,10,12,7,.9],[-448,152,17,14,9,.3],[-464,-68,17,15,10,.7]];

// no boulder may stand on a path
for(const b of BOULDERS)for(let it=0;it<6;it++){let bd=1e9,bx=0,bn=0;for(const k in PATHS){const p=PATHS[k];for(let i=0;i<p.length-1;i++){const dx=p[i+1][0]-p[i][0],dn=p[i+1][1]-p[i][1],t=clamp(((b[0]-p[i][0])*dx+(b[1]-p[i][1])*dn)/(dx*dx+dn*dn),0,1),e=p[i][0]+dx*t,n=p[i][1]+dn*t,d=Math.hypot(b[0]-e,b[1]-n);if(d<bd){bd=d;bx=e;bn=n;}}}const r=Math.max(b[2],b[3])*1.16+2.1;if(bd>=r)break;const k=(r-bd)*1.02/(bd||1);b[0]+=(b[0]-bx)*k||r;b[1]+=(b[1]-bn)*k;}
// earth banks that carry the paths across the moats  [points, width, height]
const BANKS=[[[[-712,69],[-655,62]],8.5,1.1],[[[-269,-372],[-261.5,-474]],6.5,2.6],[[[-60,362],[-60,412]],6,5]];

export async function buildWorld(report){
 const W={};
 const dn=await dem(NEAR,NR.N,8),df=await dem(FAR,FR.N,4);W.demNear=dn;W.demFar=df;
 const cubic=(A,N,half,x,z)=>{let u=(x+half)/(2*half)*(N-1),v=(z+half)/(2*half)*(N-1);u=clamp(u,1,N-3.001);v=clamp(v,1,N-3.001);const i=Math.floor(u),j=Math.floor(v);u-=i;v-=j;const c=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));const r=[];for(let k=-1;k<3;k++){const o=(j+k)*N+i;r.push(c(A[o-1],A[o],A[o+1],A[o+2],u));}return c(r[0],r[1],r[2],r[3],v);};
 // The flat summits of SRTM include the forest canopy; take a little off
 const demAt=(x,z)=>{const m=Math.max(Math.abs(x),Math.abs(z)),t=sstep(2500,3050,m);let h=0;if(t<1)h+=(1-t)*(cubic(dn,NR.N,NR.half,x,z)-3.5);if(t>0)h+=t*(cubic(df,FR.N,FR.half,x,z)-3.5);return h;};
 W.demAt=demAt;
 const S=polar(SIL),T=polar(RIM);W.sil=a=>samp1(S,a);W.rimR=a=>samp1(T,a);
 const ang=(x,z)=>Math.atan2(x-RC.x,-(z-RC.z));W.ang=ang;
 const rockD=(x,z)=>Math.hypot(x-RC.x,z-RC.z)-samp1(S,ang(x,z));W.rockD=rockD;

 // summit
 const cq=await inflate(CAP),cap=new Float32Array(CP.W*CP.H);for(let j=0;j<CP.H;j++){let a=0;for(let i=0;i<CP.W;i++){a=(a+cq[j*CP.W+i])&255;cap[j*CP.W+i]=140+a/10;}}{const t=new Float32Array(25);for(let it=0;it<3;it++){const c=cap.slice();for(let j=2;j<CP.H-2;j++)for(let i=2;i<CP.W-2;i++){let n=0;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)t[n++]=c[(j+b)*CP.W+i+a];t.sort();cap[j*CP.W+i]=t[12];}}
  for(let it=0;it<5;it++){const c=cap.slice();for(let j=1;j<CP.H-1;j++)for(let i=1;i<CP.W-1;i++){const k=j*CP.W+i,v=c[k];let q=v*2,w=2;for(const o of[-1,1,-CP.W,CP.W]){const g=Math.max(0,1-Math.abs(c[k+o]-v)/.34);q+=c[k+o]*g;w+=g;}cap[k]=q/w;}}}W.cap=cap;
 const capAt=(x,z)=>{let u=(x-CP.x0)/CP.s/911*CP.W-.5,v=(CP.n0+z)/CP.s/1342*CP.H-.5;u=clamp(u,0,CP.W-1.01);v=clamp(v,0,CP.H-1.01);const i=u|0,j=v|0;u-=i;v-=j;const k=j*CP.W+i;return lp(lp(cap[k],cap[k+1],u),lp(cap[k+CP.W],cap[k+CP.W+1],u),v);};W.capAt=capAt;
 const RM=new Float32Array(360);{const raw=[];for(let i=0;i<360;i++){const a=(i+.5)/360*2*Math.PI,r=samp1(T,a)-4;raw.push(capAt(RC.x+Math.sin(a)*r,RC.z-Math.cos(a)*r));}for(let i=0;i<360;i++){let q=0,w=0;for(let k=-9;k<=9;k++){const g=Math.exp(-k*k/30);q+=raw[(i+k+360)%360]*g;w+=g;}RM[i]=q/w-.6;}}
 W.rimY=a=>samp1(RM,a);
 await report(.1,'ගල හදනවා');

 // rock radius table (with the relief) used by the mesh, the ray tracer and placement
 const LG=[[0,127],[45,124],[100,122],[130,121],[150,112],[170,105],[190,112],[216,122],[240,116],[300,114],[335,118],[360,127]],ledge=a=>{const d=a*180/Math.PI;let i=0;while(i<LG.length-2&&d>LG[i+1][0])i++;return lp(LG[i][1],LG[i+1][1],fd(clamp((d-LG[i][0])/(LG[i+1][0]-LG[i][0]),0,1)))+2.2*noise(d/9,3.3,1.7);};W.ledge=ledge;
 const RP=new Float32Array(RT.W*RT.H);const wDir=(a)=>{let d=Math.abs(((a*180/Math.PI-282)%360+540)%360-180);return 1-sstep(50,72,d);};
 for(let i=0;i<RT.W;i++){const a=(i+.5)/RT.W*2*Math.PI,s=samp1(S,a),sx=Math.sin(a),cz=-Math.cos(a),ld=wDir(a),dgr=a*180/Math.PI;
  for(let j=0;j<RT.H;j++){const y=RT.y0+(j+.5)/RT.H*(RT.y1-RT.y0);let r=s+prof(a,y);const px=sx*r,pz=cz*r;
   const calm=1-.8*ld*(1-sstep(3,9,Math.abs(y-88)));
   const wv=y+7*fbm(px/46,y/60,pz/46,2)+.10*px,sw=wv/21,fr=sw-Math.floor(sw),id=Math.floor(sw);
   const sheet=(Math.pow(fr,3)*1.7-.42)*(.12+1.1*Math.max(0,noise(px/34+id*7.3,id*3.1,pz/34)*2.1));
   // the long overhang that runs right round the rock, with a hollow below it
   const q=y-ledge(a),lg=lp(-2.3*Math.exp(Math.min(q,0)/6.5),1.3*Math.exp(-Math.max(q,0)/17),sstep(-1.7,1.5,q))*lp(1,.55,ld)*(.65+.7*Math.abs(noise(px/13,5,pz/13))+.35*noise(px/4.1,2,pz/4.1));
   let d=fbm(px/40,y/38,pz/40,3)*7.4+sheet*1.05+fbm(px/11,y/17,pz/11,2)*1.5+lg;
   const rn=noise(px/3.4,y/46,pz/3.4);d+=(Math.abs(rn)*.9-.2)*sstep(86,120,y);
   const ck=Math.abs(noise(px/17+4,y/11+2*noise(px/9,y/9,pz/9),pz/17));d-=.5*(1-sstep(0,.05,ck))*sstep(.05,.3,noise(px/50+9,y/40,pz/50));
   d+=noise(px/2.1,y/1.7,pz/2.1)*.13;
   // the pocket in the cliff that shelters the paintings
   const pk=sstep(222,229,dgr)*(1-sstep(248,252,dgr)),pw=pk*(1-sstep(5.5,9,Math.abs(y-103.4)));
   RP[j*RT.W+i]=r+d*calm*(1-pw*.93)-pk*3.1*sstep(100.2,101.5,y)*(1-sstep(105.2,109.5,y));}}
 const rp=(a,y)=>{let u=(a/(2*Math.PI)%1+1)%1*RT.W-.5,v=clamp((y-RT.y0)/(RT.y1-RT.y0)*RT.H-.5,0,RT.H-1.01);const i=Math.floor(u),j=v|0;u-=i;v-=j;const i0=(i+RT.W)%RT.W,i1=(i+1)%RT.W;return lp(lp(RP[j*RT.W+i0],RP[j*RT.W+i1],u),lp(RP[(j+1)*RT.W+i0],RP[(j+1)*RT.W+i1],u),v);};
 const DOME=13;
 const rockR=(a,y)=>{const ry=W.rimY(a),tr=samp1(T,a);if(y>=ry)return tr;const s=clamp((y-(ry-DOME))/DOME,0,1),m=1-Math.sqrt(1-s*s);return rp(a,y)*(1-m)+tr*m;};W.rockR=rockR;W.DOME=DOME;
 const RX=new Float32Array(RT.W*RT.H);for(let i=0;i<RT.W;i++){const a=(i+.5)/RT.W*2*Math.PI;for(let j=0;j<RT.H;j++)RX[j*RT.W+i]=rockR(a,RT.y0+(j+.5)/RT.H*(RT.y1-RT.y0));}W.rockTex=RX;
 await report(.25,'භූමිය සහ උයන් හදනවා');

 W.capY=(x,z)=>{const a=ang(x,z),r=Math.hypot(x-RC.x,z-RC.z),R=samp1(T,a);return r>=R?W.rimY(a):lp(W.rimY(a),capAt(x,z),sstep(0,3.2,R-r));};
 W.capTex=new Float32Array(CP.W*CP.H);for(let j=0;j<CP.H;j++)for(let i=0;i<CP.W;i++)W.capTex[j*CP.W+i]=W.capY(CP.x0+(i+.5)/CP.W*911*CP.s,(j+.5)/CP.H*1342*CP.s-CP.n0);
 // ---------- masks ----------
 const cv=(fn,blur=0)=>{const c=document.createElement('canvas');c.width=HF.W;c.height=HF.H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,HF.W,HF.H);g.setTransform(1,0,0,-1,-HF.x0,-HF.z0);g.fillStyle='#fff';g.strokeStyle='#fff';g.lineJoin='round';g.lineCap='round';fn(g);const d=g.getImageData(0,0,HF.W,HF.H).data;let o=new Float32Array(HF.W*HF.H);for(let i=0;i<o.length;i++)o[i]=d[i*4]/255;// only the painted part is blurred, row by row in place; everything else is zero anyway
  let x0=1e9,x1=-1,y0=1e9,y1=-1;const A=HF.W,B=HF.H;for(let y=0;y<B;y++)for(let x=0,k=y*A;x<A;x++)if(o[k+x]>0){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;y1=y;}
  if(blur&&x1>=0){x0=Math.max(0,x0-blur);x1=Math.min(A-1,x1+blur);y0=Math.max(0,y0-blur);y1=Math.min(B-1,y1+blur);const t=new Float32Array(A*B);for(let b=0;b<blur;b++){for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const k=j*A+i;t[k]=(o[k]*2+o[i?k-1:k]+o[i<A-1?k+1:k])*.25;}for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const k=j*A+i;o[k]=(t[k]*2+t[j?k-A:k]+t[j<B-1?k+A:k])*.25;}}}return o;};
 const box=(a)=>{const w=HF.W,h=HF.H,o=new Float32Array(a.length),q=new Float32Array(a.length);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;o[k]=(a[k]*2+a[i?k-1:k]+a[i<w-1?k+1:k])*.25;}for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;q[k]=(o[k]*2+o[j?k-w:k]+o[j<h-1?k+w:k])*.25;}return q;};
 const poly=(g,p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill();};
 const line=(g,p,w)=>{g.lineWidth=w;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.stroke();};
 const gp=(u0,v0,u1,v1)=>[g2w(u0,v0),g2w(u1,v0),g2w(u1,v1),g2w(u0,v1)];
 W.gp=gp;
 // garden terrace levels along the axis
 const gl=u=>{const L=[[-60,1.2],[40,1.6],[170,2.2],[176,3.4],[286,3.9],[291,5.6],[345,6],[350,7.6],[402,8.2],[408,9.6],[455,10.6],[475,14]];if(u<=L[0][0])return L[0][1];for(let i=0;i<L.length-1;i++)if(u<L[i+1][0])return lp(L[i][1],L[i+1][1],(u-L[i][0])/(L[i+1][0]-L[i][0]));return 14;};W.gl=gl;
 // ponds
 const add=(p,y,name,o={})=>POOLS.push({p,y,name,...o});
 for(const[u0,u1]of[[52,96],[118,166]])for(const s of[1,-1]){const a=s*11,b=s*50;add([g2w(u0,a),g2w(u1-14,a),g2w(u1-14,a+s*9),g2w(u1,a+s*9),g2w(u1,b-s*7),g2w(u1-7,b-s*7),g2w(u1-7,b),g2w(u0+7,b),g2w(u0+7,b-s*7),g2w(u0,b-s*7)],.7,'water',{wall:1});}
 for(const s of[1,-1]){add(gp(184,s*6.5,204,s*11),2.5,'basin',{wall:1});add(gp(230,s*9,242,s*12.5),2.9,'basin',{wall:1});}
 add([g2w(357,-20),g2w(361,-20),g2w(361,-38),g2w(386,-38),g2w(386,-42),g2w(357,-42)],6.2,'basin',{wall:1});
 add([[-292,73],[-290,60],[-280,52],[-267,54],[-259,64],[-259,78],[-272,86],[-285,83]],8,'octagon',{wall:1,green:1});
 const ring=(cx,cy,r)=>[...Array(28).keys()].map(i=>{const a=i/28*2*Math.PI,k=r*(1+.07*Math.sin(3*a+cx));return[cx+Math.cos(a)*k,cy+Math.sin(a)*k*.9];});
 add(ring(-448,152,36),1.3,'moat',{green:1});add(ring(-464,-68,36),1.3,'moat',{green:1});
 const MO=[[-755,-338],[-639,481],[-149,411],[-152,394],[-620,460],[-730,-320],[-685,-327],[-688,-348]];add(MO,-.3,'moat',{green:1});
 add([[-534,-352],[-424,-366],[-428,-383],[-463,-385],[-546,-371]],.4,'moat',{green:1});add([[-130,-314],[-111,-323],[-133,-437],[-262,-418],[-395,-403],[-395,-384],[-243,-392],[-157,-417]],1.2,'moat',{green:1});add([[-109,400],[-108,380],[-48,372],[7,364],[25,357],[30,362],[15,375]],4,'moat',{green:1});
 const TANK=[[-62,-398],[-25,-370],[18,-362],[62,-382],[112,-398],[165,-420],[212,-455],[232,-502],[208,-545],[150,-566],[98,-600],[35,-612],[-15,-598],[-48,-558],[-74,-500],[-82,-440]];add(TANK,.9,'tank'); // outline follows the flat water level in the elevation data
 const isl=[ring(-448,152,22),ring(-464,-68,22)];
 const mPool=cv(g=>{POOLS.forEach(q=>poly(g,q.p));g.fillStyle='#000';isl.forEach(q=>poly(g,q));poly(g,gp(-40,-5,20,5));g.strokeStyle='#000';for(const[p,q]of BANKS)line(g,p,q+1);}),
  mGard=cv(g=>{poly(g,gp(-6,-62,470,62));},7),
  mRamp=cv(g=>{const r=[[-706,-296],[-594,434],[-160,372]];line(g,r,17);line(g,[[-700,-300],[-420,-342],[-300,-362]],15);g.fillStyle='#000';poly(g,gp(-40,-7,60,7));g.strokeStyle='#000';line(g,[[-280,-300],[-262,-470]],12);},4),
  mPath=cv(g=>{line(g,PATHS.main.slice(0,5),6.4);line(g,PATHS.main.slice(4),3.6);line(g,PATHS.boulder,3.2);line(g,PATHS.cobra,2.6);line(g,PATHS.aligala,1.8);line(g,PATHS.north,1.8);line(g,PATHS.tank,2);for(const u of[107,312,372,432])line(g,[g2w(u,-44),g2w(u,44)],2.2);
   for(const[x,n,r]of[[-217,24,8],[-168,1,9],[-236,-49,8],[-225,-76,8],[-80,-22,5],[-81,20,5],[-102,-97,6],[-165,-112,7]]){g.beginPath();for(let i=0;i<=72;i++){const a=i*Math.PI/36,q=1+.17*Math.sin(a*2+x)+.12*Math.sin(a*3+n)+.09*Math.sin(a*7+x*2)+.05*Math.sin(a*13+n*3);g.lineTo(x+Math.cos(a)*r*q*.94,n+Math.sin(a)*r*1.18*q);}g.fill();}poly(g,TERRACE);},1),
  mLawn=cv(g=>{poly(g,gp(20,-54,478,54));for(const[x,n,r,k]of[[98,-331,60,.55],[80,-372,22,.8],[62,-352,20,1],[128,-318,26,.8]]){g.beginPath();g.ellipse(x,n,r,r*k,0,0,7);g.fill();}for(const[x,n,r]of[[-288,-53,22],[-324,-18,22],[-89,-64,15],[-300,-100,14]]){g.beginPath();g.arc(x,n,r,0,7);g.fill();}},3),
  mTerG=cv(g=>{g.fillStyle='#fff';poly(g,TERRACE);g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.lineCap=g.lineJoin='round';line(g,[[-5,64.6],[3,70],[11,79],[19,81]],3.6);line(g,[[19,79],[19,91],[23.8,102]],3.2);line(g,[[12,78.5],[26,78.5]],5);g.globalCompositeOperation='source-over';},3),
  mTer=cv(g=>poly(g,TERRACE),1);
 // ---------- height field ----------
 const H=new Float32Array(HF.W*HF.H),ST=[24,46,70,94];
 const pedestal=(x,z)=>{const a=ang(x,z),d=Math.hypot(x-RC.x,z-RC.z)-samp1(S,a);if(d>125)return demAt(x,z);const rr=samp1(S,a)+125,e=demAt(RC.x+Math.sin(a)*rr,RC.z-Math.cos(a)*rr),b=cyc(BASE,a),t=clamp(d/125,0,1);return lp(b,e,Math.pow(t,.82))+fbm(x/24,3,z/24,3)*5*Math.min(1,Math.max(d,0)/30)*(1-t);};
 W.stairDeg=[222,286];
 for(let j=0;j<HF.H;j++){const z=HF.z0+j+.5;for(let i=0;i<HF.W;i++){const x=HF.x0+i+.5,k=j*HF.W+i,a=ang(x,z),d=Math.hypot(x-RC.x,z-RC.z)-samp1(S,a);
  let h=pedestal(x,z)+(d>125?fbm(x/60,1,z/60,3)*2.2:0);
  const dg=((a*180/Math.PI)+360)%360,sw=sstep(218,226,dg)*(1-sstep(284,292,dg));
  if(sw>0&&d>ST[0]-8&&d<ST[3]+10){let q=3;for(let s=0;s<3;s++)if(d<ST[s+1]){q=s;break;}if(d<ST[0]||d>=ST[3]){}else{const m=(ST[q]+ST[q+1])/2,rr=samp1(S,a)+m,b=lp(cyc(BASE,a),demAt(RC.x+Math.sin(a)*(samp1(S,a)+125),RC.z-Math.cos(a)*(samp1(S,a)+125)),Math.pow(m/125,.82));h=lp(h,b-(d-m)*.05,sw);}}
  const[u,v]=w2g(x,-z);const mg=mGard[k];if(mg>0)h=lp(h,gl(u)+noise(x/30,0,z/30)*.35,mg*(1-sstep(440,470,u)));
  h+=mRamp[k]*6.5;
  {const D=x>-60&&x<100&&z<-10&&z>-160?terD(x,-z):99;if(D<48){const t=terSlope(x,-z,D);h=D<=.3?103:D<1.5?t:Math.max(h,t);}}
  H[k]=h;}
 }
 // ponds are cut into the ground, with level banks
 for(const q of POOLS){const inside=cv(g=>poly(g,q.p),q.name==='tank'?6:1),near=cv(g=>{poly(g,q.p);line(g,[...q.p,q.p[0]],q.name==='tank'?26:q.wall?4:14);},q.wall?1:6);const deep=q.name==='tank'?2.2:1.4;for(let k=0;k<H.length;k++){if(near[k]>0&&!q.wall)H[k]=lp(H[k],clamp(H[k],q.y+.35,q.y+.95),near[k]);if(inside[k]>0)H[k]=lp(H[k],q.y-deep,inside[k]);}}
 for(const q of isl){const m=cv(g=>poly(g,q),2);for(let k=0;k<H.length;k++)if(m[k]>0)H[k]=lp(H[k],4.2,m[k]);}
 for(const[p,q,y]of BANKS){const m=cv(g=>line(g,p,q),2);for(let k=0;k<H.length;k++)if(m[k]>0&&H[k]<y)H[k]=lp(H[k],y,sstep(.12,.8,m[k]));}
 W.H=H;
 const hf=(x,z)=>{let u=x-HF.x0-.5,v=z-HF.z0-.5;if(u<0||v<0||u>=HF.W-1||v>=HF.H-1)return demAt(x,z);const i=u|0,j=v|0;u-=i;v-=j;const k=j*HF.W+i;const h=lp(lp(H[k],H[k+1],u),lp(H[k+HF.W],H[k+HF.W+1],u),v);const e=Math.min(x-HF.x0,HF.x0+HF.W-x,z-HF.z0,HF.z0+HF.H-z);return e<40?lp(demAt(x,z),h,sstep(0,40,e)):h;};
 // the edge of the inner patch blends to the wide terrain
 {const c=H.slice();for(let j=0;j<HF.H;j++)for(let i=0;i<HF.W;i++){const e=Math.min(i,j,HF.W-1-i,HF.H-1-j);if(e<40){const k=j*HF.W+i;c[k]=lp(demAt(HF.x0+i+.5,HF.z0+j+.5),H[k],sstep(0,40,e));}}H.set(c);}
 W.hf=(x,z)=>{let u=x-HF.x0-.5,v=z-HF.z0-.5;if(u<0||v<0||u>=HF.W-1||v>=HF.H-1)return demAt(x,z);const i=u|0,j=v|0;u-=i;v-=j;const k=j*HF.W+i;return lp(lp(H[k],H[k+1],u),lp(H[k+HF.W],H[k+HF.W+1],u),v);};
 // ground: R path, G lawn, B forest, A pond
 const G=new Uint8Array(HF.W*HF.H*4);W.ground=G;
 for(let j=0;j<HF.H;j++)for(let i=0;i<HF.W;i++){const k=j*HF.W+i,x=HF.x0+i,z=HF.z0+j,rd=rockD(x,z);let f=1-Math.min(1,mPath[k]*1.6)-mPool[k]*2;f=Math.min(f,1-mLawn[k]*.93);if(rd<6)f=rd<2.5?0:f*(rd-2.5)/3.5;if(rd<11&&rd>-2&&mTer[k]<.02&&mPath[k]<.2)mLawn[k]=Math.max(mLawn[k],clamp(1.15*noise(x/9,6,z/9)+.6*noise(x/3.1,2,z/3.1)+.42,0,.85)*(1-sstep(6,11,rd)));const tg=mTer[k]>.02?clamp((mTerG[k]*1.25+(z<-88&&Math.abs(x-19-4.8*clamp((-z-91)/10.4,0,1))<2.2?-.6:0)+.85*noise(x/4.3,3,z/4.3)+.45*noise(x/1.9,7,z/1.9)-.22)*2.1,0,1):0;if(tg>0){mLawn[k]=Math.max(mLawn[k],tg*.85);mPath[k]*=1-tg;}G[k*4]=255*clamp(mPath[k],0,1);G[k*4+1]=255*mLawn[k];G[k*4+2]=255*clamp(f,0,1);G[k*4+3]=255*mPool[k];}
 // metres from the nearest path, for keeping plants off it
 {const A=HF.W,B=HF.H,d=new Float32Array(A*B);for(let k=0;k<A*B;k++)d[k]=G[k*4]>105?0:99;const f=(k,q,c)=>{const v=d[q]+c;if(v<d[k])d[k]=v;};for(let j=1;j<B;j++)for(let i=1;i<A-1;i++){const k=j*A+i;f(k,k-1,1);f(k,k-A,1);f(k,k-A-1,1.414);f(k,k-A+1,1.414);}for(let j=B-2;j>=0;j--)for(let i=A-2;i>0;i--){const k=j*A+i;f(k,k+1,1);f(k,k+A,1);f(k,k+A+1,1.414);f(k,k+A-1,1.414);}
  W.ways=[];W.wayD=(x,z)=>{let m=99;for(const[a,b]of W.ways){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-6),0,1);m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));}return m;};
  W.keepClear=(P,w)=>{for(let q=0;q<P.length-1;q++)W.ways.push([P[q],P[q+1]]);for(let q=0;q<P.length-1;q++){const[x0,z0]=P[q],[x1,z1]=P[q+1],dx=x1-x0,dz=z1-z0,L=dx*dx+dz*dz||1e-6,R=w+6;for(let j=Math.max(0,Math.floor(Math.min(z0,z1)-R-HF.z0));j<=Math.min(B-1,Math.ceil(Math.max(z0,z1)+R-HF.z0));j++)for(let i=Math.max(0,Math.floor(Math.min(x0,x1)-R-HF.x0));i<=Math.min(A-1,Math.ceil(Math.max(x0,x1)+R-HF.x0));i++){const x=HF.x0+i+.5,z=HF.z0+j+.5,t=clamp(((x-x0)*dx+(z-z0)*dz)/L,0,1),D=Math.max(0,Math.hypot(x-x0-dx*t,z-z0-dz*t)-w),k=j*A+i;if(D<d[k])d[k]=D;}}};
  W.pathD=(x,z)=>{let u=x-HF.x0-.5,v=z-HF.z0-.5;if(u<0||v<0||u>=A-1||v>=B-1)return 99;const i=u|0,j=v|0,k=j*A+i;u-=i;v-=j;return(d[k]*(1-u)+d[k+1]*u)*(1-v)+(d[k+A]*(1-u)+d[k+A+1]*u)*v;};}
 W.groundAt=(x,z,c)=>{const i=(x-HF.x0)|0,j=(z-HF.z0)|0;return i<0||j<0||i>=HF.W||j>=HF.H?(c===2?255:0):G[(j*HF.W+i)*4+c];};
 await report(.45,'වැව් සහ කුඹුරු');
 // wide map: R lake, G field  (+-12 km)
 {const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,2048,2048);g.setTransform(2048/24000,0,0,-2048/24000,1024,1024);for(const k of['F','W'])for(const[t,p]of POLYS)if(t===k){g.fillStyle=k==='W'?'#f00':'#0f0';g.beginPath();for(let i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);g.fill();}const d=g.getImageData(0,0,2048,2048).data;W.wide=new Uint8Array(d.buffer);W.wideAt=(x,z,ch)=>{const i=((x+12000)/24000*2048)|0,j=((z+12000)/24000*2048)|0;return i<0||j<0||i>2047||j>2047?0:d[(j*2048+i)*4+ch];};}
 const im=new Image();im.src=PHOTO;await im.decode();W.photo=im;{const c=document.createElement('canvas');c.width=228;c.height=336;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,228,336);const d=g.getImageData(0,0,228,336).data;W.greenAt=(x,z)=>{const i=((x-CP.x0)/(911*CP.s)*228)|0,j=((CP.n0+z)/(1342*CP.s)*336)|0;if(i<0||j<0||i>227||j>335)return 0;const k=(j*228+i)*4,r=(d[k]/255)**2.2,G=(d[k+1]/255)**2.2;return clamp((G-r*.98)*14,0,1);};}
 W.edgeAt=(x,z)=>{const i=(x-HF.x0)|0,j=(z-HF.z0)|0;return i<0||j<0||i>=HF.W||j>=HF.H||!W.edge?4:W.edge[j*HF.W+i];};
 {const B=POOLS.map(q=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[e,n]of q.p){a=Math.min(a,e);b=Math.max(b,e);c=Math.min(c,n);d=Math.max(d,n);}return{q,a,b,c,d};});W.waterAt=(x,z)=>{for(const{q,a,b,c,d}of B)if(x>a&&x<b&&-z>c&&-z<d){const p=q.p,e=x,n=-z;let k=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>n)!==(p[j][1]>n)&&e<(p[j][0]-p[i][0])*(n-p[i][1])/(p[j][1]-p[i][1])+p[i][0])k=!k;if(k)return q.y;}return -99;};}
 // where you can stand: summit, else ground
 W.standAt=(x,z,y=999)=>{const a=ang(x,z),r=Math.hypot(x-RC.x,z-RC.z);return r<samp1(T,a)-1&&!(y<W.rimY(a)-9&&r>rockR(a,y)-.5)?W.capY(x,z):W.hf(x,z);};
 W.onRock=(x,z,y=999)=>{const a=ang(x,z),r=Math.hypot(x-RC.x,z-RC.z);return r<samp1(T,a)-1&&!(y<W.rimY(a)-9&&r>rockR(a,y)-.5);};
 return W;
}
export function edgeField(){const n=HF.W*HF.H,D=new Float32Array(n).fill(4);return{D,add(e0,n0,e1,n1,w){const x0=Math.min(e0,e1)-5,x1=Math.max(e0,e1)+5,y0=Math.min(-n0,-n1)-5,y1=Math.max(-n0,-n1)+5,dx=e1-e0,dz=-(n1-n0),L=dx*dx+dz*dz||1e-6;for(let j=Math.max(0,(y0-HF.z0)|0);j<Math.min(HF.H,y1-HF.z0);j++)for(let i=Math.max(0,(x0-HF.x0)|0);i<Math.min(HF.W,x1-HF.x0);i++){const x=HF.x0+i+.5-e0,z=HF.z0+j+.5+n0,t=clamp((x*dx+z*dz)/L,0,1),d=Math.hypot(x-dx*t,z-dz*t)-w/2,k=j*HF.W+i;if(d<D[k])D[k]=d;}}};}
export function rockGeometry(W){
 const NU=1100,NV=250,pos=new Float32Array((NU+1)*NV*3),idx=new Uint32Array(NU*(NV-1)*6);let p=0,q=0;
 for(let j=0;j<NV;j++)for(let i=0;i<=NU;i++){const a=i/NU*2*Math.PI,ry=W.rimY(a);const nd=34,nb=NV-nd;let y;if(j<nb)y=14+(ry-W.DOME-14)*j/nb;else y=ry-W.DOME+W.DOME*Math.sin((j-nb)/(nd-1)*Math.PI/2);const r=W.rockR(a,Math.min(y,ry-1e-4));pos[p++]=RC.x+Math.sin(a)*r;pos[p++]=y;pos[p++]=RC.z-Math.cos(a)*r;}
 for(let j=0;j<NV-1;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;idx[q++]=a;idx[q++]=c;idx[q++]=b;idx[q++]=b;idx[q++]=c;idx[q++]=d;}
 return{pos,idx};
}
export function capGeometry(W){
 const x0=-62,x1=62,z0=-108,z1=108,s=.31,ca=Math.cos(.105),sa=Math.sin(.105),NX=Math.round((x1-x0)/s),NZ=Math.round((z1-z0)/s),pos=new Float32Array((NX+1)*(NZ+1)*3),out=new Uint8Array((NX+1)*(NZ+1)),idx=[];let p=0;
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const gx=x0+i*s,gz=z0+j*s;let x=-3+gx*ca-gz*sa,z=42+gx*sa+gz*ca;const a=W.ang(x,z),r=Math.hypot(x-RC.x,z-RC.z),R=W.rimR(a);let y;if(r>=R-.05){x=RC.x+Math.sin(a)*R;z=RC.z-Math.cos(a)*R;y=W.rimY(a);out[j*(NX+1)+i]=1;}else y=W.capY(x,z);pos[p++]=x;pos[p++]=y;pos[p++]=z;}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;if(!(out[a]&&out[c]&&out[b]))idx.push(a,c,b);if(!(out[b]&&out[c]&&out[d]))idx.push(b,c,d);}
 return{pos,idx:new Uint32Array(idx)};
}
export function gridGeometry(hAt,x0,z0,x1,z1,NX,NZ,skip,warp){
 const pos=new Float32Array((NX+1)*(NZ+1)*3),idx=[];let p=0;const f=warp||(t=>t);
 for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=x0+(x1-x0)*f(i/NX),z=z0+(z1-z0)*f(j/NZ);pos[p++]=x;pos[p++]=hAt(x,z);pos[p++]=z;}
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;const x=(pos[a*3]+pos[d*3])/2,z=(pos[a*3+2]+pos[d*3+2])/2;if(skip&&skip(x,z))continue;idx.push(a,c,b,b,c,d);}
 return{pos,idx:new Uint32Array(idx)};
}
