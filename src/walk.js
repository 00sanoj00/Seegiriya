// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// walking on everything: ground, summit, stairs, walkways, boulders - and not through walls, rock or trunks
import {RC,HF,POOLS} from './world.js';
const C=2,STEP=.56,R=.27,EYE=1.66,HS=[.80,1.2,1.56];
export {EYE};
export function walker(W,geos,cells){
 // triangles sorted into 2 m squares
 let nT=0;for(const g of geos)nT+=g.index.count/3;
 const V=new Float32Array(nT*9),F=new Uint8Array(nT);let t=0,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
 for(const g of geos){const p=g.attributes.position.array,ix=g.index.array,m=g.attributes.aM&&g.attributes.aM.array;for(let i=0;i<ix.length;i+=3,t++){const o=t*9;for(let k=0;k<3;k++){const a=ix[i+k]*3;V[o+k*3]=p[a];V[o+k*3+1]=p[a+1];V[o+k*3+2]=p[a+2];if(p[a]<x0)x0=p[a];if(p[a]>x1)x1=p[a];if(p[a+2]<z0)z0=p[a+2];if(p[a+2]>z1)z1=p[a+2];}
  const ax=V[o+3]-V[o],ay=V[o+4]-V[o+1],az=V[o+5]-V[o+2],bx=V[o+6]-V[o],by=V[o+7]-V[o+1],bz=V[o+8]-V[o+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz),e=Math.max(Math.hypot(ax,ay,az),Math.hypot(bx,by,bz),Math.hypot(bx-ax,by-ay,bz-az)),mt=m?m[ix[i]]:0,metal=mt===3||mt===4||mt===11||mt===13;
  // 1 floor, 2 wall; rails are thinner than any tread
  if(l<1e-9||mt===10||mt===12||mt===17)continue;F[t]=(Math.abs(ny)/l>.55&&(!metal||l/e>.065)?1:0)|(metal?0:2);}}
 const nx=Math.ceil((x1-x0)/C)+1,nz=Math.ceil((z1-z0)/C)+1,S=new Uint32Array(nx*nz+1);
 const each=f=>{for(let t=0;t<nT;t++){if(!F[t])continue;const o=t*9,a=Math.floor((Math.min(V[o],V[o+3],V[o+6])-x0)/C),b=Math.floor((Math.max(V[o],V[o+3],V[o+6])-x0)/C),c=Math.floor((Math.min(V[o+2],V[o+5],V[o+8])-z0)/C),d=Math.floor((Math.max(V[o+2],V[o+5],V[o+8])-z0)/C);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)f(j*nx+i,t);}};
 each(k=>{S[k+1]++;});for(let i=0;i<nx*nz;i++)S[i+1]+=S[i];const L=new Uint32Array(S[nx*nz]),at=S.slice();each((k,t)=>{L[at[k]++]=t;});
 // trunks
 const TC=8,tr=new Map();for(const e of cells)for(let i=0;i<e.a.length;i+=8){const v=e.a[i+5],s=e.a[i+3];if(v===6||v===5&&(s<.5||e.a[i+1]>40&&Math.abs(e.a[i+1]-W.hf(e.a[i],e.a[i+2]))>2))continue;const k=Math.floor(e.a[i]/TC)+','+Math.floor(e.a[i+2]/TC);let q=tr.get(k);if(!q)tr.set(k,q=[]);q.push(e.a[i],e.a[i+1],e.a[i+2],v===5?.34*s:.36*s+.05);}
 const inPoly=(p,e,n)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>n)!==(p[j][1]>n)&&e<(p[j][0]-p[i][0])*(n-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
 const pools=POOLS.map(q=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const[e,n]of q.p){a=Math.min(a,e);b=Math.max(b,e);c=Math.min(c,n);d=Math.max(d,n);}return{q,a,b,c,d};});
 const deep=(x,z,f)=>{for(const{q,a,b,c,d}of pools)if(x>a&&x<b&&-z>c&&-z<d&&f<q.y-.32&&inPoly(q.p,x,-z))return true;return false;};
 const hitY=(o,x,z)=>{const ax=V[o],az=V[o+2],bx=V[o+3]-ax,bz=V[o+5]-az,cx=V[o+6]-ax,cz=V[o+8]-az,d=bx*cz-cx*bz;if(Math.abs(d)<1e-9)return NaN;const px=x-ax,pz=z-az,u=(px*cz-cx*pz)/d,v=(bx*pz-px*bz)/d;return u<-1e-3||v<-1e-3||u+v>1.001?NaN:V[o+1]+(V[o+4]-V[o+1])*u+(V[o+7]-V[o+1])*v;};
 // solid ground: the hill, or the top of the rock
 const land=(x,z,y)=>W.onRock(x,z,y+1.2)?W.capY(x,z):W.hf(x,z);
 const tri=(x,z,top)=>{const i=Math.floor((x-x0)/C),j=Math.floor((z-z0)/C);let b=-1e9;if(i<0||j<0||i>=nx||j>=nz)return b;const k=j*nx+i;for(let q=S[k];q<S[k+1];q++){const t=L[q];if(!(F[t]&1))continue;const y=hitY(t*9,x,z);if(y<=top&&y>b)b=y;}return b;};
 const OF=[[0,0],[.15,0],[-.15,0],[0,.15],[0,-.15]];
 // highest surface under a foot that is no higher than `top`
 const floor=(x,z,top)=>{let b=land(x,z,top);for(const[a,c]of OF){const y=tri(x+a,z+c,top);if(y>b)b=y;}return b;};
 // nearest point of a triangle
 const cp=[0,0,0],near=(o,px,py,pz)=>{const ax=V[o],ay=V[o+1],az=V[o+2],e0=V[o+3]-ax,e1=V[o+4]-ay,e2=V[o+5]-az,f0=V[o+6]-ax,f1=V[o+7]-ay,f2=V[o+8]-az,q0=px-ax,q1=py-ay,q2=pz-az,a=e0*e0+e1*e1+e2*e2,b=e0*f0+e1*f1+e2*f2,c=f0*f0+f1*f1+f2*f2,d=e0*q0+e1*q1+e2*q2,e=f0*q0+f1*q1+f2*q2,D=a*c-b*b;let u=(c*d-b*e)/(D||1),v=(a*e-b*d)/(D||1);
  if(u<0||v<0||u+v>1){let B=1e9,U=0,W_=0;const tst=(s,w)=>{const x=q0-e0*s-f0*w,y=q1-e1*s-f1*w,z=q2-e2*s-f2*w,k=x*x+y*y+z*z;if(k<B){B=k;U=s;W_=w;}};tst(Math.min(1,Math.max(0,d/(a||1))),0);tst(0,Math.min(1,Math.max(0,e/(c||1))));const g=a-2*b+c,h=Math.min(1,Math.max(0,(c-b+d-e)/(g||1)));tst(h,1-h);u=U;v=W_;}
  cp[0]=ax+e0*u+f0*v;cp[1]=ay+e1*u+f1*v;cp[2]=az+e2*u+f2*v;};
 // push a standing person out of whatever they are in; returns how far
 const push=(p,feet)=>{const sx=p.x,sz=p.z;for(let it=0;it<4;it++){let mv=false;
   for(let j=Math.floor((p.z-R-z0)/C);j<=Math.floor((p.z+R-z0)/C);j++)for(let i=Math.floor((p.x-R-x0)/C);i<=Math.floor((p.x+R-x0)/C);i++){if(i<0||j<0||i>=nx||j>=nz)continue;const k=j*nx+i;for(let q=S[k];q<S[k+1];q++){const t=L[q],o=t*9;if(!(F[t]&2))continue;const lo=Math.min(V[o+1],V[o+4],V[o+7]),hi=Math.max(V[o+1],V[o+4],V[o+7]);if(hi<feet+STEP||lo>feet+1.84)continue;
     for(const h of HS){near(o,p.x,feet+h,p.z);const x=p.x-cp[0],y=feet+h-cp[1],z=p.z-cp[2],d=Math.hypot(x,y,z),g=Math.hypot(x,z);if(d<R&&g>1e-4){const w=Math.sqrt(Math.max(0,R*R-y*y))-g;if(w>1e-4){p.x+=x/g*w;p.z+=z/g*w;mv=true;}}}}}
   {const dx=p.x-RC.x,dz=p.z-RC.z,q=Math.hypot(dx,dz);if(q<170&&!W.onRock(p.x,p.z,feet+1.2)){const a=W.ang(p.x,p.z),ry=W.rimY(a);let m=0;for(const h of HS)if(feet+h<ry-.9)m=Math.max(m,W.rockR(a,feet+h)+.42);if(q<m){p.x=RC.x+dx/q*m;p.z=RC.z+dz/q*m;mv=true;}}}
   for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=tr.get((Math.floor(p.x/TC)+i)+','+(Math.floor(p.z/TC)+j));if(q)for(let k=0;k<q.length;k+=4){if(q[k+1]>feet+1.8||q[k+1]<feet-3)continue;const x=p.x-q[k],z=p.z-q[k+2],r=q[k+3]+R*.6,d=Math.hypot(x,z);if(d<r&&d>1e-4){p.x=q[k]+x/d*r;p.z=q[k+2]+z/d*r;mv=true;}}}
   for(const e of dyn){const c=Math.cos(e.h),s=Math.sin(e.h);for(const o of[.55,-.4,-1.45]){const x=p.x-e.x-s*o*e.s,z=p.z-e.z-c*o*e.s,r=.78*e.s+R,d=Math.hypot(x,z);if(d<r&&d>1e-4&&Math.abs(feet-e.y)<3){p.x+=x/d*(r-d);p.z+=z/d*(r-d);mv=true;}}}
   if(!mv)break;}
  return Math.hypot(p.x-sx,p.z-sz);};
 const dyn=[];const st={y:0,vy:0,air:false,climb:null,stuck:0,cap:false};
 const tmp={x:0,z:0};
 // one small move; returns the new floor height or null if it is not possible
 const go=(p,dx,dz,feet)=>{tmp.x=p.x+dx;tmp.z=p.z+dz;push(tmp,feet);const l=Math.hypot(tmp.x-p.x,tmp.z-p.z);if(l<1e-4)return null;const f=floor(tmp.x,tmp.z,feet+STEP),h=land(tmp.x,tmp.z,feet);if(h>feet+STEP)return null;if(f<(st.air?st.y0-3.2:feet-1.3))return null;if(deep(tmp.x,tmp.z,f))return null;
  {const e=.3/l,g=land(tmp.x+(tmp.x-p.x)*e,tmp.z+(tmp.z-p.z)*e,feet);if(g>feet+STEP&&h>feet+.02&&Math.abs(f-h)<.05)return null;}
  // two steep things from both sides must not squeeze anyone through
  const c={x:tmp.x,z:tmp.z};if(push(c,Math.max(f,feet-.2))>.12)return null;p.x=tmp.x;p.z=tmp.z;return f;};
 const ledge=(p,dx,dz,up)=>{for(const d of[.5,.75,1,1.3]){const x=p.x+dx*d,z=p.z+dz*d;const f=floor(x,z,st.y+up);if(f<st.y+.45)continue;const c={x,z};if(push(c,f)>.15||deep(x,z,f)||land(x,z,f)>f+.3)continue;return{x,y:f,z};}return null;};
 const drop=(p,dx,dz,mx=3.4)=>{for(const d of[.6,.9,1.2,1.5]){const x=p.x+dx*d,z=p.z+dz*d,f=floor(x,z,st.y+.3);if(f>st.y-1.2)continue;if(f<st.y-mx)return null;const c={x,z};if(push(c,f)>.15||deep(x,z,f))continue;return{x,y:f,z};}return null;};
 const climb=(p,b,s)=>{st.climb={a:{x:p.x,y:st.y,z:p.z},b,k:0,d:.38+.28*Math.abs(b.y-st.y)};};
 return{st,dyn,floor,land,push,deep,
  // put a person down at or below this height
  place(p,y){const c={x:p.x,z:p.z};let f=floor(c.x,c.z,y+.4);push(c,f);f=floor(c.x,c.z,y+.4);if(deep(c.x,c.z,f)){for(let r=1;r<40;r+=1){let ok=false;for(let a=0;a<12;a++){const x=c.x+Math.cos(a*.5236)*r,z=c.z+Math.sin(a*.5236)*r,g=floor(x,z,y+.4);if(!deep(x,z,g)){c.x=x;c.z=z;f=g;ok=true;break;}}if(ok)break;}}p.x=c.x;p.z=c.z;st.y=f;st.vy=0;st.air=false;st.climb=null;return f;},
  // vx,vz in metres a second
  step(p,vx,vz,dt,jump){
   if(st.climb){const c=st.climb;c.k=Math.min(1,c.k+dt/c.d);const k=c.k,up=c.b.y>c.a.y,h=up?Math.min(1,k*1.5):Math.max(0,k*1.6-.6),m=up?Math.max(0,k*1.7-.7):Math.min(1,k*1.6),s=q=>q*q*(3-2*q);p.x=c.a.x+(c.b.x-c.a.x)*s(m);p.z=c.a.z+(c.b.z-c.a.z)*s(m);st.y=c.a.y+(c.b.y-c.a.y)*s(h);if(k>=1){st.climb=null;st.stuck=0;}return st.y;}
   const sp=Math.hypot(vx,vz);let moved=0;
   if(jump&&!st.air){const dx=sp>.2?vx/sp:0,dz=sp>.2?vz/sp:0;if(sp>.2){const u=ledge(p,dx,dz,2.7)||drop(p,dx,dz);if(u){climb(p,u);return st.y;}}st.air=true;st.vy=4.1;st.y0=st.y;}
   if(sp>.02){let left=sp*dt;const ux=vx/sp,uz=vz/sp;while(left>1e-4){const l=Math.min(.09,left);left-=l;let f=null;for(const a of[0,.5,-.5,1,-1,1.35,-1.35]){const c=Math.cos(a),s=Math.sin(a),k=l*c;f=go(p,(ux*c-uz*s)*k,(ux*s+uz*c)*k,st.y);if(f!==null){moved+=k*c;break;}}if(f===null)break;if(!st.air){st.f=f;st.y=f>st.y?Math.min(f,st.y+Math.max(l*2.6,.02)):Math.max(f,st.y-Math.max(l*2.6,.02));}}
    // walking into something knee- to waist-high: step over it
    if(!st.air&&moved<sp*dt*.35){st.stuck+=dt;if(st.stuck>.22){const u=ledge(p,ux,uz,1.35)||drop(p,ux,uz,2.4);if(u)climb(p,u);st.stuck=0;}}else st.stuck=0;}
   const f=floor(p.x,p.z,st.y+STEP);
   if(st.air){st.vy-=9.81*dt;st.y+=st.vy*dt;
    // an overhang above a jump: slide out from under it instead of putting the head into the rock
    {const c={x:p.x,z:p.z},m=push(c,st.y);if(m>.005&&m<.7){p.x=c.x;p.z=c.z;if(st.vy>0&&m>.05)st.vy*=.6;}}if(st.vy<0&&st.y<=f){st.y=f;st.air=false;st.vy=0;}}
   else{const d=f-st.y;st.y+=d*(1-Math.exp(-dt*14));if(Math.abs(d)<.002)st.y=f;}
   // the eyes never end up inside the cliff, whatever the feet have just done
   {const dx=p.x-RC.x,dz=p.z-RC.z,q=Math.hypot(dx,dz);if(q<170&&!W.onRock(p.x,p.z,st.y+1.2)){const a=W.ang(p.x,p.z),ry=W.rimY(a);let m=0;for(const h of[.8,1.62])if(st.y+h<ry-.9)m=Math.max(m,W.rockR(a,st.y+h));if(q<m+.12&&q>m-1.5){p.x=RC.x+dx/q*(m+.3);p.z=RC.z+dz/q*(m+.3);}}}
   return st.y;}
 };
}
