// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// The lion gate, sculpted as distance fields and turned into meshes when the page loads.
import {noise,clamp} from './world.js';
const H=Math.hypot,smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);},smax=(a,b,k)=>-smin(-a,-b,k);
// capsule whose radius changes along its length
const cone=(x,y,z,a,b,r0,r1)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return H(px-bx*h,py-by*h,pz-bz*h)-(r0+(r1-r0)*h);};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=H(a,b,d);return(k-1)*Math.min(...r)*(.55+.45*k);};
// surface nets on a sparse grid
export function polygonise(f,lo,hi,h){
 const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),B=6,G=new Float32Array(n[0]*n[1]*n[2]).fill(NaN),id=new Int32Array(G.length).fill(-1),sx=n[0],sxy=n[0]*n[1];const P=[],N=[],I=[],act=[];
 const at=(i,j,k)=>{const o=k*sxy+j*sx+i;let v=G[o];if(v!==v)v=G[o]=f(lo[0]+i*h,lo[1]+j*h,lo[2]+k*h);return v;};
 for(let c=0;c<n[2]-1;c+=B)for(let b=0;b<n[1]-1;b+=B)for(let a=0;a<n[0]-1;a+=B){if(Math.abs(f(lo[0]+(a+B/2)*h,lo[1]+(b+B/2)*h,lo[2]+(c+B/2)*h))>B*h*1.35)continue;
  for(let k=c;k<Math.min(c+B,n[2]-1);k++)for(let j=b;j<Math.min(b+B,n[1]-1);j++)for(let i=a;i<Math.min(a+B,n[0]-1);i++){let m=0;const v=[];for(let q=0;q<8;q++){const w=at(i+(q&1),j+(q>>1&1),k+(q>>2));v.push(w);if(w<0)m|=1<<q;}if(!m||m===255)continue;let X=0,Y=0,Z=0,c2=0;for(let q=0;q<8;q++)for(const e of[1,2,4]){if(q&e)continue;const r=q|e;if((v[q]<0)===(v[r]<0))continue;const t=v[q]/(v[q]-v[r]);X+=(q&1)+(e===1?t:0);Y+=(q>>1&1)+(e===2?t:0);Z+=(q>>2)+(e===4?t:0);c2++;}
   let x=lo[0]+(i+X/c2)*h,y=lo[1]+(j+Y/c2)*h,z=lo[2]+(k+Z/c2)*h;const e=h*.35,d=f(x,y,z);let gx=f(x+e,y,z)-d,gy=f(x,y+e,z)-d,gz=f(x,y,z+e)-d;const l=H(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const s=clamp(d*e/l,-h*.4,h*.4);id[k*sxy+j*sx+i]=P.length/3;P.push(x-gx*s,y-gy*s,z-gz*s);N.push(gx,gy,gz);act.push(i,j,k);}}
 for(let q=0;q<act.length;q+=3){const i=act[q],j=act[q+1],k=act[q+2],o=k*sxy+j*sx+i,s=G[o]<0;const face=(d,a,b)=>{if((G[o+d]<0)===s)return;const A=id[o],Bv=id[o-a],C=id[o-a-b],D=id[o-b];if(A<0||Bv<0||C<0||D<0)return;s?I.push(A,Bv,C,A,C,D):I.push(A,C,Bv,A,D,C);};if(j&&k)face(1,sx,sxy);if(i&&k)face(sx,sxy,1);if(i&&j)face(sxy,1,sx);}
 return{P,N,I};
}
// one paw: x across, y up, z towards the toes. Toes, sheaths with a double lip, claws, dew claw.
const TOES=[[-1.24,1.98,.95],[.02,2.32,1],[1.27,2.0,.96]];
export const LIME=(x,y,z)=>y-3.12-.4*noise(x*1.4,y*1.4,z*1.4)-Math.max(0,z+1.05)*1.6;
export function pawSD(x,y,z){
 if(y>5||z>4.6)return Math.max(y-4.6,z-3.9);
 let d=ell(x,y,z,[0,1.55,-1.25],[1.82,2.02,1.75]),toes=9,ext=9;
 for(const[tx,tz,s]of TOES){let t=cone(x,y,z,[tx*.48,2.72,-1.15],[tx*.8,2.02,.1],.8,.68*s);t=smin(t,cone(x,y,z,[tx*.8,2.02,.1],[tx*.97,1.1,1.25],.68*s,.58*s),.22);t=smin(t,cone(x,y,z,[tx*.97,1.1,1.25],[tx*1.02,.5,tz+.3],.58*s,.555*s),.2);
  // the sheath stops in an arch with a double lip; the claw slides out of it and curves to the ground
  const pl=(z-tz)*.985+(y-.55)*.17,cut=smax(t,pl,.04),lip=Math.max(Math.abs(pl+.07)-.07,t-.095),lip2=Math.max(Math.abs(pl+.25)-.04,t-.03);
  toes=smin(toes,cut,.1);ext=Math.min(ext,lip,lip2);
  const cy=y*.86,cx=(x-tx*1.02)*(1.05+.62*Math.max(0,.55-y)),cl=smin(cone(cx,cy,z,[0,.42,tz-.3],[0,.37,tz+.18],.485*s,.42*s),cone(cx,cy,z,[0,.37,tz+.18],[0,.04,tz+.72],.42*s,.13),.14);ext=Math.min(ext,cl);}
 d=smin(d,toes,.42);d=smin(d,ext,.03);
 const dew=smin(cone(x,y,z,[1.55,1.25,-1.2],[1.98,.55,-.45],.42,.27),cone(x,y,z,[1.98,.5,-.45],[1.99,.08,.12],.2,.03),.05);d=smin(d,dew,.12);
 const top=ell(x,y,z,[-.15,3.5,-1.62],[1.05,.95,.74])+.13*noise(x*1.9,y*1.9,z*1.9)+.03*noise(x*5,y*5,z*5);d=smin(d,top,.16);
 // worn plaster: long shallow dents and small chips
 return Math.max(d,-y-.08)+.05*noise(x*.9,y*.9,z*.9)+.016*noise(x*3.7,y*3.7+3,z*3.7);
}
// brick mass behind the paws, the two stair piers and the block against the rock; origin at the stair foot line
export function gateSD(x,y,z){
 const a=Math.abs(x),w=.3*noise(x*.35,y*.35,z*.35)+.1*noise(x*1.3,y*1.3,z*1.3);
 // two broad rounded shoulders that the paws grow out of
 const bt=y*.16;let d=(H((a-5.2)/(6.3-bt),(z+1.7)/(6.3-bt*1.4))-1)*4.8;const top=7.5-.36*Math.max(0,a-2.4)-.2*Math.max(0,z+2)*1.1+w*.9;d=smax(d,(y-top)*.9,1.3);
 // tall walls either side of the stair with round noses
 const pr=.88-y*.02,pz=z-5.5+y*.07,q=pz>0?H(a-2.0,pz):Math.max(Math.abs(a-2.0),pz-1);let p=q-pr;p=smax(p,(y-6.0-.34*Math.max(0,3.5-z)*.55-w*.35)*.95,.22);d=smin(d,p,.10);
 const b=smax(H(x/5.6,(z+5.2)/5.2)*5.2-5.2+y*.08,y-9.7-w,.7);d=smin(d,b,.4);
 // stair passage
 d=smax(d,-(Math.max(a-1.14,-(z+2.1),.35-y)),.05);
 return d+w*.10+.016*noise(x*3.1,y*9,z*3.1);
}
