// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// where rock, wall and floor meet: banks of soil and old mortar, broken brick and stone, small plants, and creepers that cling to the real surface
import {RC,noise,rng,clamp,sstep} from './world.js';
export const M_BANK=17;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
// leaves cut from the scanned plants: layer, then left, right, stem end, tip
const LEAF={heart:[14,[[.476,.746,.925,.605],[.03,.31,.62,.30],[.315,.50,.365,.115],[.46,.585,.585,.365]]],green:[20,[[.20,.475,.66,.395],[.70,.92,.72,.39],[.735,.885,.355,.115],[.20,.475,.66,.395]]]};
export function edges({W,P,N,M,I,UU,FH,pad}){
 const r=rng(9157),TAU=Math.PI*2,D=Math.PI/180,at=(a,R,y)=>[RC.x+Math.sin(a)*R,y,RC.z-Math.cos(a)*R];
 // the rock as its mesh is really drawn: straight between the mesh points
 const NU=1100,nb=216,memo=new Map(),col=(i,y)=>{i%=NU;const a=i/NU*TAU,y1=W.rimY(a)-W.DOME;if(y>=y1)return W.rockR(a,y);const t=(y-14)/(y1-14)*nb,j=Math.floor(t),f=t-j,g=k=>{const q=i*1024+k;let v=memo.get(q);if(v===undefined)memo.set(q,v=W.rockR(a,14+(y1-14)*k/nb));return v;};return g(j)*(1-f)+g(j+1)*f;};
 const rk=(a,y)=>{const u=((a/TAU)%1+1)%1*NU,i=Math.floor(u),f=u-i;return col(i,y)*(1-f)+col(i+1,y)*f;};
 const n01=(x,y,z)=>clamp(.5+.62*noise(x,y,z),0,1);

 // --- a bank along a joint. Station: J joint, A(h) point on the upright side, B(d) point on the floor side, n [x,z] away from the upright side
 const bank=(S,o)=>{const K=9;let run=[];const flush=()=>{const L=run.length;if(L>2){pad();const b=P.length/3,Q=[],F=[];
   run.forEach((s,i)=>{const x=s.J[0],y=s.J[1],z=s.J[2],e=Math.min(1,i/5,(L-1-i)/5),heap=sstep(.60,.86,n01(x*.23+7,1.3,z*.23)),H=Math.min(s.hmax??9,(o.h*(.30+1.0*n01(x*.62,3.1,z*.62)+.5*n01(x*2.3,5.7,z*2.3)-.2)+heap*(o.heap??.3))*(.25+.75*e)),d=Math.min(s.dmax??9,(o.d*(.30+1.0*n01(x*.51,8.3,z*.51)+.6*n01(x*1.9,2.9,z*1.9)-.2)+heap*(o.heap??.3)*1.5)*(.3+.7*e)),A=s.A(H),B=s.B(d);A[0]-=s.n[0]*.05;A[2]-=s.n[1]*.05;B[1]-=.035;s.H=H;s.d=d;
     const c=[x*.62+(A[0]+B[0])*.19,y*.62+(A[1]+B[1])*.19+.03,z*.62+(A[2]+B[2])*.19];
     for(let k=0;k<K;k++){const t=k/(K-1),u=(1-t)*(1-t),v=2*t*(1-t),w=t*t,p=[0,1,2].map(q=>A[q]*u+c[q]*v+B[q]*w),l=Math.pow(Math.sin(Math.PI*t),.7)*(.055*noise(p[0]*1.9,p[1]*1.9,p[2]*1.9)+.034*noise(p[0]*5.3,p[1]*5.3,p[2]*5.3)+.02*noise(p[0]*14,p[1]*14,p[2]*14)+.012)*(o.lump??1);p[0]+=s.n[0]*l*.6;p[1]+=l*.8;p[2]+=s.n[1]*l*.6;Q.push(p);F.push(t);}});
   const T=Q.map(()=>[0,0,0]),J=[];for(let i=0;i<L-1;i++)for(let k=0;k<K-1;k++){const a=i*K+k;J.push(a,a+K,a+1,a+1,a+K,a+K+1);}
   for(let t=0;t<J.length;t+=3){const a=Q[J[t]],p=Q[J[t+1]],q=Q[J[t+2]],n=cross([p[0]-a[0],p[1]-a[1],p[2]-a[2]],[q[0]-a[0],q[1]-a[1],q[2]-a[2]]);for(let g=0;g<3;g++)for(let e=0;e<3;e++)T[J[t+g]][e]+=n[e];}
   Q.forEach((p,i)=>{const s=run[(i/K)|0],n=unit(T[i]),f=n[0]*s.n[0]+n[1]*1.2+n[2]*s.n[1]<0?-1:1;P.push(p[0],p[1],p[2]);N.push(n[0]*f,n[1]*f,n[2]*f);M.push(M_BANK);UU.push(F[i],o.mortar??.4,o.lit??0,0);FH.push(.35+.65*sstep(0,.5,F[i]));});for(const j of J)I.push(b+j);}
   run=[];};for(const s of S)if(s)run.push(s);else flush();flush();};

 // --- broken pieces: a cube cut by random planes. kind 1 brick, 2 old mortar, 3 rock
 const CB={};const cube=n=>{if(CB[n])return CB[n];const V=[],T=[];for(const[a,b,c]of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[-1,1]){const o=V.length;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const p=[0,0,0];p[a]=s;p[b]=i/n*2-1;p[c]=j/n*2-1;V.push(p);}for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=o+i*(n+1)+j,e=q+n+1;s>0?T.push(q,e,q+1,q+1,e,e+1):T.push(q,q+1,e,q+1,e+1,e);}}return CB[n]={V,T};};
 const chunk=(p,sz,kind,lit=0,yaw=r()*TAU)=>{pad();const big=Math.max(...sz)>.085,{V,T}=cube(big?3:1),cut=[],sd=r(),nc=kind===1?2+(r()*2|0):kind===2?6:8;for(let i=0;i<nc;i++){const n=unit([r()-.5,(r()-.5)*(kind===3?1:.7),r()-.5]);cut.push([n,kind===1?1.12+r()*.42:.74+r()*.38]);}
  const tilt=(r()-.5)*(kind===1?.5:.7)*(r()<.2?2:1),roll=(r()-.5)*.5,ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt),cr=Math.cos(roll),sr=Math.sin(roll),X=V.map(v=>{const w=[v[0],v[1],v[2]];for(const[n,d]of cut){const e=w[0]*n[0]+w[1]*n[1]+w[2]*n[2]-d;if(e>0)for(let k=0;k<3;k++)w[k]-=n[k]*e;}const j=.035*(kind===1?.6:1);for(let k=0;k<3;k++)w[k]=(w[k]+j*noise(w[0]*2.7+sd*31,w[1]*2.7+k*9,w[2]*2.7+sd*17)*2)*sz[k];
   let[x,y,z]=w,t=x*cr-y*sr;y=x*sr+y*cr;x=t;t=y*ct-z*st;z=y*st+z*ct;y=t;return[x*ca-z*sa,y,x*sa+z*ca];});
  const lo=Math.min(...X.map(v=>v[1])),hi=Math.max(...X.map(v=>v[1])),sink=(hi-lo)*(.12+.22*r());const o0=P.length/3;let c=0;
  for(let t=0;t<T.length;t+=3){const a=X[T[t]],b=X[T[t+1]],d=X[T[t+2]],n=cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[d[0]-a[0],d[1]-a[1],d[2]-a[2]]);if(Math.hypot(...n)<1e-9)continue;const u=unit(n);for(const v of[a,b,d]){const h=v[1]-lo;P.push(p[0]+v[0],p[1]+h-sink,p[2]+v[2]);N.push(...u);M.push(M_BANK);UU.push(sd,.5,lit,kind);FH.push(clamp((h-sink)/((hi-lo)*.5+.01),0,1)*.75+.25);}I.push(o0+c,o0+c+1,o0+c+2);c+=3;}};
 const piece=(p,s,lit,mix=[.42,.72])=>{const q=r(),k=q<mix[0]?1:q<mix[1]?2:3;if(k===1)chunk(p,[.145*(.35+.65*r())*clamp(s*1.4,.5,1),.031,.082*clamp(s*1.5,.55,1)],1,lit);else if(k===2)chunk(p,[.13*s*(.5+r()),.055*s*(.6+.7*r()),.11*s*(.5+r())],2,lit);else chunk(p,[.15*s*(.5+.9*r()),.10*s*(.5+.9*r()),.13*s*(.5+.9*r())],3,lit);};
 // pieces, scanned stones and plants spread along the same joint
 const perch=(p,k,s=1)=>W.perch.push([p[0],p[1],p[2],r(),k,s]);
 const strew=(S,o)=>{let pv=null;for(const s of S){if(!s||s.H===undefined){pv=null;continue;}const L=pv?Math.hypot(s.J[0]-pv.J[0],s.J[2]-pv.J[2]):.15;pv=s;const x=s.J[0],z=s.J[2],heap=sstep(.55,.85,n01(x*.23+7,1.3,z*.23)),thick=.35+1.5*n01(x*.4+3,9.1,z*.4)*(.6+heap),on=(t)=>{const A=s.A(s.H),B=s.B(s.d),u=(1-t)*(1-t),v=2*t*(1-t),w=t*t;return[0,1,2].map(q=>A[q]*u+(s.J[q]*.62+(A[q]+B[q])*.19+(q===1?.03:0))*v+B[q]*w);};
   let n=(o.piece??5)*L*thick;while(n>0){if(r()<n){const far=r()<(s.steep?0:.42);if(s.steep&&r()<.45){n--;continue;}const p=far?s.B(s.d+Math.pow(r(),1.8)*(o.spread??.9)):on(.35+.6*r()),z_=(far?.16+.45*r()*r():.3+1.0*r()*r())*(o.size??1);piece(p,z_,o.lit??0,o.mix);}n--;}
   if(r()<(o.rock??1.2)*L*thick)perch(on(.45+.5*r()),2,(.09+.20*r()*r())*(o.size??1));
   if(r()<(o.green??3.2)*L*(.35+1.3*n01(x*.33+11,4.4,z*.33))){const p=on(.12+.75*r());p[1]-=.02;perch(p,1,(.55+.75*r())*(o.grow??1));}
   if(r()<(o.tuft??1.4)*L){const p=s.B(s.d+r()*(o.spread??.9)*1.2);p[1]-=.012;perch(p,3,.30+.35*r());}}};

 // --- creepers. surface(u,v) -> point; u runs sideways in metres, v is the height
 W.creep=[];const box=new Map(),bag=p=>{const k=Math.round(p[0]/11)+','+Math.round(p[1]/14)+','+Math.round(p[2]/11);let b=box.get(k);if(!b){box.set(k,b={c:[...p],P:[],N:[],L:[],U:[],I:[]});W.creep.push(b);}return b;};
 const frame=(s,u,v)=>{const e=.06,p=s(u,v),a=s(u+e,v),b=s(u-e,v),c=s(u,v+e),d=s(u,v-e),x=[a[0]-b[0],a[1]-b[1],a[2]-b[2]],y=[c[0]-d[0],c[1]-d[1],c[2]-d[2]];let n=unit(cross(x,y));const o=s.o?s.o(u,v):[p[0]-RC.x,0,p[2]-RC.z];if((n[0]*o[0]+n[2]*o[2])*(s.in?-1:1)<0)n=[-n[0],-n[1],-n[2]];return{p,n,x:unit(x),y:unit(y)};};
 const climb=(s,u0,v0,o)=>{const G=bag(s(u0,v0)),c=G.c,kind=LEAF[o.leaf||'heart'],ds=.075,put=(p,n,ao,lf,ly,u,v)=>{G.P.push(p[0]-c[0],p[1]-c[1],p[2]-c[2]);G.N.push(n[0],n[1],n[2]);G.L.push(lf,ao,lf,ly);G.U.push(u,v);};
  const leaf=(f,hd,sz,ao)=>{const sg=r()<.5?-1:1,down=.75+.5*r(),sd=sg*(.25+.95*r()),lift=.10+.42*r();let l=unit([0,1,2].map(k=>-f.y[k]*down+f.x[k]*sd+f.n[k]*lift)),m=unit([0,1,2].map(k=>f.n[k]+f.x[k]*(r()-.5)*.9+f.y[k]*(r()-.35)*.8)),w=unit(cross(l,m)),n=unit(cross(w,l));if(n[0]*f.n[0]+n[1]*f.n[1]+n[2]*f.n[2]<0)n=[-n[0],-n[1],-n[2]];
   const R=kind[1][r()*4|0],as=(R[2]-R[3])/(R[1]-R[0]),b=[0,1,2].map(k=>f.p[k]+f.n[k]*(.012+.035*r())+f.x[k]*sd*.03),q=G.P.length/3,cv=sz*.16;for(const[i,j]of[[-1,0],[1,0],[1,1],[-1,1]])put([0,1,2].map(k=>b[k]+w[k]*i*sz+l[k]*j*sz*2*as+n[k]*(j?-cv:0)),n,ao,1,kind[0],i<0?R[0]:R[1],j?R[3]:R[2]);G.I.push(q,q+1,q+2,q,q+2,q+3);};
  const grow=(u,v,th,len,rad,lvl)=>{const steps=Math.max(3,Math.round(len/ds)),row=[];let drift=(r()-.5)*.25;for(let i=0;i<=steps;i++){if(v<o.v0||v>o.v1||o.stop&&o.stop(u,v))break;const f=frame(s,u,v),t=i/steps,rd=rad*(1-.8*t);row.push([f,rd]);
     const nl=o.lush*(lvl?1.25:.9)*(.55+.9*Math.sin(Math.PI*Math.min(1,t*.8+.18)));for(let q=nl;q>0;q--)if(r()<q)leaf(f,th,(.015+.021*r())*(o.big??1)*(1.12-.45*t),.42+.5*r());
     if(lvl<2&&i>2&&r()<(lvl?.05:.13)*(o.branch??1))grow(u,v,th+(r()<.5?-1:1)*(.5+.8*r()),len*(.25+.4*r())*(1-t*.5),rd*.7,lvl+1);
     drift=drift*.86+(r()-.5)*.30;th=th*.93+drift;u+=Math.sin(th)*ds;v+=Math.cos(th)*ds*o.dir;}
    if(row.length<3)return;const q0=G.P.length/3;let w=0;row.forEach(([f,rd],i)=>{w+=ds;for(let k=0;k<4;k++){const g=k/3*Math.PI,cx=Math.cos(g),cy=Math.sin(g);put([0,1,2].map(e=>f.p[e]+(f.x[e]*cx+f.n[e]*(cy*1.1+.15))*rd),unit([0,1,2].map(e=>f.x[e]*cx+f.n[e]*(cy+.1))),.62,0,7,k*.05,w*.5);}if(i)for(let k=0;k<3;k++){const a=q0+(i-1)*4+k;G.I.push(a,a+4,a+1,a+1,a+4,a+5);}});};
  for(let i=0;i<o.stems;i++)grow(u0+(r()-.5)*o.wide,v0+(r()-.5)*(o.jig??.1),(r()-.5)*1.1,o.len*(.45+.75*r()),.0045+.006*r(),0);};
 return{r,rk,at,bank,strew,chunk,piece,perch,climb,n01,D};
}
