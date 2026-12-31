// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// iron stairs as they stand at Sigiriya: bolted channels, tread plates, galvanised scaffold pipes with clamps, twisted bars, wire mesh
// aU for metal: metres along, metres across, a number of its own, kind (3: 0 plain 1 bolted web 2 twisted bar; 4: 0 pipe 1 hand rail 2 clamp)
export const M_IRON=3,M_ZINC=4,M_TREAD=11,M_MESH=12,M_RIB=13,M_SLAB=15;
export function ironwork(B){
 const{P,N,M,I,UU,FH,pad,mesh}=B;let sd=.137;const seed=()=>sd=(sd*7.31+.217)%1;
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
 const vt=(p,n,m,u)=>{const o=P.length/3;P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);M.push(m);UU.push(...u);FH.push(5);return o;};
 // flat piece a b c d with its own texture coordinates; h is roughly the side it faces
 const face=(p,uv,m,s,k,h,J=I)=>{pad();let n=nrm(cross(sub(p[1],p[0]),sub(p[3],p[0])));if(h&&dot(n,h)<0)n=n.map(v=>-v);const o=P.length/3;for(let i=0;i<4;i++)vt(p[i],n,m,[uv[i][0],uv[i][1],s,k]);J.push(o,o+1,o+2,o,o+2,o+3);};
 // box from a corner frame: origin o, edges x (length L), y (height H), z (depth D); u runs along x
 const box=(o,x,y,z,L,H,D,m,k=0,s=seed(),top=m,u0=0)=>{const c=(i,j,l)=>add(add(add(o,x,i*L),y,j*H),z,l*D),a=u0,b=u0+L;
  const g=v=>v.map(q=>-q);face([c(0,1,0),c(1,1,0),c(1,1,1),c(0,1,1)],[[a,0],[b,0],[b,D],[a,D]],top,s,k,y);face([c(0,0,0),c(1,0,0),c(1,0,1),c(0,0,1)],[[a,0],[b,0],[b,D],[a,D]],m,s,0,g(y));
  face([c(0,0,0),c(1,0,0),c(1,1,0),c(0,1,0)],[[a,0],[b,0],[b,H],[a,H]],m,s,k,g(z));face([c(0,0,1),c(1,0,1),c(1,1,1),c(0,1,1)],[[a,0],[b,0],[b,H],[a,H]],m,s,k,z);
  face([c(0,0,0),c(0,0,1),c(0,1,1),c(0,1,0)],[[0,0],[D,0],[D,H],[0,H]],m,s,0,g(x));face([c(1,0,0),c(1,0,1),c(1,1,1),c(1,1,0)],[[0,0],[D,0],[D,H],[0,H]],m,s,0,x);};
 // round bar through points, mitred at the bends
 const tube=(pt,r,m,o={})=>{pad();const g=o.seg||8,k=o.kind||0,s=o.seed??seed(),n=pt.length;let x=null,len=0;const st=P.length/3,T=[];for(let i=0;i<n;i++){const a=nrm(sub(pt[Math.min(n-1,i+1)],pt[Math.max(0,i-1)]));T.push(a);}
  for(let i=0;i<n;i++){const t=T[i];if(!x){x=Math.abs(t[1])<.9?[0,1,0]:[1,0,0];}x=nrm(add(x,t,-dot(x,t)));const y=cross(t,x);if(i)len+=Math.hypot(...sub(pt[i],pt[i-1]));let q=1;if(i&&i<n-1){const a=nrm(sub(pt[i],pt[i-1]));q=1/Math.max(.5,dot(a,t));}
   for(let j=0;j<=g;j++){const a=j/g*6.28318,c=Math.cos(a),e=Math.sin(a),d=[x[0]*c+y[0]*e,x[1]*c+y[1]*e,x[2]*c+y[2]*e];vt(add(pt[i],d,r*q),d,m,[len,a*r,s,k]);}}
  for(let i=0;i<n-1;i++)for(let j=0;j<g;j++){const a=st+i*(g+1)+j,b=a+1,c=a+g+1;I.push(a,c,b,b,c,c+1);}
  if(o.cap!==false)for(const i of[0,n-1]){const e=i?1:-1,t=T[i].map(v=>v*e),b=vt(pt[i],t,m,[len*!!i,0,s,k]),f=P.length/3;for(let j=0;j<=g;j++){const q=(st+i*(g+1)+j)*3;vt([P[q],P[q+1],P[q+2]],t,m,[len*!!i,j/g*6.28*r,s,k]);}for(let j=0;j<g;j++)I.push(b,f+j,f+j+1);}};
 // scaffold clamp around a pipe at p, axis t, with its bolt towards q
 const clamp_=(p,t,q,r=.03)=>{tube([add(p,t,-.036),add(p,t,.036)],r*1.42,M_ZINC,{kind:2,seg:10});const z=nrm(cross(t,q));tube([add(add(p,q,r*1.7),z,-.034),add(add(p,q,r*1.7),z,.040)],.011,M_ZINC,{kind:2,seg:6});};
 // C channel from a to b: the web stands up, flanges point to `out`
 const chan=(a,b,out,h,f,m=M_IRON,k=1,u0=0)=>{const d=sub(b,a),L=Math.hypot(...d),x=nrm(d),z=nrm(add(out,x,-dot(out,x))),y=nrm(cross(z,x)),Y=y[1]<0?y.map(v=>-v):y,s=seed(),o=add(a,Y,-h);box(o,x,Y,z,L,h,.011,m,k,s,m,u0);box(o,x,Y,z,L,.012,f,m,0,s,m,u0);box(add(o,Y,h-.012),x,Y,z,L,.012,f,m,0,s,m,u0);};
 // a tread between two ground points: folded plate with a lip front and back
 const tread=(a,b,w,y,m=M_TREAD)=>{const d=[b[0]-a[0],0,b[2]-a[2]],L=Math.hypot(...d),z=nrm(d),x=[-z[2],0,z[0]],s=seed(),nose=.022,o=[a[0]-x[0]*w/2-z[0]*nose,y,a[2]-x[2]*w/2-z[2]*nose],D=L+nose+.004;
  const c=(i,j,h)=>add(add([o[0],y+h,o[2]],x,i*w),z,j*D),r=.007;// top, rolled edge, front lip, back lip, underside
  face([add(c(0,0,0),z,r),c(0,1,0),c(1,1,0),add(c(1,0,0),z,r)],[[0,r],[0,D],[w,D],[w,r]],m,s,D,[0,1,0]);
  face([c(0,0,-r),add(c(0,0,0),z,r),add(c(1,0,0),z,r),c(1,0,-r)],[[0,0],[0,r],[w,r],[w,0]],m,s,D,[-z[0],1,-z[2]]);
  box(add(c(0,0,-.045),z,0),x,[0,1,0],z,w,.045-r,.005,M_IRON,0,s);box(add(c(0,1,-.045),z,-.005),x,[0,1,0],z,w,.044,.005,M_IRON,0,s);face([c(0,0,-.006),c(1,0,-.006),c(1,1,-.006),c(0,1,-.006)],[[0,0],[w,0],[w,D],[0,D]],M_IRON,s,0,[0,-1,0]);};
 // wire mesh panel, drawn as a sheet with holes; it casts no shadow of its own
 const wire=(a,b,c,d,L0,L1,H)=>face([a,b,c,d],[[L0,0],[L1,0],[L1,H],[L0,H]],M_MESH,seed(),H,null,mesh);
 const plate=(p,n,r=.085)=>{const x=nrm(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)),y=cross(n,x);box(add(add(add(p,x,-r),y,-r),n,-.006),x,y,n,2*r,2*r,.014,M_IRON,1);};
 return{tube,clamp:clamp_,chan,tread,wire,plate,box,face,seed,sub,add,nrm,cross,dot};
}
// steps of cut stone: every step is laid from a few slabs, each worn, chipped and tilted in its own way
// aU for slabs: along the step, over the edge, a number of its own, how open the spot is; aF: distance from the middle of the stair
export function masons({P,N,M,I,UU,FH,pad,noise,rnd}){
 // centre e,n of the tread, across (px,pn), up the stair (tx,tn), width, depth, top, foot of the riser, foot of the stone
 return(X,Z,px,pn,tx,tn,w,D,y,yr,yb)=>{const k=Math.max(1,Math.round(w/(.75+rnd()*.55))),cut=[0];for(let i=1;i<k;i++)cut.push(i/k+(rnd()-.5)*.36/k);cut.push(1);
  for(let q=0;q<k;q++){pad();const u0=(cut[q]-.5)*w+(q?.004+rnd()*.006:0),u1=(cut[q+1]-.5)*w-(q<k-1?.004+rnd()*.006:0),bw=u1-u0,sd=rnd(),ti=(rnd()-.5)*.022,tj=(rnd()-.5)*.014,dy=(rnd()-.6)*.012,fw=(rnd()-.5)*.022,ch=.011+rnd()*.012,nx=Math.max(3,Math.round(bw/.17));
   const cols=[[u0,1],[u0+.001,0],[u0+ch,0]];for(let i=1;i<nx;i++)cols.push([u0+ch+(bw-2*ch)*i/nx,0]);cols.push([u1-ch,0],[u1-.001,0],[u1,1]);const C=cols.length,h=y-yr;
   // rows: foot, riser, chamfer, tread
   const rows=[[0,yb-y,.25],[0,-h*.98,.42],[0,-h*.62,.85],[0,-ch*2.4,1],[0,-ch,1],[ch*.45,-ch*.38,1],[ch*1.25,0,1],[D*.22,0,1],[D*.5,0,.97],[D*.76,0,.78],[D*.93,0,.45],[D+.02,0,.30]],K=rows.length,o=P.length/3,Q=[];
   for(let i=0;i<C;i++){const[u,sk]=cols[i],side=i<2||i>C-3;for(let j=0;j<K;j++){let[d,v,ao]=rows[j];const e0=X+px*u,n0=Z+pn*u,chip=j>2&&j<8?Math.max(0,noise(e0*5.1,y*3.1,n0*5.1)-.28)*.10+Math.max(0,noise(e0*13,y*7,n0*13)-.25)*.03:0;
     if(j>=3&&j<=5){v-=chip*(j===5?.8:.5);d+=chip*(j===4?.55:j===5?.9:.2);}if(j===6)d+=chip*1.2;
     let Y=y+v+dy+(j>4?ti*(u/w)*2+tj*(d/D-.5)*2:0);if(j>5)Y-=.016*Math.exp(-(u*u)/(.16*w*w*.42))*(1-.5*d/D)+.006*(noise(e0*2.3,1.7,n0*2.3+d*2.3)+.5*noise(e0*7,d*7,n0*7));if(side&&j>3)Y-=ch*(i===1||i===C-2?.75:0);if(sk&&j>1)Y=Math.min(Y,y-.11);
     const out=j<5?.012*noise(e0*3.1,(y+v)*3.1,n0*3.1)+.007*noise(e0*9,(y+v)*9,n0*9)+fw:fw*(1-d/D),dd=d-.018-out;Q.push([X+px*u+tx*(dd-D/2),Y,-(Z+pn*u+tn*(dd-D/2))]);
     UU.push(u-u0,(j<5?v:d),sd,Math.max(.05,ao*(sk||i===1||i===C-2?.62:1)));FH.push(Math.abs(u)/(w*.5));M.push(M_SLAB);}}
   const nn=Q.map(()=>[0,0,0]),J=[];for(let i=0;i<C-1;i++)for(let j=0;j<K-1;j++){const a=i*K+j,b=a+1,c=a+K,d=c+1;J.push(a,c,b,b,c,d);}
   for(let t=0;t<J.length;t+=3){const a=Q[J[t]],b=Q[J[t+1]],c=Q[J[t+2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(let g=0;g<3;g++){const z=nn[J[t+g]];z[0]+=n[0];z[1]+=n[1];z[2]+=n[2];}}
   const mid=nn[(C>>1)*K+8],f=mid[1]<0?-1:1;for(let i=0;i<Q.length;i++){const a=Q[i],n=nn[i],l=(Math.hypot(...n)||1)*f;P.push(a[0],a[1],a[2]);N.push(n[0]/l,n[1]/l,n[2]/l);}for(const g of J)I.push(o+g);}};
}
