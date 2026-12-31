// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
import * as T from 'three';
import {rng,noise,sstep,RC,HF,BOULDERS,g2w,terD} from './world.js';
import {trees} from './rt.js';
import {GROWN} from './ezt.js';
const allTrees=()=>[...trees(),...GROWN()];
// ---------- tiling noise volume ----------
let n3cpu=null;
export function noiseVolume(){
 const N=64,d=new Uint8Array(N*N*N*4),r=rng(7);
 const perlin=c=>{const g=new Float32Array(c*c*c*3);for(let i=0;i<c*c*c;i++){const z=r()*2-1,a=r()*6.283,s=Math.sqrt(1-z*z);g[i*3]=Math.cos(a)*s;g[i*3+1]=Math.sin(a)*s;g[i*3+2]=z;}const F=t=>t*t*t*(t*(t*6-15)+10);const D=(i,j,k,x,y,z)=>{const o=(((k%c)*c+(j%c))*c+(i%c))*3;return g[o]*x+g[o+1]*y+g[o+2]*z;};return(x,y,z)=>{x*=c;y*=c;z*=c;const i=x|0,j=y|0,k=z|0;x-=i;y-=j;z-=k;const u=F(x),v=F(y),w=F(z),L=(a,b,t)=>a+(b-a)*t;return L(L(L(D(i,j,k,x,y,z),D(i+1,j,k,x-1,y,z),u),L(D(i,j+1,k,x,y-1,z),D(i+1,j+1,k,x-1,y-1,z),u),v),L(L(D(i,j,k+1,x,y,z-1),D(i+1,j,k+1,x-1,y,z-1),u),L(D(i,j+1,k+1,x,y-1,z-1),D(i+1,j+1,k+1,x-1,y-1,z-1),u),v),w);};};
 const worley=c=>{const g=new Float32Array(c*c*c*3).map(()=>r());return(x,y,z)=>{x*=c;y*=c;z*=c;const i=x|0,j=y|0,k=z|0;let m=9;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let e=-1;e<2;e++){const o=((((k+e+c)%c)*c+((j+b+c)%c))*c+((i+a+c)%c))*3;const X=i+a+g[o]-x,Y=j+b+g[o+1]-y,Z=k+e+g[o+2]-z,q=X*X+Y*Y+Z*Z;if(q<m)m=q;}return Math.sqrt(m);};};
 const p4=perlin(4),p8=perlin(8),q8=perlin(8),p16=perlin(16),w5=worley(5),w11=worley(11);const ch=[0,1,2,3].map(()=>new Float32Array(N*N*N));let o=0;
 for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)/N,y=(j+.5)/N,z=(k+.5)/N;ch[0][o]=p4(x,y,z)+.5*p8(x,y,z);ch[1][o]=q8(x,y,z)+.5*p16(x,y,z);const a=w11(x,y,z);ch[2][o]=-(w5(x,y,z)+.3*a);ch[3][o]=-a;o++;}
 ch.forEach((c,q)=>{let m=0,s=0;for(const v of c)m+=v;m/=c.length;for(const v of c)s+=(v-m)*(v-m);s=Math.sqrt(s/c.length);for(let i=0;i<c.length;i++)d[i*4+q]=Math.max(0,Math.min(255,(.5+(c[i]-m)/s*.19)*255));});
 n3cpu=(x,y,z,q)=>{const f=v=>{v=(v-Math.floor(v))*N-.5;const i=Math.floor(v);return[(i+N)%N,(i+1)%N,v-i];},[a,b,u]=f(x),[c,e,v]=f(y),[g,h,w]=f(z),D=(i,j,k)=>d[((k*N+j)*N+i)*4+q],L=(p,s,t)=>p+(s-p)*t;return L(L(L(D(a,c,g),D(b,c,g),u),L(D(a,e,g),D(b,e,g),u),v),L(L(D(a,c,h),D(b,c,h),u),L(D(a,e,h),D(b,e,h),u),v),w)/255;};const t=new T.Data3DTexture(d,N,N,N);t.format=T.RGBAFormat;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
// ---------- blue noise (void and cluster), 64 x 64 ----------
export function blueNoise(){
 const N=64,M=N*N,K=new Float32Array(M);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=Math.min(x,N-x),b=Math.min(y,N-y);K[y*N+x]=Math.exp(-(a*a+b*b)/4.5);}
 const E=new Float32Array(M),on=new Uint8Array(M),r=rng(3),rank=new Float32Array(M);const add=(i,s)=>{const X=i%N,Y=(i/N)|0;for(let y=0;y<N;y++){const q=((y-Y+N)%N)*N,o=y*N;for(let x=0;x<N;x++)E[o+x]+=s*K[q+((x-X+N)%N)];}};
 const best=(v,s)=>{let b=-1,m=1e9;for(let i=0;i<M;i++)if(on[i]===v&&s*E[i]<m){m=s*E[i];b=i;}return b;};
 let n=0;while(n<410){const i=(r()*M)|0;if(!on[i]){on[i]=1;add(i,1);n++;}}for(let k=0;k<900;k++){const c=best(1,-1);on[c]=0;add(c,-1);const v=best(0,1);on[v]=1;add(v,1);if(v===c)break;}
 const o2=on.slice(),E2=E.slice();for(let k=n-1;k>=0;k--){const c=best(1,-1);on[c]=0;add(c,-1);rank[c]=k;}on.set(o2);E.set(E2);for(let k=n;k<M;k++){const v=best(0,1);on[v]=1;add(v,1);rank[v]=k;}
 const t=new T.DataTexture(rank.map(v=>(v+.5)/M),N,N,T.RedFormat,T.FloatType);t.needsUpdate=true;return t;
}
// ---------- trees ----------
// real scanned trunks and boughs, with leaf cards photographed from the same trees
const SPEC=[{t:0,l:0,n:4,k:1,z:.72},{t:1,l:1,n:4,k:1,z:.86},{t:2,l:2,n:4,k:1,z:.78},{t:3,l:2,n:3,k:.62,z:.74},{t:1,l:2,n:2,k:.30,m:1,z:.58},{t:4,l:2,n:1,k:.62,z:.82,s:1,d:0},{t:5,l:2,n:1,k:.70,z:.86,s:1,d:0}];let TR=null;
// far: the same crown from fewer, larger sprays that repeat the leaf picture, so leaves keep their size
const FK=[2.05,2.05,2.05,1.95,1.8,1.55,1.6];
// merge the points of a trunk that fall in the same small cell
function thin(p,c){const id=new Map(),P=[],N=[],U=[],n=[],R=[];for(let i=0;i<p.P.length;i+=3){const k=[0,1,2].map(e=>Math.round(p.P[i+e]/c)).join()+(p.N[i]>0?'a':'b')+(p.N[i+2]>0?'a':'b');let q=id.get(k);if(q===undefined){q=n.length;id.set(k,q);P.push(0,0,0);N.push(0,0,0);U.push(p.U[i/3*2],p.U[i/3*2+1]);n.push(0);}R.push(q);n[q]++;for(let e=0;e<3;e++){P[q*3+e]+=p.P[i+e];N[q*3+e]+=p.N[i+e];}}for(let q=0;q<n.length;q++){const l=Math.hypot(N[q*3],N[q*3+1],N[q*3+2])||1;for(let e=0;e<3;e++){P[q*3+e]/=n[q];N[q*3+e]/=l;}}const I=[];for(let i=0;i<p.I.length;i+=3){const a=R[p.I[i]],b=R[p.I[i+1]],d=R[p.I[i+2]];if(a!==b&&b!==d&&a!==d)I.push(a,b,d);}return{P,N,U,I,l:p.l};}
export function makeTree(vi,q=2,far=false){
 TR||(TR=allTrees());const s=SPEC[vi],t=TR[s.t],r=rng(40+vi*13),P=[],N=[],L=[],U=[],I=[],m=s.m?-1:1;
 for(const p of far?t.parts.map(p=>thin(p,t.th||.23)):t.parts){const o=P.length/3;for(let i=0;i<p.P.length;i+=3){const y=p.P[i+1];P.push(p.P[i]*m,y,p.P[i+2]);N.push(p.N[i]*m,p.N[i+1],p.N[i+2]);L.push(0,vi===4?.9:.95-.6*sstep(t.H*.3,t.H*.6,y),0,p.l);}for(const u of p.U)U.push(u);for(let i=0;i<p.I.length;i+=3)m>0?I.push(o+p.I[i],o+p.I[i+1],o+p.I[i+2]):I.push(o+p.I[i],o+p.I[i+2],o+p.I[i+1]);}
 const V=(x,y,z)=>new T.Vector3(x,y,z),C=t.cards,c=t.c,bin=new Float32Array(16*8).fill(.5),key=(x,y,z,l)=>Math.min(7,((y/l*.5+.5)*8)|0)*16+(((Math.atan2(z,x)/6.2832+1)%1*16)|0);let ry=0;
 for(let i=0;i<C.length;i+=4){const x=C[i]-c[0],y=C[i+1]-c[1],z=C[i+2]-c[2],l=Math.hypot(x,y,z)||1,k=key(x,y,z,l);bin[k]=Math.max(bin[k],l);ry=Math.max(ry,Math.abs(y));}
 for(let i=0;i<C.length;i+=4){if(r()>s.k*(far?.5:1)||(!s.s&&vi!==4&&C[i+1]<t.H*(.27+.07*r())))continue;const inn=!far&&q>=1,n=q<1||far?1:Math.max(1,Math.round(s.n*.55*Math.min(1.2,.45+.55*C[i+3])));for(let j=0;j<n;j++){const e=t.cell,p=V((C[i]+(j?(r()-.5)*e*1.25:0))*m,C[i+1]+(j?(r()-.5)*e*1.25:0),C[i+2]+(j?(r()-.5)*e*1.25:0));if(inn||far){const h=far?.88:s.s?.90:.86;p.set((c[0]+(p.x*m-c[0])*h)*m,c[1]+(p.y-c[1])*h,c[2]+(p.z-c[2])*h);}const x=p.x*m-c[0],y=p.y-c[1],z=p.z-c[2],l=Math.hypot(x,y,z)||1,dep=l/bin[key(x,y,z,l)];
  const out=V(x*m,y*1.25+ry*.4,z).normalize(),cn=V(r()-.5,r()*.8+.1,r()-.5).addScaledVector(out,.6).normalize(),a=V(r()-.5,r()-.5,r()-.5).cross(cn).normalize(),b=cn.clone().cross(a),sz=e*(q<1?1.2:s.z)*(.7+.6*r())*(far?FK[vi]:1),nn=out.clone().multiplyScalar(.8).addScaledVector(cn,.45).normalize(),ao=Math.min(1,Math.max(.1,.12+.66*sstep(.3,1.02,dep)+.28*y/ry)*(s.s?.74:1)+(s.s?.28:0)),o=P.length/3,rx=r();
  const fo=.22+.3*r(),dr=.16+.22*r(),fl=r()<.5?-1:1;for(const[f,g]of far?[[-1,1],[1,1],[-1,-1],[1,-1]]:[[-1,1],[0,1],[1,1],[-1,-1],[0,-1],[1,-1]]){const w=p.clone().addScaledVector(a,f*sz*.96).addScaledVector(b,g*sz).addScaledVector(cn,-Math.abs(f)*fo*sz);if(g<0)w.y-=dr*sz;const m=nn.clone().addScaledVector(a,f*.45).normalize();P.push(w.x,w.y,w.z);N.push(m.x,m.y,m.z);L.push(1,ao,rx,s.l);{const K=far?FK[vi]:inn?.42:1,O=far||inn?rx:0;U.push((f*fl*.5+.5)*K+O,(g*.5+.5)*K+O*3.7);}}if(far)I.push(o,o+2,o+1,o+1,o+2,o+3);else I.push(o,o+3,o+1,o+1,o+3,o+4,o+1,o+4,o+2,o+2,o+4,o+5);}}
 if(s.s)for(let i=0;i<P.length;i+=3){P[i]*=s.s;P[i+1]=(P[i+1]-s.d)*s.s;P[i+2]*=s.s;}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('aL',new T.Float32BufferAttribute(L,4));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
 let R=0;const cy=t.cy!==undefined?t.cy:s.s?(t.H*.62-s.d)*s.s:t.H*.53;for(let i=0;i<P.length;i+=3)R=Math.max(R,Math.hypot(P[i],P[i+1]-cy,P[i+2]));g.userData={R:R*1.01,cy};return g;
}
export const NV=7;
// ---------- real leaves for the trees close by ----------
// each leaf is a small folded, drooping mesh cut from a scanned leaf; leaves sit on twigs, twigs on the scanned boughs.
// frames of the scanned leaves: base u,v, tip u,v, half width (pixels of 1024)
const LF=[[[66,904,730,863,120],[51,126,464,149,74],[493,161,1007,131,92],[705,577,27,656,112]],[[323,978,621,850,70],[620,988,891,845,68]]];
export const LEAFY=[[.175,.36,0],[.205,.21,0],[.150,.50,1],[.150,.50,1],[.155,.46,1],[.078,.50,1],[.082,.52,1]]; // length, width, picture set
export const LSHARE=.56,LFAR=.46,LVF=.32,LXF=.13;
export function makeLeaves(vi,q=2){
 TR||(TR=allTrees());const s=SPEC[vi],t=TR[s.t],r=rng(900+vi*17),C=t.cards,c=t.c,mi=s.m?-1:1,SC=s.s||1,shr=vi>4,NT=Math.round((vi===6?1250:shr?1050:4300)*(q>1?1:q>0?.6:.35)),[LN,LW_,set]=LEAFY[vi],F=LF[set];
 const bin=new Float32Array(16*8).fill(.5),key=(x,y,z,l)=>Math.min(7,((y/l*.5+.5)*8)|0)*16+(((Math.atan2(z,x)/6.2832+1)%1*16)|0);let ry=0;for(let i=0;i<C.length;i+=4){const x=C[i]-c[0],y=C[i+1]-c[1],z=C[i+2]-c[2],l=Math.hypot(x,y,z)||1,k=key(x,y,z,l);bin[k]=Math.max(bin[k],l);ry=Math.max(ry,Math.abs(y));}
 const nc=C.length/4,B=[],O=[],N=[],U=[],I0=[],I1=[],I2=[],I3=[],I4=[];let tw=0,lv=0,guard=0;const T0=[0,.17,.45,.75,1],WD=[0,.70,1,.64,0],e=t.cell;const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;a[0]/=l;a[1]/=l;a[2]/=l;return a;},R=()=>r()*2-1;
 const pre=Math.round(NT*LSHARE),prf=Math.round(NT*LFAR),pvf=Math.round(NT*LVF),pxf=Math.round(NT*LXF);let L1=0,L2=0,L3=0,L4=0;
 while(tw<NT&&guard++<NT*12){const i=((r()*nc)|0)*4;if(!shr&&vi!==4&&C[i+1]<t.H*.29)continue;const px=C[i]+R()*e*.66,py=C[i+1]+R()*e*.66,pz=C[i+2]+R()*e*.66,x=px-c[0],y=py-c[1],z=pz-c[2],l=Math.hypot(x,y,z)||1,dep=l/bin[key(x,y,z,l)];const w=(dep-.42)/.45;if(!(w>0)||r()>w**1.5)continue;
  const o=nrm([x,y*1.25+ry*.4,z]),d=nrm([o[0]*.55+R()*.75,o[1]*.35+R()*.55-.12,o[2]*.55+R()*.75]),tl=(.26+.26*r())/SC,sd=nrm([d[1]*o[2]-d[2]*o[1]+R()*.3,d[2]*o[0]-d[0]*o[2]+R()*.2,d[0]*o[1]-d[1]*o[0]+R()*.3]),nl=7+((r()*4)|0),ao=Math.min(1,Math.max(.16,.16+.62*sstep(.4,1.02,dep)+.28*y/ry)*(shr?.74:1)+(shr?.28:0)),tr=r();
  for(let j=0;j<=nl;j++){const end=j===nl,k=(j+.6)/(nl+.6),sg=j&1?1:-1,L=LN*(.72+.5*r())*(end?.9:1-.25*k*k)/SC,W=L*LW_*(.85+.3*r()),droop=.10+.38*r();
   const b=[px+d[0]*tl*k,py+(d[1]-.22*k)*tl*k,pz+d[2]*tl*k],ld=nrm([d[0]*(end?1:.5)+sd[0]*sg*(end?0:.85)+R()*.28,d[1]*(end?1:.5)+sd[1]*sg*(end?0:.85)+R()*.28-.20,d[2]*(end?1:.5)+sd[2]*sg*(end?0:.85)+R()*.28]);
   const u=[o[0]*.45+R()*.62,.70+R()*.45,o[2]*.45+R()*.62],q0=u[0]*ld[0]+u[1]*ld[1]+u[2]*ld[2],n=nrm([u[0]-ld[0]*q0,u[1]-ld[1]*q0,u[2]-ld[2]*q0]),s_=[n[1]*ld[2]-n[2]*ld[1],n[2]*ld[0]-n[0]*ld[2],n[0]*ld[1]-n[1]*ld[0]],fold=.16+.34*r(),f=F[(r()*F.length)|0],du=f[2]-f[0],dv=f[3]-f[1],fl=Math.hypot(du,dv),nu=-dv/fl,nv=du/fl,v0=B.length/3,rn=r();
   const put=(ti,a)=>{const g=T0[ti],w=WD[ti]*a,h=-droop*g*g*L+Math.abs(w)*W*fold,g2=2*droop*g,nn=nrm([n[0]+ld[0]*g2-s_[0]*a*fold*1.3,n[1]+ld[1]*g2-s_[1]*a*fold*1.3,n[2]+ld[2]*g2-s_[2]*a*fold*1.3]);B.push(b[0]*mi*SC,(b[1]-(s.s?s.d:0))*SC,b[2]*SC);O.push((ld[0]*L*g+s_[0]*w*W+n[0]*h)*mi*SC,(ld[1]*L*g+s_[1]*w*W+n[1]*h)*SC,(ld[2]*L*g+s_[2]*w*W+n[2]*h)*SC,rn);N.push(nn[0]*mi,nn[1],nn[2],ao*(.86+.28*rn));U.push((f[0]+du*(.05+.93*g)+nu*f[4]*w*.92)/1024,(f[1]+dv*(.05+.93*g)+nv*f[4]*w*.92)/1024);};
   put(0,0);for(const q of[1,2,3])for(const a of[-1,0,1])put(q,a);put(4,0);
   for(const q of[0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,8,5,8,6,6,8,9,7,10,8,8,10,9])I0.push(v0+q);if(tw<pre){for(const q of[0,1,3,1,7,3,3,7,9,7,10,9])I1.push(v0+q);if(tw<prf)for(const q of[0,4,6,4,10,6])I2.push(v0+q);if(tw<pvf)for(const q of[0,4,6,4,10,6])I3.push(v0+q);if(tw<pxf)for(const q of[0,4,6,4,10,6])I4.push(v0+q);}lv++;}
  {const v0=B.length/3,rn=r();for(const[k,w]of[[-1,1.7],[.05,1],[1,.35]])for(const a of[-1,1]){const q=k<0?[C[i],C[i+1],C[i+2]]:[px+d[0]*tl*k,py+(d[1]-.22*k)*tl*k,pz+d[2]*tl*k];B.push(q[0]*mi*SC,(q[1]-(s.s?s.d:0))*SC,q[2]*SC);O.push(a*.0042*w,0,0,rn);const dd=k<0?nrm([px-C[i],py-C[i+1],pz-C[i+2]]):d;N.push(dd[0]*mi,dd[1],dd[2],-Math.max(.25,ao));U.push(0,0);}I0.push(v0,v0+1,v0+2,v0+1,v0+3,v0+2,v0+2,v0+3,v0+4,v0+3,v0+5,v0+4);}
  tw++;if(tw===pre)L1=B.length/3;if(tw===prf)L2=B.length/3;if(tw===pvf)L3=B.length/3;if(tw===pxf)L4=B.length/3;}
 // a leaf knows whether it survives at a distance by its place in the list
 const n=B.length/3,o16=new Int16Array(n*4),n8=new Int8Array(n*4),u16=new Uint16Array(n*2),b32=new Float32Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++){o16[i*4+k]=Math.max(-1,Math.min(1,O[i*4+k]/.4))*32767;n8[i*4+k]=N[i*4+k]*127;b32[i*4+k]=B[i*3+k];}b32[i*4+3]=i<L4?0:i<L3?.05:i<L2?.2:i<L1?.5:1;o16[i*4+3]=O[i*4+3]*32767;n8[i*4+3]=Math.max(-1,Math.min(1,N[i*4+3]))*127;u16[i*2]=U[i*2]*65535;u16[i*2+1]=U[i*2+1]*65535;}
 return{at:{aB:new T.BufferAttribute(b32,4),aO:new T.BufferAttribute(o16,4,true),aN:new T.BufferAttribute(n8,4,true),uv:new T.BufferAttribute(u16,2,true)},i0:new T.BufferAttribute(new Uint32Array(I0),1),i1:new T.BufferAttribute(new Uint32Array(I1),1),i2:new T.BufferAttribute(new Uint32Array(I2),1),i3:new T.BufferAttribute(new Uint32Array(I3),1),i4:new T.BufferAttribute(new Uint32Array(I4),1),set,lv};
}
// summit shrubs, read off the top-down photograph (crop pixels)
const SUM=[[340,125,1],[335,540,1.25],[625,330,1.1],[595,255,.9],[630,480,.85],[480,170,1.1],[522,205,1.1],[160,720,1],[165,795,.8],[155,870,.7],[160,925,.8],[655,780,1.1],[600,850,1],[592,940,1.2],[590,980,.9],[340,1240,1],[445,1225,.9],[665,710,.7],[180,400,.7],[205,1185,.8],[495,1090,.7],[265,82,.9],[385,100,.8]];
// keep the long view up the garden axis open
const A0=g2w(0,0),A1=g2w(1,0),A2=g2w(0,1),AU=[A1[0]-A0[0],A1[1]-A0[1]],AW=[A2[0]-A0[0],A2[1]-A0[1]],AD=AU[0]*AW[1]-AU[1]*AW[0],AXV=(x,z)=>{const e=x-A0[0],n=-z-A0[1],u=(e*AW[1]-n*AW[0])/AD,v=(AU[0]*n-AU[1]*e)/AD;return u>90&&u<480&&Math.abs(v)<13;};
export function plant(W){
 const r=rng(5),cells=new Map(),C=128;let n=0;
 // the first shot of the film looks at the rock over these lawns
 const shot0=(e,n)=>{const x=e+652,y=n-62,l=x*.9906-y*.1371,d=Math.abs(x*.1371+y*.9906);return l>0&&l<170&&d<3.5+.17*l;};
 const put=(x,y,z,s,v,tint,rnd,dir)=>{const k=Math.floor(x/C)+','+Math.floor(z/C);let c=cells.get(k);if(!c)cells.set(k,c=[]);const an=dir??r()*6.283;if(W.wayD(x,z)<1.5+(v>4?2.3*s:.8)||v<5&&shot0(x,-z))return;c.push(x,y,z,s,an,v,tint,rnd);n++;};
 const near=(x,z)=>{{const d=((W.ang(x,z)*57.29578)%360+360)%360;if(d>224.5&&d<250&&W.rockD(x,z)<9.5)return true;}for(const b of BOULDERS){const d=Math.hypot(x-b[0],-z-b[1]);if(d<Math.max(b[2],b[3])*(b[2]>7?1.2:.95))return true;}return false;};
 const kind=(x,z)=>{const c=noise(x/70,2,z/70)+r()*.75-.35;const q=r();if(q<.055)return 4;if(q<.30)return 3;return c<-.18?2:c<.16?0:1;};
 const tint=(x,z)=>Math.min(1,Math.max(0,.42+noise(x/45,8,z/45)*.75+(r()-.5)*.75));
 let g=6;for(let z=HF.z0;z<HF.z0+HF.H;z+=g)for(let x=HF.x0;x<HF.x0+HF.W;x+=g){const X=x+r()*g,Z=z+r()*g,f=W.groundAt(X,Z,2)/255;if(r()>f*(noise(X/24,11,Z/24)+.4*noise(X/9,4,Z/9)>.24?.30:.92)||AXV(X,Z)||W.rockD(X,Z)<2.6||near(X,Z))continue;const h=W.hf(X,Z),sl=Math.hypot(W.hf(X+2,Z)-h,W.hf(X,Z+2)-h)/2;if(sl>1.6)continue;const rq=W.rockD(X,Z),td=terD(X,-Z),small=rq<22?.62:td<34?.50+.012*Math.max(0,td-10):1;const v=rq<7||td<11||small<1&&r()<.4?5:r()<.1?5:kind(X,Z);put(X,h-.25,Z,(v===5?.8+r()*.9:(.62+r()*.55)*small),v,tint(X,Z),r());if(v!==5)for(let q=r()<.55?1:0;q>=0&&r()<.62;q--){const a=r()*6.283,d=.9+r()*1.9,x=X+Math.cos(a)*d,z=Z+Math.sin(a)*d;if(W.groundAt(x,z,0)<40&&W.groundAt(x,z,3)<20&&W.rockD(x,z)>2)put(x,W.hf(x,z)-.12,z,.24+r()*.36,5,tint(x,z),r());}}
 // the slopes under the lion terrace are overgrown: bushes on every shoulder, low against the wall
 for(let i=0;i<1500;i++){const a=r()*6.2832,q=14+r()*44,X=20+Math.cos(a)*q*1.12,Z=-(80+Math.sin(a)*q),D=terD(X,-Z);if(D<2.1||D>26||W.rockD(X,Z)<2.2||noise(X/7,3,Z/7)<-.28)continue;const h=W.hf(X,Z);if(Math.hypot(W.hf(X+1,Z)-h,W.hf(X,Z+1)-h)>1.9||W.groundAt(X,Z,0)>28)continue;put(X,h-.15,Z,(D<4?.32:.40)+r()*r()*.85,5,tint(X,Z),r());}
 // scrub that hugs the foot of the cliff
 for(let i=0;i<2600;i++){const a=r()*6.2832,d=1.8+r()*r()*17,R=W.sil(a)+d,X=RC.x+Math.sin(a)*R,Z=RC.z-Math.cos(a)*R;if(W.groundAt(X,Z,0)>28||W.groundAt(X,Z,3)>20||near(X,Z)||noise(X/11,3,Z/11)<-.12)continue;const h=W.hf(X,Z);if(h>101&&h<106)continue;if(Math.hypot(W.hf(X+1.5,Z)-h,W.hf(X,Z+1.5)-h)/1.5>1.7)continue;put(X,h-.2,Z,.35+r()*.6,5,tint(X,Z),r());}
 const byPath=(x,z)=>[[1.7,0],[-1.7,0],[0,1.7],[0,-1.7]].some(([a,b])=>W.groundAt(x+a,z+b,0)>40||W.groundAt(x+a,z+b,3)>40);
 // the face itself: bushes on ledges and in hollows, tangles hanging from cracks and from the rim. They keep to patches, so most of the cliff stays bare
 {const at=(a,y)=>{const R=W.rockR(a,y);return[RC.x+Math.sin(a)*R,y,RC.z-Math.cos(a)*R,R];},keep=(a,y)=>{const d=a*57.29578;return y>74&&y<112&&d>222&&d<340||d>338&&y>99&&y<128||d<27&&y>96;};let m=0;
  for(let i=0;i<30000&&m<1500;i++){const a=r()*6.2832,rim=W.rimY(a),top=r()<.24,y=top?rim-1.2-r()*r()*9:22+r()*(rim-26),p=at(a,y),g=W.hf(p[0]+Math.sin(a)*1.5,p[2]-Math.cos(a)*1.5);if(y<g+1.2||keep(a,y))continue;
   const u=at(a,y+1.1)[3],d=at(a,y-1.1)[3],ledge=sstep(.35,1.7,d-u),hol=sstep(.05,.45,(u+d)/2-p[3]),low=sstep(26,3,y-g),sl=(d-u)/2.2,ny=sl/Math.sqrt(1+sl*sl),[X,Y,Z]=p;
   const iv=n3cpu(X*.036+.4,Y*.052+.4,Z*.036+.4,1)*.36+n3cpu(X*.19+.7,Y*.050+.7,Z*.19+.7,0)*.30+n3cpu(X*.52+.2,Y*.52+.2,Z*.52+.2,1)*.18+n3cpu(X*1.9+.1,Y*1.9+.1,Z*1.9+.1,0)*.16+.085*sstep(.12,.5,ny)+.10*sstep(24,2,y-g)+.05*sstep(146,160,y)-.632;
   if(iv+.05*hol+(top?.03:0)<.005+r()*.05)continue;const s=(.32+.75*r()*r())*(1+.35*low),out=Math.atan2(Math.cos(a),Math.sin(a));
   if(d-u<.55||r()<.35){if(d-u>2.2)continue;put(p[0]-Math.sin(a)*.12,y,p[2]+Math.cos(a)*.12,.55+.85*r(),6,tint(p[0],p[2]),r(),out);}else put(p[0]-Math.sin(a)*.15,y-.12,p[2]+Math.cos(a)*.15,s,5,tint(p[0],p[2]),r());m++;}
  // the edge of the summit
  for(let i=0;i<420;i++){const a=r()*6.2832,R=W.rimR(a)-.25-r()*1.6,x=RC.x+Math.sin(a)*R,z=RC.z-Math.cos(a)*R,dg=a*57.3;if(dg>14&&dg<30||noise(x/9,6,z/9)<-.05)continue;const y=W.capY(x,z);if(r()<.55)put(RC.x+Math.sin(a)*(W.rimR(a)-.1),W.rimY(a)-.25,RC.z-Math.cos(a)*(W.rimR(a)-.1),.6+.9*r(),6,tint(x,z),r(),Math.atan2(Math.cos(a),Math.sin(a)));else put(x,y-.1,z,.22+.42*r()*r(),5,tint(x,z),r());}}
 // over the broken edges of the old walls
 for(const[x,y,z,a,s]of W.hang)put(x,y,z,s,6,tint(x,z),r(),a);
 // the summit had gone back to scrub: bushes against the walls and in loose groups, a few small trees; the middle of every terrace stays open
 for(let i=0;i<11000;i++){const X=RC.x+(r()-.5)*150,Z=RC.z+(r()-.5)*220,a=W.ang(X,Z),q=W.rimR(a)-Math.hypot(X-RC.x,Z-RC.z);if(q<1.6||!W.onRock(X,Z))continue;const y=W.capY(X,Z),h=(e,n)=>W.capY(X+e,Z+n)-y,st=Math.max(Math.abs(h(.5,0)),Math.abs(h(0,.5)),Math.abs(h(-.5,0)),Math.abs(h(0,-.5)));if(st>.35)continue;const up=Math.max(h(1.6,0),h(-1.6,0),h(0,1.6),h(0,-1.6)),c=noise(X/13,5.2,Z/13)+.5*noise(X/4.1,1.7,Z/4.1),dg=a*57.3;if(dg>8&&dg<34&&q<12)continue;
  if(c+(up>.6?.30:0)+(q<6?.12:0)<.22+r()*.55)continue;const b=r();if(b<.035&&up<.4&&q>5)put(X,y-.12,Z,.26+.20*r(),r()<.6?3:4,tint(X,Z),r());else put(X,y-.1,Z,.17+.62*r()*r(),5,tint(X,Z),r());}
 // the open lawns of the garden and the lion terrace are no longer mown: bushes and saplings in loose groups, more of them along old walls
 for(let i=0;i<9000;i++){const T=i>7600,X=T?19+(r()-.5)*70:HF.x0+4+r()*(HF.W-8),Z=T?-(82+(r()-.5)*48):HF.z0+4+r()*(HF.H-8);if(W.groundAt(X,Z,1)<120||W.pathD(X,Z)<(T?1.9:2.4)||W.groundAt(X,Z,3)>8||AXV(X,Z)||near(X,Z)||W.rockD(X,Z)<1.6||T&&terD(X,-Z)>-1.2)continue;const e=W.edgeAt(X,Z),c=noise(X/17,9.4,Z/17)+.55*noise(X/5.3,2.8,Z/5.3);if(e<.45||c+(e<1.8?.34:0)+(T?.18:0)<.30+r()*.5)continue;const h=W.hf(X,Z),b=r();if(b<.07&&e>2.5&&!T)put(X,h-.15,Z,.24+.26*r(),r()<.65?3:4,tint(X,Z),r());else put(X,h-.12,Z,.16+(T?.38:.62)*r()*r(),5,tint(X,Z),r());}
 // the strip under the overhang, where the ground runs in to the real foot of the wall
 for(let i=0;i<6500;i++){const a=r()*6.2832,dg=a*57.29578;if(dg>224.5&&dg<250||dg>331||dg<62)continue;let R=W.sil(a)+3-r()*16,X=RC.x+Math.sin(a)*R,Z=RC.z-Math.cos(a)*R,h=W.hf(X,Z);if(R-W.rockR(a,Math.min(h+1.2,165))<.9||W.rockD(X,Z)>3||h>100||W.groundAt(X,Z,0)>28||W.groundAt(X,Z,3)>20||noise(X/9,3,Z/9)<-.42||byPath(X,Z))continue;if(Math.hypot(W.hf(X+1.5,Z)-h,W.hf(X,Z+1.5)-h)/1.5>1.7)continue;put(X,h-.2,Z,.26+r()*.46,5,tint(X,Z),r());}
 // undergrowth closes the gaps between the trees, thickest near the rock
 for(let i=0;i<15000;i++){const X=HF.x0+4+r()*(HF.W-8),Z=HF.z0+4+r()*(HF.H-8),d=W.rockD(X,Z);if(d<3||W.groundAt(X,Z,2)<170||r()>(d<60?1:.42)||near(X,Z)||AXV(X,Z)||noise(X/24,11,Z/24)+.4*noise(X/9,4,Z/9)<.12||byPath(X,Z))continue;const h=W.hf(X,Z);if(Math.hypot(W.hf(X+1.5,Z)-h,W.hf(X,Z+1.5)-h)/1.5>1.6)continue;put(X,h-.2,Z,.34+r()*r()*.95,5,tint(X,Z),r());}
 g=8.6;for(let z=-2260;z<2260;z+=g)for(let x=-2260;x<2260;x+=g){const X=x+r()*g,Z=z+r()*g;if(X>HF.x0&&X<HF.x0+HF.W&&Z>HF.z0&&Z<HF.z0+HF.H)continue;const q=Math.hypot(X,Z);if(q>1650+r()*560)continue;if(W.wideAt(X,Z,0)>90)continue;let p=.95;if(W.wideAt(X,Z,1)>90)p=.05;else if(q>600&&noise(X/210,5,Z/210)>.22)p=.12;if(r()>p)continue;const v=kind(X,Z);put(X,W.demAt(X,Z)-.3,Z,.74+r()*.62,v,tint(X,Z),r());}
 for(const[a,b,s]of SUM){const X=.166*a-68.9,Z=.166*b-73.1;for(let i=0;i<4;i++){const x=X+(r()-.5)*3.4*s,z=Z+(r()-.5)*3.4*s;if(!W.onRock(x,z))continue;put(x,W.capY(x,z)-.4,z,i?(.75+r()*.6)*s:.34*s,i?5:(r()<.5?2:0),tint(x,z),r());}}
 const out=[];for(const c of cells.values()){const a=new Float32Array(c);let y=0;for(let i=1;i<a.length;i+=8)y+=a[i];const k=a.length/8;let cx=0,cz=0;for(let i=0;i<a.length;i+=8){cx+=a[i];cz+=a[i+2];}out.push({a,n:k,c:new T.Vector3(cx/k,y/k+6,cz/k)});}
 return{cells:out,total:n};
}
