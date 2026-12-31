// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// Trees and bushes grown with EZ-Tree (MIT License, Copyright (c) 2024 Daniel Greenheck, github.com/dgreenheck/ez-tree, see ez/LICENSE).
// Only its branching is used: the boughs are meshed here, and they get the same leaves, light and distance models as the scanned trees.
import * as T from 'three';
import {Tree} from './ez/tree.js';
import {noise,rng} from './world.js';
function skeleton(o){const t=new Tree();t.options.copy({seed:o.seed,type:'deciduous',branch:o.branch,leaves:{...o.leaves,size:1,sizeVariance:0}});t.createGeometry({sectionStride:99,segmentFactor:.1,leafStride:1e9});return t.skeleton;}
// buttress roots: how far the foot of a trunk reaches out, by direction
export const roots=(seed,n)=>{const r=rng(seed),L=[...Array(n)].map((_,i)=>[(i+r()*.7)/n*6.2832,.55+.75*r(),.20+.16*r()]);return a=>{let m=0;for(const[c,h,w]of L){let d=Math.abs(a-c)%6.2832;if(d>3.1416)d=6.2832-d;m=Math.max(m,h*Math.exp(-d*d/(w*w)));}return m;};};
// a round, slightly lumpy bough through the given points, rings turned as little as possible
function limb(out,S,seg,foot){const n=S.length,P=S.map(s=>s.origin),o0=out.P.length/3;let nx=new T.Vector3(1,0,.13);
 for(let i=0;i<n;i++){const t=P[Math.min(n-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize();nx.addScaledVector(t,-nx.dot(t)).normalize();const bn=t.clone().cross(nx),r=S[i].radius;
  for(let j=0;j<=seg;j++){const a=j%seg/seg*6.2832,c=Math.cos(a),s=Math.sin(a),dx=nx.x*c+bn.x*s,dy=nx.y*c+bn.y*s,dz=nx.z*c+bn.z*s;let R=r*(1+(seg>6?.16*noise(P[i].x*1.3+c*1.1,P[i].y*.9,P[i].z*1.3+s*1.1+7):0)),y=0;
   if(foot){const h=Math.max(0,P[i].y+.1),f=foot(a);R+=r*(.42*Math.exp(-h/.5)+2.1*f*Math.exp(-h/.30)+.55*f*Math.exp(-h/1.1));}
   out.P.push(P[i].x+dx*R,P[i].y+dy*R+y,P[i].z+dz*R);const u=foot?.9*Math.exp(-Math.max(0,P[i].y)/.35):0,l=Math.hypot(dx,dy+u,dz);out.N.push(dx/l,(dy+u)/l,dz/l);out.U.push(j/seg,i);}}
 for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=o0+i*(seg+1)+j,b=a+1,c=a+seg+1;out.I.push(a,c,b,b,c,c+1);}}
const fine=(S,k)=>{const cr=new T.CatmullRomCurve3(S.map(s=>s.origin.clone()),false,'centripetal'),n=(S.length-1)*k,o=[];for(let i=0;i<=n;i++){const u=i/k,a=Math.min(S.length-2,u|0),f=u-a;o.push({origin:cr.getPoint(i/n),radius:S[a].radius*(1-f)+S[a+1].radius*f});}return o;};
const uneven=(p,s)=>{const a=Math.atan2(p.z,p.x),q=Math.min(1,Math.hypot(p.x,p.y,p.z)/.7),w=.98+.30*Math.sin(a*2+s)+.20*Math.sin(a*3+s*2.7)+.13*Math.sin(a*5+s*1.3),h=.92+.24*Math.sin(a+s*3.1)+.17*Math.sin(a*4+s*.7);p.x*=1+(w*1.08-1)*q;p.z*=1+(w*1.08-1)*q;p.y*=1+(h-1)*q;};
function build(o){const sk=skeleton(o);if(o.odd){const seen=new Set();for(const b of sk.branches)for(const s of b.sections)if(!seen.has(s.origin)){seen.add(s.origin);uneven(s.origin,o.odd);}for(const l of sk.leaves)if(!seen.has(l.origin)){seen.add(l.origin);uneven(l.origin,o.odd);}}const out={P:[],N:[],U:[],I:[],l:6},cards=[],r=rng(o.seed+5),B=sk.branches;let first=true;
 for(const b of B){const q=b.baseRadius,S=fine(b.sections,q>.1?3:q>.03?2:1);if(first&&o.foot){const top=S.slice(1),a=S[0],z=S[1],E=[-.55,-.22,0,.10,.22,.38,.58,.85,1.2].filter(h=>h<z.origin.y-.1).map(h=>({origin:new T.Vector3().lerpVectors(a.origin,z.origin,Math.max(0,h)/z.origin.y).setY(h),radius:a.radius}));limb(out,[...E,...top],o.seg||16,roots(o.seed,o.foot));}
  else{const s0=S[0].radius;S.forEach((s,i)=>{s.radius*=1+.5*Math.exp(-i*1.4);});if(o.sink&&S[0].origin.y<.3)S.unshift({origin:S[0].origin.clone().setY(-.4),radius:s0*1.7});if(q>=(o.min||0))limb(out,S,q>.12?10:q>.05?7:q>.02?5:4);}first=false;}
 for(const l of sk.leaves)cards.push(l.origin.x,l.origin.y,l.origin.z,1+r()*.8);
 // bushes carry leaves right down their stems
 if(o.low)for(const b of B)for(let k=0;k<o.low;k++){const S=b.sections,i=(r()*(S.length-1))|0,p=S[i].origin.clone().lerp(S[i+1].origin,r());if(p.y<.12)continue;cards.push(p.x+(r()-.5)*.35,p.y+(r()-.3)*.25,p.z+(r()-.5)*.35,.8+r()*.6);}
 let H=0,cx=0,cy=0,cz=0,n=cards.length/4;for(let i=0;i<cards.length;i+=4){cx+=cards[i]/n;cy+=cards[i+1]/n;cz+=cards[i+2]/n;H=Math.max(H,cards[i+1]);}
 return{H,c:[cx,cy,cz],cell:o.cell,th:o.th,parts:[out],cards:new Float32Array(cards)};}
// a tangle that roots in a crack or on a rim: a leafy head, and long stems that arch out and hang down the face. +x points away from the wall
function drape(seed){const r=rng(seed),R=()=>r()*2-1,out={P:[],N:[],U:[],I:[],l:6},cards=[],V=(x,y,z)=>new T.Vector3(x,y,z),card=(p,j,k)=>{for(let i=0;i<k;i++)cards.push(p.x+R()*j,p.y+R()*j,p.z+R()*j,.8+r()*.8);};
 for(let i=0;i<19;i++){const z=R()*1.15,len=1.0+2.5*r()**1.3*(1-.35*Math.abs(z)),d=V(.75+.3*r(),.55+.5*r(),R()*.5).normalize(),p=V(-.35,-.12+.15*r(),z*.8),S=[{origin:p.clone(),radius:.009+.008*r()}];const st=.17,n=Math.round((len+.7)/st);for(let k=0;k<n;k++){d.y-=.30;d.x*=.86;d.z+=R()*.16;if(p.x>.55)d.x-=.12;d.normalize();p.addScaledVector(d,st);S.push({origin:p.clone(),radius:Math.max(.0025,S[0].radius*(1-k/n))});if(k>1)card(p,.13,k<5?3:2);}limb(out,S,4);}
 for(let i=0;i<11;i++){const p=V(-.3+.2*r(),-.1,R()*.95),d=V(.35+R()*.5,1,R()*.6).normalize(),S=[{origin:p.clone(),radius:.009}],n=3+(r()*4|0);for(let k=0;k<n;k++){d.x+=R()*.2;d.z+=R()*.25;d.normalize();p.addScaledVector(d,.16);S.push({origin:p.clone(),radius:.009*(1-.8*(k+1)/n)});card(p,.14,3);}limb(out,S,4);}
 let cx=0,cy=0,cz=0,n=cards.length/4;for(let i=0;i<cards.length;i+=4){cx+=cards[i]/n;cy+=cards[i+1]/n;cz+=cards[i+2]/n;}
 return{H:.8,c:[cx-.35,cy,cz],cy:-1.05,cell:.27,th:.10,parts:[out],cards:new Float32Array(cards)};}
const lv=(...a)=>Object.fromEntries(a.map((v,i)=>[i,v])),l1=(...a)=>Object.fromEntries(a.map((v,i)=>[i+1,v]));
export const GROWN=()=>[
 // palu and weera: a stout trunk with buttressed foot and a wide, layered crown
 build({seed:1811,foot:6,seg:18,cell:.80,th:.23,min:.012,branch:{levels:3,angle:l1(52,50,46),children:lv(7,5,4),force:{direction:{x:0,y:1,z:0},strength:.0035},gnarliness:lv(.045,.075,.075,.05),length:lv(6.9,5.6,3.0,1.35),radius:lv(.37,.60,.58,.62),sections:lv(9,8,6,3),segments:lv(8,6,4,3),start:l1(.48,.30,.20),taper:lv(.42,.62,.66,.7),twist:lv(.05,.06,0,0)},leaves:{count:3,start:.3,angle:40}}),
 // a bush: a dozen stems that rise from one root and fork twice
 build({seed:4207,odd:1.9,sink:1,cell:.34,th:.10,low:9,min:.004,branch:{levels:2,angle:l1(38,42,30),children:lv(13,5,2),force:{direction:{x:0,y:1,z:0},strength:.0006},gnarliness:lv(.02,.030,.035,.05),length:lv(.16,1.75,.85,.4),radius:lv(.050,.62,.62,.6),sections:lv(2,6,4,3),segments:lv(4,4,3,3),start:l1(.05,.28,.2),taper:lv(.2,.62,.7,.7),twist:lv(0,0,0,0)},leaves:{count:4,start:.2,angle:45}}),
 drape(733)];
