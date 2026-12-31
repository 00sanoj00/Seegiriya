// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// opening screen: the night-to-sunrise picture is drawn by a worker, so it keeps moving while the big script builds the world
import {H0,H1,H2,HD,FT,FR,FB} from './intro_data.js';
const $=q=>document.querySelector(q),Q=new URLSearchParams(location.search),L=$('#load');
const quick=Q.has('shot')||Q.has('manual')||Q.has('quick'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const buf=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer;};
function work(){
 const FS=`#version 300 es
precision highp float;uniform sampler2D a0,a1,a2,dp,tt;uniform vec2 R,M;uniform float T,p,F,O,K;uniform vec4 tb;out vec4 o;
const float IA=2134./960.;const vec2 SUN=vec2(.5413,.705);
float h1(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float ns(vec2 q){vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(q);q=mat2(1.6,1.2,-1.2,1.6)*q+7.3;a*=.5;}return s;}
float D(vec2 u){return texture(dp,vec2(u.x,clamp(u.y,.001,.999)*.5)).r;}float WA(vec2 u){return texture(dp,vec2(u.x,.5+clamp(u.y,.002,.998)*.5)).r;}
float sk(float d){return 1.-smoothstep(.035,.085,d);}
vec3 L(sampler2D t,vec2 u,float l){vec3 c=textureLod(t,u,l).rgb;if(l<.5){vec2 e=1./vec2(2134.,960.);c=clamp(c+(c*4.-textureLod(t,u+vec2(e.x,0.),0.).rgb-textureLod(t,u-vec2(e.x,0.),0.).rgb-textureLod(t,u+vec2(0.,e.y),0.).rgb-textureLod(t,u-vec2(0.,e.y),0.).rgb)*.22,0.,1.);}return c*c;}
// clouds drift: two copies slide along the wind and cross-fade, never across the rock edge
vec3 sl(sampler2D t,vec2 u,float s,vec2 f,float a,float b,float w){vec3 c=L(t,u,0.);if(s<.5)return c;vec2 x=u+f*a,y=u+f*b;if(D(x)>.03)x=u;if(D(y)>.03)y=u;return mix(L(t,x,0.),L(t,y,0.),w);}
void main(){vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R;float sa=R.x/R.y;vec2 u=sa<IA?vec2(.5+(s.x-.5)*sa/IA,s.y):vec2(s.x,.5+(s.y-.5)*IA/sa);
 float live=1.-O;vec2 c0=vec2(.5,.47);u=c0+(u-c0)/(1.+.055*live+.05*(1.-F)*live);vec2 off=(M*vec2(.030,.016)+vec2(sin(T*.13)*.010,cos(T*.17)*.004))*live*K;
 vec2 x=u;for(int i=0;i<6;i++)x=u+off*(D(x)-.16);float d=D(x),S=sk(d),wa=WA(x)*step(.5,1.-S);
 if(wa>.3){float z=(x.y-.78)*5.;x+=vec2(sin(x.y*900./(1.+z*2.)+T*2.1+x.x*60.)*.0011,sin(x.x*170.+T*1.3+x.y*300.)*.0013)*live*K*wa;}
 vec2 q=vec2(x.x*IA,x.y),su=vec2(SUN.x*IA,SUN.y);float ds=length(q-su);
 float w1=smoothstep(.04,.52,p-.10*ds*(1.-p)),w2=smoothstep(.42,.97,p-.16*ds*(1.-p));
 float a=fract(T*.022),b=fract(T*.022+.5),w=abs(a*2.-1.);vec2 fl=vec2(-.011,.002)*live*K*(.4+1.2*(1.-x.y));
 vec3 n=sl(a0,x,S,fl,a-.5,b-.5,w),m=sl(a1,x,S,fl,a-.5,b-.5,w),g=sl(a2,x,S,fl,a-.5,b-.5,w);
 float lu=dot(n,vec3(.3,.6,.1));n=mix(n,vec3(lu),.4)*vec3(.40,.62,1.08);m*=mix(vec3(.80,.72,1.12),vec3(1.25,.92,.86),smoothstep(.35,.66,x.y));vec3 c=mix(mix(n,m,w1),g,w2);
 // stars, one falling now and then
 if(S>.5&&w1<.98){float st=0.;for(int k=0;k<3;k++){float z=70.+45.*float(k);vec2 e=q*z+float(k)*17.,i=floor(e),f=fract(e)-.5;float r=h1(i);if(r>.90){vec2 j=(vec2(h1(i+3.1),h1(i+9.7))-.5)*.7;float l=length(f-j);st+=smoothstep(.10,.0,l)*(.35+.65*pow(h1(i+5.),6.))*(.6+.4*sin(T*(1.5+3.*h1(i+7.))+r*90.))*2.2;}}
  float tm=mod(T,9.),fs=0.;if(tm>2.2&&tm<3.1){float k=(tm-2.2)/.9;vec2 A=vec2(1.62,.05),B=A+vec2(-.62,.20)*k,ab=vec2(-.62,.20)*.16;vec2 v=q-B+ab;float h=clamp(dot(v,ab)/dot(ab,ab),0.,1.);fs=smoothstep(.0022,.0,length(v-ab*h))*h*sin(k*3.14)*1.8;}
  c+=vec3(.75,.86,1.)*(st*smoothstep(.16,.015,lu)+fs)*(1.-w1)*S*smoothstep(.62,.25,x.y);}
 // light growing behind the rock, rays combed by its outline
 float ry=0.;{vec2 dl=(SUN-x)*.055;float j=h1(gl_FragCoord.xy+fract(T)*61.);vec2 y=x+dl*j;vec2 yo=(s+off*vec2(.55,.8)-tb.xy)/tb.zw+.5,yd=dl/(sa<IA?vec2(sa/IA,1.):vec2(1.,IA/sa))*(1.+.055*live)/tb.zw;yo+=yd*j;float ti=smoothstep(1.4,3.6,T);for(int i=0;i<15;i++){float e=D(y);vec2 ya=abs(yo-.5);float oc=ya.x<.5&&ya.y<.5?textureLod(tt,yo,1.5).r*ti*.85:0.;ry+=sk(e)*(1.-oc)*smoothstep(.10,.75,dot(textureLod(a2,y,3.).rgb,vec3(.4,.5,.1)))*(1.-float(i)/15.);y+=dl;yo+=yd;}ry/=7.5;}
 float gw=max(w2,w1*.42);vec3 sc=mix(vec3(1.,.42,.30),vec3(1.,.66,.34),w2);c+=sc*ry*exp(-ds*1.9)*gw*.50*live;c+=sc*(exp(-ds*7.5)*.30+exp(-ds*2.8)*.04)*gw*live*(.55+.45*S);
 // the name stands in the sky, behind the rock; the sky deepens a little round it
 {float dk=w2*live*S*smoothstep(.62,.18,x.y);c*=mix(vec3(1.),vec3(.60,.52,.56),dk);}
 vec2 tu=(s+off*vec2(.55,.8)-tb.xy)/tb.zw+.5;if(tu.x>-.25&&tu.x<1.25&&tu.y>-.5&&tu.y<1.5){vec2 tc=clamp(tu,vec2(.002),vec2(.998));float md=length(max(abs(tu-.5)-.5,0.));float nz=fb(tu*vec2(9.,4.)+3.),rv=smoothstep(0.,.34,(T-.7)*.42-tu.x*.55-nz*.42)*(1.-smoothstep(0.,.55,O*1.55-nz*.5-(1.-tu.y)*.25));
  float t0=textureLod(tt,tc,max(0.,log2(2048./(tb.z*R.x))-.3)).r,sf=textureLod(tt,tc,2.5).r,h=textureLod(tt,tc,5.).r*exp(-md*14.),h2=textureLod(tt,tc,3.6).r;float lit=clamp((sf-textureLod(tt,tc+vec2(.004,.045),2.5).r)*1.7+.35,0.,1.);
  float up=clamp(1.-tu.y,0.,1.),ns1=exp(-length((s+vec2(0.,0.)-vec2(.5+(SUN.x-.5)*IA/sa,SUN.y))*vec2(sa,1.))*1.5),body=textureLod(tt,tc,3.2).r;vec3 ng=mix(vec3(.30,.44,.86),vec3(.86,.92,1.),smoothstep(.15,1.,up)),dy=mix(vec3(1.,.50,.17),vec3(1.,.90,.70),smoothstep(.10,.80,up));dy=mix(dy,vec3(1.,.97,.88),.30+.45*lit);dy=mix(dy,vec3(1.,.95,.84),.45*w2);dy*=1.05+.55*ns1;dy*=mix(1.08,.88,smoothstep(.45,1.,body));vec3 tcx=mix(ng*(.62+.5*lit),dy,max(w2,w1*.6));
  float sw=exp(-pow((tu.x-fract(T*.115)*2.6+.7+tu.y*.22)*7.,2.));tcx+=mix(vec3(.5,.7,1.),vec3(1.,.72,.36),w1)*sw*.6;float ed=rv*(1.-rv)*4.;tcx+=mix(vec3(.4,.65,1.4),vec3(1.6,.7,.2),w1)*ed*1.6;
  c*=1.-mix(.52,.62,w2)*h2*rv*S;c+=mix(vec3(.10,.18,.42),vec3(.55,.24,.08),max(w1*.8,w2))*h*rv*.55*(.35+.65*S);c=mix(c,tcx,t0*rv*S);}
 // mist in the valley and over the ponds
 float v1=exp(-pow((x.y-.655)/.055,2.))*smoothstep(.34,.10,d)*(1.-S*.8),v2=exp(-pow((x.y-.80)/.055,2.))*(1.-S),f1=fb(vec2(q.x*2.6-T*.030,x.y*13.+T*.010)),f2=fb(vec2(q.x*2.1+T*.024,x.y*17.-T*.012)+11.);
 float mi=clamp(v1*smoothstep(.28,.72,f1)*.95+v2*smoothstep(.36,.78,f2)*.55,0.,1.)*mix(1.,.50,w2)*live;vec3 mc=mix(mix(vec3(.050,.085,.165),vec3(.36,.24,.30),w1),vec3(.98,.56,.30)*(1.+.8*exp(-ds*3.)),w2);c=mix(c,mc,mi*.72);
 // birds leave the rock at first light
 if(S>.5){float bw=w1*live;if(bw>.02)for(int i=0;i<9;i++){float k=float(i),r=h1(vec2(k,3.)),t=T*(.018+.004*r)+r*.35;vec2 B=vec2(fract(t*.9+.12*k*.3)*2.7-.25,.17+.17*h1(vec2(k,8.))+.02*sin(t*30.+k));float z=.0075+.006*r;vec2 e=(q-B)/z;if(abs(e.x)<1.2&&abs(e.y)<1.2){float fp=sin(T*(6.5+2.*r)+k*2.)*.55+.12,y=e.y+abs(e.x)*fp*1.1-.55*fp*e.x*e.x;float wg=smoothstep(.17,.05,abs(y)+abs(e.x)*.10)*step(abs(e.x),1.);c=mix(c,vec3(.02,.018,.03)+c*.12,wg*bw*.9);}}}
 // fireflies, then dust in the first sun
 {vec3 fc=mix(vec3(.62,1.,.16),vec3(1.,.62,.26),w1);for(int i=0;i<26;i++){float k=float(i);vec2 r=vec2(h1(vec2(k,1.)),h1(vec2(k,2.)));vec2 B=vec2(r.x*IA+.09*sin(T*(.21+.2*r.y)+k*1.7)+.03*sin(T*.9+k),.69+.29*r.y+.035*sin(T*(.33+.2*r.x)+k*2.3))+off*vec2(IA,1.)*(-.5-r.y);float l=length(q-B),pu=pow(.5+.5*sin(T*(.8+1.1*r.x)+k*4.),3.),sz=mix(1.,.55,w1)*(.6+.8*r.y);c+=fc*(smoothstep(.0032*sz,.0004,l)*1.6+exp(-l*l/(.00016*sz*sz))*.22)*pu*mix(1.,.45,w1)*live*K;}}
 vec2 vq=s-.5;c*=1.-dot(vq,vq)*.62*live;c*=mix(1.,.50,smoothstep(.66,1.02,s.y)*live);c*=F*F*(3.-2.*F);
 c=max(c,0.);{float mm=max(c.r,max(c.g,c.b));if(mm>.8){float k=.8+.2*(1.-exp(-(mm-.8)/.2));c=mix(vec3(k),c*k/mm,.86);}}c=sqrt(c);c+=(h1(gl_FragCoord.xy+fract(T)*97.)-.5)*.014;o=vec4(c,1.);}`;
 let gl,U={},c,c2,g2,W=2,H=2,dpr=1,p=0,tp=0,mx=0,my=0,tx=0,ty=0,O=0,out=0,cr=.01,t0=0,last=0,K=1,said=0,run=0,tb=[.5,.25,.6,.3],fam='Georgia',gap=0;
 const post=globalThis.postMessage.bind(globalThis);
 const size=()=>{c.width=Math.max(2,Math.round(W*dpr));c.height=Math.max(2,Math.round(H*dpr));gl.viewport(0,0,c.width,c.height);title();};
 const tex=(u,src,mip)=>{const t=U['t'+u]||(U['t'+u]=gl.createTexture());gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);};
 // the letters fill the sky above the rock: as wide as fits, their feet just behind the summit
 const title=()=>{const cv=new OffscreenCanvas(2048,768),g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,2048,768);g.font=`500px ${fam}`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText('සීගිරිය'),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,f=Math.min(1800/w,600/h);g.font=`${500*f}px ${fam}`;const n=g.measureText('සීගිරිය'),X=1024+(n.actualBoundingBoxLeft-n.actualBoundingBoxRight)/2,Y=384+(n.actualBoundingBoxAscent-n.actualBoundingBoxDescent)/2;g.fillStyle='#fff';g.fillText('සීගිරිය',X,Y);tex(4,cv,true);
  const iw=w*f/2048,ih=h*f/768,sa=W/H;let hh=.292,ww=hh/ih*(2048/768)/sa*1;if(ww*iw>.86){ww=.86/iw;hh=ww*iw/iw*sa/(2048/768)*ih;}const box=hh/ih;tb=[.5,(sa<2134/960?.4375:.47-(.47-.44)*sa/(2134/960))+hh*.085-hh*.5,ww,box];};
 const frame=t=>{if(!run)return;requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000);gap=Math.max(gap,t-last);last=t;const T=(t-t0)/1000;const cap=tp>=1?1:Math.min(.985,tp+cr);p+=(cap-p)*(1-Math.exp(-dt*(tp>=1?2.6:.75)));if(tp>=1)p=Math.min(1,p+dt*.10);mx+=(tx-mx)*(1-Math.exp(-dt*3));my+=(ty-my)*(1-Math.exp(-dt*3));if(out)O=Math.min(1,O+dt/1.05);
  gl.uniform2f(U.R,c.width,c.height);gl.uniform2f(U.M,mx,my);gl.uniform1f(U.T,T);gl.uniform1f(U.p,p);gl.uniform1f(U.F,Math.min(1,T/1.5));gl.uniform1f(U.O,O*O*(3-2*O));gl.uniform1f(U.K,K);gl.uniform4f(U.tb,...tb);gl.drawArrays(gl.TRIANGLES,0,3);bar(T);
  if(p>.996&&!said){said=1;post({k:'done',gap:Math.round(gap)});}if(O>=1&&said<2){said=2;post({k:'out'});}};
 const bar=T=>{if(!g2||said)return;const w=c2.width,h=c2.height,y=h-Math.round(9*dpr)-.5,X=w*p;g2.clearRect(0,0,w,h);g2.fillStyle='rgba(255,240,220,.20)';g2.fillRect(0,y,w,Math.max(1,dpr));const g=g2.createLinearGradient(0,0,X,0);g.addColorStop(0,'rgba(255,214,160,.10)');g.addColorStop(1,'rgba(255,226,186,1)');g2.fillStyle=g;g2.fillRect(0,y-dpr*.5,X,2*dpr);const r=8.5*dpr*(1+.12*Math.sin(T*4)),q=g2.createRadialGradient(X,y,0,X,y,r);q.addColorStop(0,'rgba(255,248,232,1)');q.addColorStop(.18,'rgba(255,214,150,.75)');q.addColorStop(1,'rgba(255,160,80,0)');g2.fillStyle=q;g2.fillRect(X-r,y-r,2*r,2*r);g2.font=`${34*dpr}px ${fam}r, ${fam}`;g2.fillStyle='rgba(255,242,224,.96)';g2.textAlign='center';g2.fillText(`${Math.round(p*100)}`,Math.max(24*dpr,Math.min(w-24*dpr,X)),y-14*dpr);};
 onmessage=async e=>{const d=e.data;try{
  if(d.k==='init'){c=d.c;c2=d.c2;W=d.w;H=d.h;dpr=d.dpr;K=d.calm?0:1;gl=c.getContext('webgl2',{antialias:false,alpha:false,depth:false,powerPreference:'high-performance'});if(!gl)throw Error('no gl');g2=c2.getContext('2d');c2.width=d.bw*dpr;c2.height=64*dpr;
   const ims=Promise.all(d.im.map(b=>createImageBitmap(new Blob([b],{type:'image/webp'}))));try{const a=new FontFace('AbT',d.ft),b=new FontFace('AbTr',d.fr);await Promise.all([a.load(),b.load()]);self.fonts.add(a);self.fonts.add(b);fam='AbT';}catch(_){}
   const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o;},P=gl.createProgram(),v=sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'),f=sh(gl.FRAGMENT_SHADER,FS);gl.attachShader(P,v);gl.attachShader(P,f);gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(f)||'link');gl.useProgram(P);['R','M','T','p','F','O','K','tb'].forEach(n=>U[n]=gl.getUniformLocation(P,n));['a0','a1','a2','dp','tt'].forEach((n,i)=>gl.uniform1i(gl.getUniformLocation(P,n),i));
   gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);(await ims).forEach((m,i)=>tex(i,m,i<3));size();run=1;t0=last=performance.now();tp=Math.max(tp,d.p||0);requestAnimationFrame(frame);post({k:'on'});}
  else if(d.k==='p'){tp=d.p;cr=d.c;}else if(d.k==='m'){tx=d.x;ty=d.y;}else if(d.k==='s'){W=d.w;H=d.h;if(run){size();c2.width=d.bw*dpr;c2.height=64*dpr;}}else if(d.k==='go')out=1;else if(d.k==='hold')run=0;else if(d.k==='cont'){if(!run){run=1;last=performance.now();requestAnimationFrame(frame);}}else if(d.k==='t'){t0-=d.t*1e3;}else if(d.k==='gap')post({k:'gap',gap:Math.round(gap)});
 }catch(x){run=0;post({k:'err',m:String(x&&x.message||x)});}};
}
let w=null,done=false,ok,fin,onStart=null,snd=true;const D=new Promise(r=>ok=r),X=new Promise(r=>fin=r);let sh=0,all=0,at=0,lab='',tot=1,had=0;const set=(f,c)=>{$('#bar i').style.width=(f*100|0)+'%';if(w)w.postMessage({k:'p',p:f,c});},say=t=>{if($('#ist').textContent!==t)$('#ist').textContent=t;};
const I=window.INTRO={quick,hold:!quick,log:[],prog(f,t){say(t);set(sh+(1-sh)*f,.05*(1-sh));},
 // the page is one big file: every piece that arrives reports how far the file has come and what the next bytes are; the bar's share for the download follows the speed of the line (the world itself takes about 15 s to build)
 got(n,l,t){if(L.classList.contains('cut'))L.classList.remove('err','cut');if(t)tot=t;if(l)lab=l;had=n;at=performance.now();sh=1/(tot/n+15e3/at);say(lab+' බාගන්නවා');$('#ib').textContent=`${(n/1048576).toFixed(1)} / ${(tot/1048576).toFixed(0)} MB`;set(sh,.01);},
 // everything is here: put the pieces together and start the world, then the story
 run(len,cut){const q=[...document.querySelectorAll('script.dl')],c=q.map(e=>e.textContent).join('');q.forEach(e=>e.remove());if(c.length!==len)return;all=1;$('#ib').textContent='';for(const t of[c.slice(0,cut),c.slice(cut)]){const s=document.createElement('script');s.text=t;document.body.append(s);s.remove();}},
 // the world is ready: wait for the sunrise to finish, tell the story, then offer the ways in
 async ready(start){if(quick)return;onStart=start;I.prog(1,'සූදානම්');if(w)await Promise.race([D,new Promise(r=>setTimeout(r,4000))]);if(!Q.has('nostory')&&window.STORY)await tell();menu();},w:()=>w};
// a line that breaks in the middle: Chrome tells the page nothing, so silence is the sign; if more does come, got() takes the message back
{const cut=()=>{say(`බාගත කිරීම අතරමග නැවතුණා (${(had/1048576).toFixed(0)} / ${(tot/1048576).toFixed(0)} MB). පිටුව refresh කරලා ආයෙත් බලන්න.`);$('#ib').textContent='';L.classList.add('err','cut');};
 const wait=setInterval(()=>{const s=performance.now()-at;if(all||!L.isConnected)clearInterval(wait);else if(at&&s>25e3)cut();else if(at&&s>9e3)say('අන්තර්ජාලය හෙමින්. තව බාගන්නවා');},1e3);
 addEventListener('DOMContentLoaded',()=>{clearInterval(wait);if(!all)cut();});}
const menu=()=>{L.classList.add('menu');document.body.classList.add('ready');$('#go').focus({preventScroll:true});};
// the paintings cover this picture, and at the end a brush opens onto it again
const tell=()=>{L.classList.remove('menu');L.classList.add('told');return window.STORY.play({sound:snd,covered(){if(w)w.postMessage({k:'hold'});},opening(){if(w)w.postMessage({k:'cont'});}}).catch(()=>{}).then(()=>{L.classList.remove('told');if(w)w.postMessage({k:'cont'});});};
const bw=()=>Math.round(Math.min(560,innerWidth*.78));
if(quick)L.classList.add('quick');else{document.body.classList.add('menu');
 for(const[n,b]of[['Ab',FR],['AbB',FB]]){const f=new FontFace(n,buf(b));f.load().then(()=>document.fonts.add(f)).catch(()=>{});}
 const still=()=>{w=null;L.classList.add('still');$('#ic').hidden=true;const i=new Image();i.src='data:image/webp;base64,'+H2;i.id='ii';i.alt='';L.prepend(i);ok();};
 try{const a=$('#ic').transferControlToOffscreen(),b=$('#ip').transferControlToOffscreen();w=new Worker(URL.createObjectURL(new Blob([`(${work})()`],{type:'text/javascript'})));
  const gone=()=>{if(w){w.terminate();still();}};w.onerror=gone;w.onmessage=e=>{const d=e.data;I.log.push(d);if(d.k==='done')ok();else if(d.k==='on')L.classList.add('on');else if(d.k==='out')fin();else if(d.k==='err'){console.warn('intro:',d.m);gone();}};
  const im=[H0,H1,H2,HD].map(buf),ft=buf(FT),fr=buf(FR);w.postMessage({k:'init',c:a,c2:b,w:innerWidth,h:innerHeight,dpr:Math.min(devicePixelRatio||1,innerWidth<800?1.5:1.25),bw:bw(),im,ft,fr,calm},[a,b,ft,fr,...im]);
  addEventListener('pointermove',e=>{if(w&&!done)w.postMessage({k:'m',x:e.clientX/innerWidth*2-1,y:e.clientY/innerHeight*2-1});},{passive:true});addEventListener('resize',()=>w&&w.postMessage({k:'s',w:innerWidth,h:innerHeight,bw:bw()}));
 }catch(e){still();}
 $('#is').onclick=e=>{snd=!snd;e.currentTarget.setAttribute('aria-pressed',snd);e.currentTarget.textContent=snd?'ශබ්දය ඇත':'ශබ්දය නැත';};
 $('#iq').onclick=()=>window.STORY&&window.STORY.sources();
 // a click while loading lets the browser play the voice from the first word
 if(window.navigator.userActivation&&!navigator.userActivation.hasBeenActive&&!Q.has('nostory')){const h=$('#ih'),f=()=>{removeEventListener('pointerup',f,true);removeEventListener('keydown',f,true);h.textContent='කටහඬ සූදානම්';h.classList.add('ok');};h.textContent='කතාවේ කටහඬ ඇහෙන්න තිරය එක පාරක් click කරන්න';addEventListener('pointerup',f,true);addEventListener('keydown',f,true);}
 $('#ir').onclick=async()=>{if(done)return;await tell();menu();};
 L.querySelectorAll('[data-s]').forEach(b=>b.onclick=async()=>{if(done||!onStart)return;done=true;I.hold=false;L.classList.add('out');if(w)w.postMessage({k:'go'});onStart(b.dataset.s,snd);await Promise.race([X,new Promise(r=>setTimeout(r,1300))]);L.classList.add('gone');setTimeout(()=>{document.body.classList.remove('menu');if(w)w.terminate();w=null;L.remove();},900);});}
