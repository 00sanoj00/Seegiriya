// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// the wild elephants that come down to the tank: one skinned-by-formula model, many animals
import * as T from 'three';
import {ELE} from './ele_data.js';
import {rng,POOLS} from './world.js';
const bin=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
const pic=async s=>{const i=new Image();i.src='data:image/webp;base64,'+s;await i.decode();return i;};
export const HERD={e:98,n:-331,a:58,b:31};
export function eleGeometry(N){const g=new T.InstancedBufferGeometry(),a=(k,arr,n,nm)=>g.setAttribute(k,new T.BufferAttribute(arr,n,nm));const w=new Uint8Array(bin(ELE.w)),n=w.length/6,A=new Uint8Array(n*4),L=new Float32Array(n*2);for(let i=0;i<n;i++){for(let k=0;k<4;k++)A[i*4+k]=w[i*6+k];L[i*2]=w[i*6+4]/255;L[i*2+1]=w[i*6+5];}
 a('position',Float32Array.from(new Int16Array(bin(ELE.p)),v=>v/32767*3.2),3);a('normal',Float32Array.from(new Int8Array(bin(ELE.n)),v=>v/127),3);a('uv',Float32Array.from(new Uint16Array(bin(ELE.u)),v=>v/65535),2);a('aW',A,4,true);a('aG',L,2);g.setIndex(new T.BufferAttribute(new Uint16Array(bin(ELE.i)),1));
 for(const k of['iA','iB','iC','iD']){const b=new T.InstancedBufferAttribute(new Float32Array(N*4),4);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);}g.instanceCount=N;return g;}
export async function eleTextures(){const[c,a,m]=await Promise.all([pic(ELE.c),pic(ELE.a),pic(ELE.m)]);const S=1024,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0,S,S);const d=x.getImageData(0,0,S,S);x.drawImage(a,0,0,S,S);const e=x.getImageData(0,0,S,S).data;for(let i=0;i<e.length;i+=4)d.data[i+3]=e[i];
 const f=(t,srgb)=>{t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;};
 return[f(new T.DataTexture(new Uint8Array(d.data.buffer),S,S,T.RGBAFormat),true),f(new T.Texture(m),false)];}
// who is in the family: [scale, calf]
const KIN=[[.93,0],[.80,0],[.77,0],[.74,0],[.83,0],[.43,1],[.36,1],[.52,.8],[.70,0],[.79,0],[.40,1]];
export const NE=KIN.length;
export function herd(W,cells,geo){
 const r=rng(41),R=(a,b)=>a+(b-a)*r(),tr=[];for(const c of cells)for(let i=0;i<c.a.length;i+=8){const x=c.a[i],z=c.a[i+2];if(Math.abs(x-HERD.e)<110&&Math.abs(z+HERD.n)<90&&(c.a[i+5]<5||c.a[i+5]===5&&c.a[i+3]>.55))tr.push(x,z,c.a[i+5]===5?1.2:1.6);}
 const WL=.9; // level of the tank
 const free=(x,z,q)=>{for(let i=0;i<tr.length;i+=3)if(Math.hypot(x-tr[i],z-tr[i+1])<tr[i+2]+q)return false;return true;};
 const inside=(x,z,k=1)=>((x-HERD.e)/HERD.a/k)**2+((-z-HERD.n)/HERD.b/k)**2<1;
 const clear=(x0,z0,x1,z1,q)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.2);for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;if(!free(x,z,q)||W.hf(x,z)<WL+.25)return false;}return true;};
 const spot=(x,z,d)=>{for(let i=0;i<60;i++){const X=x+R(-d,d),Z=z+R(-d,d);if(inside(X,Z)&&free(X,Z,1.6)&&W.hf(X,Z)>WL+.4)return[X,Z];}return null;};
 const L=[];
 // two that would rather stand in the water
 const bath=[];{const p=POOLS.find(q=>q.name==='tank').p,wet=(e,n)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>n)!==(p[j][1]>n)&&e<(p[j][0]-p[i][0])*(n-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};let e=80,n=-372;for(let i=0;i<120&&!(wet(e,n+4)&&W.hf(e,-n)<WL-.75);i++)n-=.5;bath.push([e,-n],[e+5.2,-n+1.1]);}
 KIN.forEach(([s,calf],i)=>{const b=i>=9;const c=b?bath[i-9]:spot(HERD.e+(i%3-1)*13,-HERD.n+((i/3|0)-1)*10,9)||[HERD.e+i*4,-HERD.n];const mom=calf&&!b?L[[1,2,4][i-5]]:null;const q=mom&&spot(mom.x,mom.z,4)||c;
  L.push({x:q[0],z:q[1],s,calf,h:R(-3.14,3.14),v:0,cyc:r(),bath:b,mom,t:R(2,20),go:null,seed:R(0,60),flare:0,hy:0,hp:0,graze:1,tint:r(),y:b?Math.max(W.hf(q[0],q[1]),WL-1.2*s):W.hf(q[0],q[1]),p:0,cry:0,th:0});});
 const at=k=>geo.attributes[k].array;
 const api={list:L,cry:null,
  center(){let x=0,z=0,n=0;for(const e of L)if(!e.bath){x+=e.x;z+=e.z;n++;}return[x/n,z/n];},
  update(dt,cx,cy,cz,walk,time){
   const A=at('iA'),B=at('iB'),C=at('iC'),D=at('iD');
   L.forEach((e,i)=>{
    const dx=cx-e.x,dz=cz-e.z,pd=Math.hypot(dx,dz),near=pd<15&&Math.abs(cy-e.y)<6;
    // decide
    e.t-=dt;if(!e.bath){if(!e.go&&(e.t<0||near&&pd<6.5&&walk)){let g=null;for(let k=0;k<14&&!g;k++){const c=e.mom?spot(e.mom.x,e.mom.z,3.6):near&&walk?spot(e.x-dx/pd*10,e.z-dz/pd*10,7):spot(e.x,e.z,20);if(c&&clear(e.x,e.z,c[0],c[1],e.s*.8)&&L.every(o=>o===e||Math.hypot(o.x-c[0],o.z-c[1])>(e.s+o.s)*1.9))g=c;}if(g)e.go=g;e.t=e.go?40:R(2,6);}
     if(e.mom&&!e.go&&Math.hypot(e.mom.x-e.x,e.mom.z-e.z)>6)e.t=Math.min(e.t,.5);}
    let want=0,turn=0;if(e.go){const gx=e.go[0]-e.x,gz=e.go[1]-e.z,d=Math.hypot(gx,gz);let a=Math.atan2(gx,gz)-e.h;a=((a+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;turn=Math.max(-.42,Math.min(.42,a*1.3));want=(e.calf?.95:.82)*Math.max(.25,1-Math.abs(a)*.8);if(near&&walk&&pd<9)want*=1.5;
     for(const o of L)if(o!==e){const ox=o.x-e.x,oz=o.z-e.z,q=Math.hypot(ox,oz),m=(e.s+o.s)*1.75;if(q<m+1.5&&(ox*Math.sin(e.h)+oz*Math.cos(e.h))>0){const sd=ox*Math.cos(e.h)-oz*Math.sin(e.h);turn+=(sd>0?-1:1)*.35;if(q<m)want*=.25;}}
     if(d<1.1||e.t<0){e.go=null;e.t=R(14,46);if(e.calf)e.t*=.45;}}
    e.v+=(want-e.v)*(1-Math.exp(-dt*1.6));e.h+=turn*dt*Math.min(1,.25+e.v*1.4);const st=e.v*dt;e.x+=Math.sin(e.h)*st;e.z+=Math.cos(e.h)*st;e.cyc=(e.cyc+st/(1.474*e.s))%1;
    const w=Math.min(1,e.v/.45);
    const f=1.55*e.s,b=-1.75*e.s,s=Math.sin(e.h),c=Math.cos(e.h),yf=W.hf(e.x+s*.05*e.s,e.z+c*.05*e.s),yb=W.hf(e.x+s*b,e.z+c*b);const y=yf,p=Math.atan2(yf-yb,-b+.05*e.s);
    const k=1-Math.exp(-dt*6);e.y+=((e.bath?Math.max(y,WL-1.2*e.s):y)-e.y)*k;e.p+=(p-e.p)*k;
    const gr=e.bath||w>.3?0:1;e.graze+=(gr-e.graze)*(1-Math.exp(-dt*.9));
    let ha=Math.sin(time*.23+e.seed)*.22*(1-e.graze*.5);if(near){let a=Math.atan2(dx,dz)-e.h;a=((a+Math.PI)%6.2832+6.2832)%6.2832-Math.PI;ha=Math.max(-.62,Math.min(.62,a));}
    e.hy+=(ha-e.hy)*(1-Math.exp(-dt*1.4));const alert=near?Math.min(1,(15-pd)/6):0;e.flare+=(alert-e.flare)*(1-Math.exp(-dt*2.2));
    const hp=near?-.10:e.graze*(.10+.05*Math.sin(time*.31+e.seed))+w*.05*Math.sin(e.cyc*12.566);e.hp+=(hp-e.hp)*(1-Math.exp(-dt*1.8));
    if(e.cry>0)e.cry-=dt;if(near&&walk&&pd<8&&!e.calf&&e.cry<=0){e.cry=22;e.th=1.7;api.cry&&api.cry(pd,e.calf?1.5:1,e);}e.th=Math.max(0,e.th-dt);
    const o=i*4;A[o]=e.x;A[o+1]=e.y;A[o+2]=e.z;A[o+3]=e.s;B[o]=e.h;B[o+1]=e.cyc;B[o+2]=w;B[o+3]=e.p;C[o]=e.seed;C[o+1]=e.flare;C[o+2]=e.hy;C[o+3]=e.graze*(1-alert);D[o]=e.hp-(e.th>0?.22*Math.sin(Math.min(1,e.th)*1.57):0);D[o+1]=e.tint;D[o+2]=e.calf;D[o+3]=Math.min(1,e.th*1.2)+(e.bath?.55+.45*Math.sin(time*.5+e.seed):0);
   });for(const k of['iA','iB','iC','iD'])geo.attributes[k].needsUpdate=true;}};
 return api;
}
