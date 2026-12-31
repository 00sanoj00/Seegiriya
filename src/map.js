// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// the round map: drawn once from the same ground data the scene is made of, then turned under the arrow
import {HF,RC,POOLS,g2w} from './world.js';
const N=1024,K=N/HF.W,inP=(p,e,n)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>n)!==(p[j][1]>n)&&e<(p[j][0]-p[i][0])*(n-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
export const PIN=[['gate','දොරටුව',...g2w(8,0)],['garden','ජල උද්‍යානය',...g2w(150,0)],['octagon','අටපට්ටම් පොකුණ',-276,70],['boulder','ගල් උයන',-176,-84],['mirror','කැටපත් පවුර',-54,-14],['ladies','ළඳුන්ගේ ගුහාව',-49,-72],['lion','සිංහ පාද',19,84],['palace','මුදුන',-4,-52],['tank','සීගිරි වැව',74,-480]];
export function drawMap(W){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),d=g.createImageData(N,N),q=d.data,G=W.ground;
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=HF.x0+(i+.5)/K,z=HF.z0+(j+.5)/K,k=(Math.min(HF.H-1,z-HF.z0|0)*HF.W+Math.min(HF.W-1,x-HF.x0|0));let col,sh;
  const top=W.onRock(x,z),rd=W.rockD(x,z);
  if(top){const h=W.capY(x,z);sh=(W.capY(x-1.2,z-1.2)-W.capY(x+1.2,z+1.2))*-.16;col=mix([150,112,82],[205,160,118],Math.min(1,Math.max(0,(h-142)/14)));}
  else if(rd<0){const r=Math.hypot(x-RC.x,z-RC.z),a=W.ang(x,z);sh=.35*Math.sin(a*9)*.3+(Math.sin(a+.8)*-.25);col=[116,104,94];}
  else{const h=W.H[k];sh=(W.hf(x+1.5,z+1.5)-W.hf(x-1.5,z-1.5))*.16;const n=Math.sin(x*.9+Math.sin(z*.7)*2)*Math.sin(z*1.1+Math.sin(x*.8)*2);col=[104,112,66];const L=G[k*4+1]/255,F=G[k*4+2]/255,R=G[k*4]/255,P=G[k*4+3]/255;col=mix(col,[128,146,76],L);{const b=.5+.5*Math.sin(x*.31+Math.sin(z*.23)*3)*Math.sin(z*.37+Math.sin(x*.19)*3);col=mix(col,[58+n*13+b*14,88+n*17+b*16,46+n*9+b*6],F);}col=mix(col,[222,184,134],Math.min(1,R*1.25));if(P>.45)col=[62,112,128];
   if(W.edgeAt(x,z)<.35)col=[150,84,58];}
  const s=1+Math.max(-.45,Math.min(.45,sh)),o=(j*N+i)*4;q[o]=col[0]*s;q[o+1]=col[1]*s;q[o+2]=col[2]*s;q[o+3]=255;}
 g.putImageData(d,0,0);
 // stairs and walkways the ground data does not know
 const px=(e,n)=>[(e-HF.x0)*K,(-n-HF.z0)*K];g.lineCap=g.lineJoin='round';const line=(p,w,s)=>{g.lineWidth=w*K;g.strokeStyle=s;g.beginPath();p.forEach((v,i)=>i?g.lineTo(...px(v[0],v[1])):g.moveTo(...px(v[0],v[1])));g.stroke();};
 const D=Math.PI/180,h=(d,y,o)=>{const a=d*D,r=W.rockR(a,y)+o;return[RC.x+Math.sin(a)*r,-RC.z+Math.cos(a)*r];};const up=[W.pathTop];for(let d=245;d>229.6;d-=2)up.push(h(d,62,3.7));for(let d=229.6;d<=250;d+=2)up.push(h(d,75,1.3));for(let d=250;d<=321;d+=2)up.push(h(d,87,1.3));up.push(...W.lionPath,[8,80],[19,78],[19,60],...W.stairs);
 line(up,4.4,'#3a2417');line(up,2.6,'#f0c48e');g.strokeStyle='#2a1a10aa';g.lineWidth=1.6*K;g.beginPath();for(let i=0;i<=180;i++){const a=i/180*Math.PI*2,r=W.rimR(a);const p=px(RC.x+Math.sin(a)*r,-RC.z+Math.cos(a)*r);i?g.lineTo(...p):g.moveTo(...p);}g.stroke();
 return c;}
export function minimap(W,o){
 const img=drawMap(W),el=o.el,cv=el.querySelector('canvas'),g=cv.getContext('2d');let S=0,span=150,lastS=0;const px=(x,z)=>[(x-HF.x0)*K,(z-HF.z0)*K];
 const size=()=>{const s=Math.round(cv.clientWidth*Math.min(2,devicePixelRatio||1));if(s&&s!==S){S=s;cv.width=cv.height=s;}};
 const dot=(c,x,y,r,f,st)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=f;c.fill();if(st){c.lineWidth=r*.38;c.strokeStyle=st;c.stroke();}};
 const big=o.big,bc=big.querySelector('canvas'),bg=bc.getContext('2d');let open=false;
 const st={img,open:v=>{open=v;big.hidden=!v;if(v){const s=Math.round(bc.clientWidth*Math.min(2,devicePixelRatio||1));bc.width=bc.height=s;st.big();}},isOpen:()=>open,
  draw(p,yaw,mode,alt,list){size();if(!S||!cv.clientWidth)return;const want=mode==='walk'?88:Math.max(150,Math.min(620,alt*2.2+90));span+=(want-span)*.12;const h=S/2,m=S/2/span,c=Math.cos(yaw),s=Math.sin(yaw);
   g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,S,S);g.save();g.beginPath();g.arc(h,h,h-S*.012,0,7);g.clip();g.fillStyle='#43653a';g.fillRect(0,0,S,S);g.translate(h,h);g.rotate(yaw);g.scale(m/K,m/K);const[a,b]=px(p.x,p.z);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(img,-a,-b);g.restore();
   const to=(x,z)=>{const dx=(x-p.x)*m,dz=(z-p.z)*m;return[h+dx*c-dz*s,h+dx*s+dz*c];},u=S/168;
   g.save();g.beginPath();g.arc(h,h,h-S*.012,0,7);g.clip();for(const e of list){const q=to(e.x,e.z);dot(g,q[0],q[1],(e.calf?1.9:2.8)*u,'#3b3a3c','#ffd9a8');}g.restore();
   for(const[k,,e,n]of PIN){const q=to(e,-n),dx=q[0]-h,dy=q[1]-h,r=Math.hypot(dx,dy),R=h-9*u,out=r>R;if(out&&mode==='walk'&&r>R*7)continue;const f=out?R/r:1;dot(g,h+dx*f,h+dy*f,(out?1.9:3.4)*u,out?'#e58a4eaa':'#e58a4e',out?null:'#1c120a');}
   // view cone and arrow
   {const gr=g.createRadialGradient(h,h,0,h,h,40*u);gr.addColorStop(0,'#fff6e288');gr.addColorStop(1,'#fff6e200');g.fillStyle=gr;g.beginPath();g.moveTo(h,h);g.arc(h,h,40*u,-Math.PI/2-.62,-Math.PI/2+.62);g.fill();}
   g.beginPath();g.moveTo(h,h-7.5*u);g.lineTo(h+5*u,h+5.5*u);g.lineTo(h,h+2.8*u);g.lineTo(h-5*u,h+5.5*u);g.closePath();g.fillStyle='#fff';g.lineWidth=1.4*u;g.strokeStyle='#17130f';g.stroke();g.fill();
   // north
   {const q=[h+s*(h-10*u),h-c*(h-10*u)];dot(g,q[0],q[1],7.6*u,'#17130f');g.fillStyle='#ffb27a';g.font=`700 ${9.5*u}px "Noto Sans Sinhala",system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('උ',q[0],q[1]+.6*u);}
   if(open){const t=performance.now();if(t-lastS>250){lastS=t;st.big(p,yaw,list);}}},
  big(p,yaw,list){if(p)st.last=[p,yaw,list];[p,yaw,list]=st.last||[];const s=bc.width,k=s/N,u=s/620;bg.drawImage(img,0,0,s,s);if(!p)return;const at=(x,z)=>{const q=px(x,z);return[q[0]*k,q[1]*k];};for(const e of list){const q=at(e.x,e.z);dot(bg,q[0],q[1],(e.calf?2:3)*u,'#3b3a3c','#ffd9a8');}
   const lab=(t,x,y)=>{bg.font=`600 ${12.5*u}px "Noto Sans Sinhala","Iskoola Pota","Nirmala UI",system-ui,sans-serif`;bg.textBaseline='middle';const w=bg.measureText(t).width,r=x+w+16*u>s;bg.textAlign=r?'right':'left';bg.lineWidth=3.4*u;bg.strokeStyle='#17130fdd';bg.lineJoin='round';const X=x+(r?-8:8)*u;bg.strokeText(t,X,y);bg.fillStyle='#fff3e2';bg.fillText(t,X,y);};
   for(const[k_,n,e,m]of PIN){const q=at(e,-m);dot(bg,q[0],q[1],4.4*u,'#e58a4e','#1c120a');lab(n,q[0],q[1]);}{const c=list.filter(e=>!e.bath);if(c.length){const q=at(c.reduce((a,e)=>a+e.x,0)/c.length,c.reduce((a,e)=>a+e.z,0)/c.length);lab('වල් අලි රංචුව',q[0]+10*u,q[1]);}}
   const q=at(Math.max(HF.x0+8,Math.min(HF.x0+HF.W-8,p.x)),Math.max(HF.z0+8,Math.min(HF.z0+HF.H-8,p.z)));bg.save();bg.translate(q[0],q[1]);bg.rotate(-yaw);bg.beginPath();bg.moveTo(0,-11*u);bg.lineTo(7*u,8*u);bg.lineTo(0,4*u);bg.lineTo(-7*u,8*u);bg.closePath();bg.lineWidth=2.4*u;bg.strokeStyle='#17130f';bg.stroke();bg.fillStyle='#fff';bg.fill();bg.restore();}};
 el.onclick=()=>st.open(true);big.querySelector('button').onclick=()=>st.open(false);
 bc.onclick=e=>{const r=bc.getBoundingClientRect(),i=(e.clientX-r.left)/r.width,j=(e.clientY-r.top)/r.height,x=HF.x0+i*HF.W,z=HF.z0+j*HF.H;let bd=1e9,bk=null;for(const[k,,e0,n]of PIN){const d=Math.hypot(e0-x,-n-z);if(d<bd){bd=d;bk=k;}}st.open(false);bd<20*620/r.width*HF.W/1152?o.place(bk):o.walk(x,z);};
 return st;}
