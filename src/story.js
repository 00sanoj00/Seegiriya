// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// The tale before the gate: a king, a tank, a lump of earth and a rock, told as paintings that draw themselves on a plastered wall.
// Told after the Culavamsa, chapters 38-39 (Geiger's translation). The man who tells it is the charioteer of the chronicle; his words are ours.
// Every picture was posed in the 3D world of this page (people: MakeHuman base mesh, CC0) and turned into pigment and ink beforehand.
import {P,FS} from './story_data.js';
import {VO} from './voice_data.js';
const $=(t,c,p)=>{const e=document.createElement(t);if(c)e.className=c;p&&p.append(e);return e;},cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);},lp=(a,b,t)=>a+(b-a)*t;
const buf=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// k picture · v where it is written · c what he says (spoken lines: voice_data.js) · a,b camera from and to (centre x, y, zoom) · rain, flow (moving water) · l lamp (x, y, reach, strength) · m music · fx sounds [second, name] · burn: ends in fire
const SHOTS=[
{k:'s1',v:'චූලවංසය 38 : 95–97',c:['මට නමක් නෑ.','ඒත් රජවරු තුන්දෙනෙක්ගේ රහසක් මගේ අතේ තිබුණා.'],a:[.47,.60,1.5],b:[.5,.5,1.04],l:[.262,.72,.42,1],m:'alone'},
{k:'s2',v:'චූලවංසය 38 : 17–20',c:['හැමදේම පටන් ගත්තේ වැස්සේ පොතක් පාඩම් කරපු පුංචි ළමයෙක්ගෙන්.','නයෙක් එයාට පෙණය ඉහළුවා. මාමා හාමුදුරුවෝ දැනගත්තා, මේ ළමයා රජ වෙනවා කියලා.'],a:[.43,.60,1.42],b:[.5,.5,1.05],rain:.8,m:'wonder',fx:[[3.5,'hiss']]},
{k:'s3',v:'චූලවංසය 38 : 24–26',c:['දවසක් පිරිලා ගිය ගඟක් එයාලගේ ගමන නැවැත්තුවා.','“මේ ගඟ අපිව නවත්තනවා වගේ, දවසක උඹ මේ ගඟ නවත්තපන්.”'],a:[.52,.5,1.04],b:[.45,.53,1.24],rain:1,flow:1,m:'wonder',fx:[[2.2,'thunder'],[8.5,'thunder']]},
{k:'s4',v:'චූලවංසය 38 : 35, 42',c:['ඒ ළමයා ධාතුසේන රජ වුණා.','ගඟ නැවැත්තුවා. කලා වැව හැදුවා.'],a:[.36,.52,1.32],b:[.5,.5,1.03],flow:.25,m:'glory'},
{k:'s4b',v:'චූලවංසය 38 : 113–114',c:['ඒත් වැව හදන දවස්වල, භාවනා කරපු හාමුදුරු නමකගේ හිසට පස් පිඩක් ගැස්සුවා.','ඒ පස් ආයෙත් එයා ළඟට එනවා කියලා රජු දැනගෙන හිටියේ නෑ.'],a:[.5,.5,1.03],b:[.555,.50,1.12],m:'dark',fx:[[4.4,'thud']]},
{k:'s5',v:'චූලවංසය 38 : 81–83',c:['රජුගේ සේනාපති මිගාර, තමන්ගේ බිරිඳට කසෙන් ගැහුවා. ඇය රජුගේ දුව.','රජු පළි ගත්තේ මිගාරගේ අම්මාව ගිනි තියලා.','එක කසපහරකින් රාජ්‍යයක් ගිනි ගත්තා.'],a:[.5,.5,1.03],b:[.5,.52,1.16],l:[.5,.62,.75,1],m:'drums',fx:[[3.6,'whip']],burn:1},
{k:'s6',v:'චූලවංසය 38 : 83–85',c:['මිගාර කාශ්‍යප කුමාරයාගේ කනට කෙඳුරුවා. “මේ රාජ්‍යය ඔබේ.”','කාශ්‍යප තාත්තාව හිරේට දැම්මා.'],a:[.42,.40,1.5],b:[.5,.5,1.05],l:[.86,.55,.7,.7],m:'dark'},
{k:'s6b',v:'චූලවංසය 38 : 86–87',c:['අනිත් පුතා, මුගලන්, හමුදාවක් හොයාගෙන මුහුදෙන් එගොඩ ඉන්දියාවට ගියා.'],a:[.40,.52,1.26],b:[.54,.5,1.04],flow:.45,m:'alone'},
{k:'s7',v:'චූලවංසය 38 : 95–97',c:['රජුගේ අන්තිම ගමනේ කරත්තය එළෙව්වේ මම. මගේ විලඳ ටිකක් අපි දෙන්නා බෙදාගෙන කෑවා.','එයා මට පත්‍රයක් දුන්නා. “මේක මුගලන්ගේ අතට දෙන්න.”'],a:[.5,.5,1.03],b:[.49,.42,1.32],m:'warm'},
{k:'s7b',v:'චූලවංසය 38 : 90–103',c:['“වස්තුව කොහෙද?” කියලා ඇහුවම, රජු කලා වැවට බැස්සා.','“මගේ මුළු වස්තුවම මේක තමයි.”'],a:[.52,.56,1.42],b:[.5,.5,1.05],flow:.35,m:'warm',fx:[[2.4,'splash']]},
{k:'s8',v:'චූලවංසය 38 : 110–111',c:['මිගාර රජුව බිත්තියක හිටෙව්වා.','ඉස්සරහින් මැටිවලින් වැහුවා.'],a:[.49,.5,1.05],b:[.50,.40,1.46],l:[.345,.10,.6,1],m:'drums',fx:[[3.2,'brick'],[5.0,'brick'],[6.6,'brick']]},
{k:'s8b',v:'චූලවංසය 38 : 114',c:['හාමුදුරුවන්ට ගහපු පස්, අන්තිමේ රජුව වහගත්තා.'],a:[.50,.36,1.42],b:[.5,.5,1.06],l:[.60,.5,.7,.6],m:'silence',fx:[[2.4,'brick']]},
{k:'s9',v:'චූලවංසය 39 : 1–2',c:['තාත්තා මැරූ රජාට නින්දක් නැති වුණා.','මේ ගල දැක්ක දවසේ එයා නැවතුණා.'],a:[.44,.62,1.34],b:[.5,.47,1.04],flow:.25,m:'glory',fx:[[6.0,'chime']]},
{k:'s9b',v:'චූලවංසය 39 : 3',c:['දොරටුවට සිංහයෙක් හැදුවා.','ගලට සීගිරිය කියලා නම වැටුණේ ඒකෙන්.'],a:[.5,.33,1.62],b:[.5,.5,1.04],m:'glory',fx:[[2.8,'roar']]},
{k:'s9d',v:'සීගිරි බිතුසිතුවම්, 5 වෙනි සියවස',c:['බිත්තිවල ළඳුන් ඇන්දා, වලාකුළු අතර ඉන්නවා වගේ.'],a:[.52,.44,1.36],b:[.5,.5,1.05],m:'warm',fx:[[1.5,'chime']]},
{k:'s9c',v:'චූලවංසය 39 : 5',c:['ගල මුදුනේ මාලිගාවක්. බයෙන් හැදුව ලෝකේ ලස්සනම දේ.'],a:[.47,.36,1.44],b:[.5,.5,1.03],m:'glory'},
{k:'s10',v:'චූලවංසය 39 : 19',c:['හැම රෑකම එයා බය වුණේ දෙන්නෙකුට.','මුගලන්ටයි, මැරුණට පස්සේ එන දේටයි.'],a:[.5,.5,1.05],b:[.53,.60,1.26],l:[.71,.90,.32,1],m:'alone',fx:[[2,'heart'],[4,'heart'],[6,'heart'],[8,'heart']]},
{k:'s11',v:'චූලවංසය 39 : 20–26',c:['අවුරුදු දහඅටකට පස්සේ මුගලන් හමුදාවක් එක්ක ආවා.','කාශ්‍යපගේ ඇතා මඩ වගුරක් දැකලා හැරුණා. හමුදාව හිතුවේ රජා පැනලා යනවා කියලා.'],a:[.53,.36,1.42],b:[.5,.5,1.04],flow:.3,m:'drums',fx:[[1.6,'trumpet']]},
{k:'s11b',v:'චූලවංසය 39 : 25–28',c:['තාත්තා ගඟ නැවැත්තුවා.','පුතාව නැවැත්තුවේ වතුරයි පසුයි.'],a:[.5,.5,1.04],b:[.47,.62,1.36],rain:.7,m:'silence',fx:[[2,'thunder']]},
{k:'s12',v:'චූලවංසය 39 : 38–39',c:['පත්‍රය මම මුගලන්ගේ අතට දුන්නා. එයා ඒක කියවලා ඇඬුවා.','මාව එයාගේ දොරටුවේ මුරකාරයා කළා.'],a:[.42,.44,1.44],b:[.52,.5,1.05],m:'warm'},
{k:'s12b',v:'චූලවංසය 39 : 41 · J. Forbes, 1840',c:['මුගලන් ගල හාමුදුරුවරුන්ට දුන්නා. කාලය ගියා, කැලෑවට යට වුණා.','1831දී කෙනෙක් ආයෙත් ඒක හොයාගෙන ආවා.'],a:[.40,.60,1.36],b:[.5,.5,1.04],m:'wonder'},
{k:'h',c:['අවුරුදු 1500කට පස්සේ, දොරටුව ආයෙත් ඇරෙනවා.'],a:[.5,.47,1.30],b:[.5,.47,1.055],end:1,m:'glory',fx:[[4.6,'chime']]}];
const INK=[.75,3.5],WASH=[2.1,3.9],WIPE=1.05,say=s=>Math.max(3.1,1.5+s.length*.070);
for(const s of SHOTS){let t=1.15;s.ct=s.c.map((x,i)=>{const a=t,v=VO[s.k+'_'+i],l=v?Math.max(2,v[0]+.45):say(x);t+=l+.35;return[a,a+l];});s.d=Math.max(7.6,t+.5)+(s.end?1.2:0);}
const TOTAL=SHOTS.reduce((a,s)=>a+s.d,0);
const FRAG=`#version 300 es
precision highp float;uniform sampler2D tP,tK,tQ,tL,tW;uniform vec2 R,M;uniform vec4 B,B2,V,V2,S,S2,X,X2,L,L2;uniform float T,O,E,Wp,Bu;out vec4 o;
float h1(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float ns(vec2 q){vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float fb(vec2 q){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(q);q=mat2(1.6,1.2,-1.2,1.6)*q+7.3;a*=.5;}return s;}
vec2 cU(vec2 u){return clamp(u,vec2(.0012,.002),vec2(.9988,.998));}
float mp(sampler2D k,vec2 u,vec2 c){return textureLod(k,(c+cU(u))*vec2(.5,.25)+vec2(0.,.5),0.).r;}
vec3 wall(vec2 u){vec4 w=texture(tW,u);float l=w.r*1.06;return vec3(l,l*(.925-.03*w.g),l*(.79-.07*w.g));}
vec3 scene(sampler2D p,sampler2D k,vec2 s,vec4 B,vec4 V,vec4 S,vec4 X,vec4 L,float cov){
 vec2 q=(s-B.xy)/B.zw+.5,u=V.xy+(q-.5)/V.z;vec2 wu=u*vec2(1.7778,1.)*.62+S.w;vec3 w=wall(wu);float px=1./(B.w*R.y*V.z);
 if(u.x<-.01||u.x>1.01||u.y<-.01||u.y>1.01)return w;
 vec2 x=u,mo=M/V.z;for(int i=0;i<5;i++)x=u+mo*(mp(k,x,vec2(0.,1.))-.42);
 // lamps lick upwards, water goes its way
 if(L.w>0.){vec2 e=(x-L.xy)*vec2(1.7778,1.);float up=smoothstep(.02,-.10,e.y)*exp(-dot(e,e)*160.);x.x+=up*(sin(T*11.+e.y*80.)*.6+sin(T*17.3+e.y*140.)*.4)*.0032;}
 float wa=mp(k,x,vec2(1.,1.))*X.y;vec2 y=x;float fz=0.;
 if(wa>.01){float z=.35+2.2*max(0.,x.y-.38);y+=vec2(sin(x.y*420./z+T*2.3+x.x*40.)*.0011,sin(x.x*90.+T*1.7+x.y*200.)*.0011)*z*min(1.,wa*3.);fz=wa;}
 // the lines tremble a little, as if traced again and again
 vec2 bo=(vec2(ns(x*26.+floor(T*7.)*3.7),ns(x*26.+floor(T*7.)*5.1+40.))-.5)*.0011*X.w;
 float ik,tm=mp(k,x,vec2(0.,0.)),A=mix(mp(k,x,vec2(1.,0.)),1.,cov);vec3 c;{vec2 e=min(u,1.-u);A*=mix(smoothstep(0.,.006,min(e.x,e.y)),1.,cov);}float ed=smoothstep(0.,.004,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));
 if(X.y>.7&&fz>.05){float a=fract(T*.42),b=fract(T*.42+.5),z=.25+1.6*max(0.,x.y-.40);vec2 f=vec2(-.055,.010)*z*fz;vec2 y1=y+f*(a-.5)+vec2(0.,.006*z*(fb(x*vec2(9.,26.)+vec2(T*.9,0.))-.5)),y2=y+f*(b-.5);float m=abs(a*2.-1.),w1=smoothstep(.45,.85,mp(k,y1,vec2(1.,1.))),w2=smoothstep(.45,.85,mp(k,y2,vec2(1.,1.)));vec3 c0=texture(p,cU(y)).rgb;float k0=texture(k,cU(y+bo)*vec2(1.,.5)).r;c=mix(mix(c0,texture(p,cU(y1)).rgb,w1),mix(c0,texture(p,cU(y2)).rgb,w2),m);ik=mix(mix(k0,texture(k,cU(y1+bo)*vec2(1.,.5)).r,w1),mix(k0,texture(k,cU(y2+bo)*vec2(1.,.5)).r,w2),m);float cr=fb(vec2(x.x*14.+T*2.6,x.y*60.));c+=smoothstep(.56,.74,cr)*.20*fz;ik=max(ik,smoothstep(.015,.004,abs(fb(vec2(x.x*7.+T*1.6+9.,x.y*64.))-.62))*.42*fz*smoothstep(.45,.6,fb(x*vec2(5.,9.)+T*.3)));}
 else{c=texture(p,cU(y)).rgb;ik=texture(k,cU(y+bo)*vec2(1.,.5)).r;}
 {vec2 t=vec2(1920.,1080.)*fwidth(u);float w=clamp(max(t.x,t.y)*.42,.10,.42);ik=smoothstep(.40-w,.40+w,ik)*smoothstep(.10,.55,ik);}
 float st=texture(tW,wu*vec2(.9,2.6)+.37).b,ti=S.x*1.06-tm-.02*(st-.5),wt=S.y*1.32-tm*.80-(st-.5)*.42-.04;
 float ia=smoothstep(0.,.018,ti),wet=ia*exp(-max(ti,0.)*26.)*step(S.x,.999);float ra=smoothstep(0.,.10,wt),pool=smoothstep(0.,.05,wt)*exp(-max(wt,0.)*15.)*step(S.y,.999);
 float wl=dot(w,vec3(.33))/.80;vec3 pc=c*(.78+.25*wl);pc*=1.-.22*pool;
 vec3 r=mix(w,pc,A*ra);
 // wet pigment reaches a little beyond the colour
 r*=1.-.10*A*smoothstep(-.10,0.,wt)*(1.-ra)*step(.001,S.y);
 if(L.w>0.){vec2 e=(x-L.xy)*vec2(1.7778,1.);float fl=.5+.5*(sin(T*7.3)*.4+sin(T*12.7+1.)*.35+(ns(vec2(T*6.,3.))-.5)*1.2);float g=exp(-dot(e,e)/(L.z*L.z));r*=1.+L.w*A*ra*(g*(.20*fl-.03)-(1.-g)*.10*fl);r+=vec3(.55,.24,.05)*exp(-dot(e,e)*55.)*(.10+.13*fl)*L.w*ra;}
 ik=min(1.,ik*(1.+.35*wet)+wet*ik);r=mix(r,vec3(.135,.085,.06)*(1.+.3*wl-.3),ik*ia*.93*mix(ed,1.,cov));
 if(X.x>0.&&S.y>.2){float al=0.,dk=0.;for(int i=0;i<3;i++){float z=1.+.7*float(i);vec2 e=vec2(s.x*R.x/R.y+s.y*.16,s.y)*vec2(84.*z,1.05*z);e.x+=float(i)*13.7;float id=floor(e.x),g=h1(vec2(id,float(i)));float v=fract(e.y-T*(2.1+g)-g*9.);float a=smoothstep(.34,.06,abs(fract(e.x)-.5))*smoothstep(0.,.09,v)*smoothstep(.30,.09,v)*step(.45,h1(vec2(id,floor(e.y-T*(2.1+g)-g*9.))));if(i==1)dk+=a;else al+=a;}float g=X.x*smoothstep(.2,.7,S.y)*A;r=mix(r,vec3(.93,.90,.84),min(1.,al)*.40*g);r=mix(r,vec3(.20,.15,.12),min(1.,dk)*.20*g);}
 return r;}
float br(vec2 s,float t,float sd){float sa=R.x/R.y;vec2 p=vec2(s.x*sa,s.y);float row=floor(p.y*4.2+.35*ns(vec2(p.x*1.4,sd))+sd),d=mod(row,2.)*2.-1.;float st=texture(tW,vec2(p.x*.16,p.y*1.9)+sd*.37).b;float x=d>0.?s.x:1.-s.x;float t0=(h1(vec2(row,sd))*.28);return t*1.75-t0-x*.62-(st-.5)*.85;}
void main(){vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R;float a=1.;vec3 c;
 if(O<1.){float b=br(s,O*1.12,3.);a=smoothstep(0.,.05,b);}
 c=scene(tP,tK,s,B,V,S,X,L,step(.5,B2.x<-5.?1.:0.));
 if(Wp<1.){vec3 e=scene(tQ,tL,s,B,V2,S2,X2,L2,0.);
  if(Bu>.5){vec2 p=vec2(s.x*R.x/R.y,s.y);float f=(1.-s.y)*.75+fb(p*4.+7.)*.55+fb(p*17.)*.16-Wp*1.75+.12;float g=smoothstep(.0,.025,f);vec3 ch=e*mix(.12,1.,smoothstep(.0,.16,f));float hot=exp(-abs(f-.012)*70.)*(.6+.4*sin(T*21.+p.x*30.+p.y*19.));ch+=vec3(2.2,.72,.12)*hot+vec3(.9,.25,.03)*exp(-max(f,0.)*11.)*.35;c=mix(c*mix(1.,.62,exp(f*9.)*step(f,0.)),ch,g);}
  else{float b=br(s,Wp*1.10,floor(S.w*9.)+1.),m=smoothstep(0.,.03,b);float rg=exp(-abs(b-.03)*36.)*smoothstep(-.03,.03,b);c=mix(e,c+rg*.07,m);c*=1.-.16*exp(-abs(b+.004)*90.)*(1.-m);}}
 // lamp light on the wall, darker corners, grain of the plaster
 vec2 v=s-vec2(.5,.47);float vg=1.-dot(v*vec2(1.05,1.15),v)*mix(.95,.35,smoothstep(.0,1.,E));c*=mix(vec3(.62,.50,.36),vec3(1.),clamp(vg,0.,1.));c=mix(c,c*c*(3.-2.*c),.22);c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.022;
 if(E>0.){float b=br(s,E*1.12,5.);a*=1.-smoothstep(0.,.10,b);}
 o=vec4(clamp(c,0.,1.)*a,a);}`;
// the wall itself: lime plaster with trowel marks, stains, hair cracks (r), age (g), brush streaks (b)
const WALL=`#version 300 es
precision highp float;out vec4 o;float h1(vec2 q){q=mod(q,97.);vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 q,float P){vec2 i=floor(q),f=q-i;f=f*f*(3.-2.*f);
 #define H(a) h1(mod(i+a,P)+P*.37)
 return mix(mix(H(vec2(0.)),H(vec2(1.,0.)),f.x),mix(H(vec2(0.,1.)),H(vec2(1.)),f.x),f.y);}
float fb(vec2 u,float P){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n(u*P,P);P*=2.;a*=.52;}return s;}
void main(){vec2 u=gl_FragCoord.xy/1024.;float a=fb(u,3.)-.5,b=fb(u+.31,24.)-.5,l=.845+a*.17+b*.09+(h1(gl_FragCoord.xy)-.5)*.045;vec2 w=u+vec2(fb(u,5.)-.5,fb(u+.5,5.)-.5)*.16;float c=abs(fb(w+.13,3.)-.5);l-=.13*exp(-c*c/.0000016)*smoothstep(.52,.64,fb(u+.7,3.));float tr=fb(vec2(u.x,u.y)*1.+.2,9.);l+=.03*(tr-.5);
 float st=0.,k=.5;vec2 e=vec2(u.x,u.y);float px=4.,py=64.;for(int i=0;i<4;i++){vec2 q=vec2(e.x*px,e.y*py);vec2 ii=floor(q),f=q-ii;f=f*f*(3.-2.*f);float A=h1(mod(ii,vec2(px,py))),B=h1(mod(ii+vec2(1.,0.),vec2(px,py))),C=h1(mod(ii+vec2(0.,1.),vec2(px,py))),D=h1(mod(ii+1.,vec2(px,py)));st+=k*mix(mix(A,B,f.x),mix(C,D,f.x),f.y);px*=2.;py*=1.7;py=floor(py);k*=.55;}
 o=vec4(l,fb(u+.9,4.),st/1.06,1.);}`;
let el,cv,cap,big,ref,hint,src,back=null,bSkip,bSnd,bPau,dots,gl,U={},wallT,cur=null,T=0,raf=0,last=0,run=false,held=false,done=null,hooks={},fail=false;const tex={};
function build(){
 el=$('div','',document.body);el.id='story';el.hidden=true;el.setAttribute('role','region');el.setAttribute('aria-label','සීගිරියේ කතාව');cv=$('canvas','',el);cv.setAttribute('aria-hidden','true');big=$('p','big',el);const w=$('div','cap',el);cap=$('p','',w);cap.setAttribute('role','status');
 ref=$('button','ref',el);ref.type='button';ref.title='මේ කොටස ලියලා තියෙන තැන';ref.onclick=()=>sources();hint=$('p','hint',el);hint.textContent='කටහඬ ඇහෙන්න තිරය එක පාරක් click කරන්න';
 const n=$('div','ctl',el);bPau=$('button','',n);bPau.type='button';bPau.textContent='නවත්වන්න';bPau.onclick=()=>hold(!held);bSnd=$('button','',n);bSnd.type='button';bSnd.onclick=e=>{e.stopPropagation();mute(!A.off&&A.x&&A.x.state==='running');};bSkip=$('button','go',n);bSkip.type='button';bSkip.textContent='කතාව මගහරින්න';bSkip.title='Esc';bSkip.onclick=()=>finish(true);dots=$('div','dots',el);SHOTS.forEach((s,i)=>{const d=$('i','',dots);d.style.flexGrow=s.d;$('b','',d);d.onclick=()=>go(i);});
 let ht;const wake=()=>{el.classList.add('wake');clearTimeout(ht);ht=setTimeout(()=>el.classList.remove('wake'),2600);};el.addEventListener('pointermove',wake);el.addEventListener('pointerdown',()=>{wake();A.unlock();});
 document.addEventListener('visibilitychange',()=>{if(run&&!held&&!A.off&&A.x)document.hidden?A.x.suspend():A.x.resume();});
 const f=new FontFace('AbS',buf(FS));f.load().then(()=>document.fonts.add(f)).catch(()=>{});
}
const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x;},prog=f=>{const p=gl.createProgram(),a=sh(gl.FRAGMENT_SHADER,f);gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'));gl.attachShader(p,a);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getShaderInfoLog(a)||'link');return p;};
const mkT=(rep)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[a,b]of[[gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,rep?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t;};
let N=['tP','tK','tQ','tL','tW','R','M','B','B2','V','V2','S','S2','X','X2','L','L2','T','O','E','Wp','Bu'],main_;
function initGL(){gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'high-performance'});if(!gl)throw Error('no webgl2');
 const p=prog(WALL),fb=gl.createFramebuffer();wallT=mkT(true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1024,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,wallT,0);gl.viewport(0,0,1024,1024);gl.useProgram(p);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.bindTexture(gl.TEXTURE_2D,wallT);gl.generateMipmap(gl.TEXTURE_2D);
 main_=prog(FRAG);gl.useProgram(main_);for(const n of N)U[n]=gl.getUniformLocation(main_,n);['tP','tK','tQ','tL','tW'].forEach((n,i)=>gl.uniform1i(U[n],i));gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);}
// pictures are unpacked off the main thread and handed to the graphics card one at a time
function want(i){const s=SHOTS[i];if(!s)return null;if(tex[i])return tex[i];const e=tex[i]={ok:0};const bm=k=>createImageBitmap(new Blob([buf(P[s.k][k])],{type:'image/webp'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});e.w=Promise.all([bm(0),bm(1)]).then(b=>{e.b=b;}).catch(x=>{e.bad=1;console.warn('story:',s.k,x);});return e;}
function up(e){if(!e||e.ok===2||!e.b||!gl)return;const j=e.ok,b=e.b[j],t=mkT();if(j===0)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,b);else gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,b);gl.generateMipmap(gl.TEXTURE_2D);b.close();e[j?'K':'P']=t;e.ok++;if(e.ok===2)e.b=null;}
function drop(i){const e=tex[i];if(!e)return;if(gl){e.P&&gl.deleteTexture(e.P);e.K&&gl.deleteTexture(e.K);}delete tex[i];}
function size(){const d=Math.min(devicePixelRatio||1,innerWidth<900?2:1.5),W=Math.round(innerWidth*d),H=Math.round(innerHeight*d),k=Math.min(1,Math.sqrt(2.6e6/(W*H)));cv.width=Math.max(2,W*k|0);cv.height=Math.max(2,H*k|0);}
const start=i=>{let t=0;for(let j=0;j<i;j++)t+=SHOTS[j].d;return t;};
const view=(s,t)=>{const k=cl(t/s.d),e=k*.55+k*k*(3-2*k)*.45,q=calm?1:e;return[lp(s.a[0],s.b[0],q),lp(s.a[1],s.b[1],q),s.a[2]*Math.pow(s.b[2]/s.a[2],q),0];};
const PRE=2.9,TAIL=2.1; // the empty wall before the first line, the brush that opens the world at the end
function where(t){t-=PRE;let i=0;while(i<SHOTS.length-1&&t>=SHOTS[i].d){t-=SHOTS[i].d;i++;}return[i,t];}
let shown='';const text=(e,s)=>{if(e._t===s)return;e._t=s;if(s){e.textContent=s;e.classList.add('on');}else e.classList.remove('on');};
function draw(t){
 const[i,u]=where(t),s=SHOTS[i],e=tex[i],q=i?tex[i-1]:null,W=cv.width,H=cv.height,sa=W/H;gl.viewport(0,0,W,H);gl.useProgram(main_);
 const bind=(n,x)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,x||wallT);};bind(0,e&&e.P);bind(1,e&&e.K);bind(2,q&&q.P);bind(3,q&&q.K);bind(4,wallT);
 // the picture on the wall: whole on a wide screen, closer on a phone held upright
 const box=()=>{let h=.93,w=h*16/9/sa;const m=sa<1?1.55:1.02;if(w>m){w=m;h=w*sa*9/16;}return[.5,sa<1?.43:.462,w,h];},IA=2134/960,cover=()=>sa<IA?[.5,.5,IA/sa,1]:[.5,.5,1,sa/IA];
 const bx=s.end?cover():box();gl.uniform4f(U.B,...bx);gl.uniform4f(U.B2,s.end?-9:0,0,0,0);gl.uniform2f(U.R,W,H);gl.uniform1f(U.T,calm?0:t);
 const mv=calm?0:1;gl.uniform2f(U.M,mv*(.012*Math.sin(t*.42)+.010*Math.sin(t*.23+1)),mv*.006*Math.cos(t*.37));
 const ready=e&&e.ok===2,set=(n,s,u,rd,j)=>{const V=view(s,u);gl.uniform4f(U['V'+n],...V);gl.uniform4f(U['S'+n],rd?cl((u-INK[0])/INK[1]):0,rd?cl((u-WASH[0])/WASH[1]):0,0,(j*.377)%1);gl.uniform4f(U['X'+n],calm?0:s.rain||0,calm?0:s.flow||(s.flow===0?0:.0),0,mv);gl.uniform4f(U['L'+n],...(s.l||[0,0,1,0]));};
 set('',s,u,ready,i);if(i)set('2',SHOTS[i-1],SHOTS[i-1].d+u,q&&q.ok===2,i-1);
 // a different frame for the last picture means the one before keeps its own
 const wp=i?cl((u+.02)/(SHOTS[i-1].burn?1.5:WIPE)):1;gl.uniform1f(U.Wp,wp);gl.uniform1f(U.Bu,i&&SHOTS[i-1].burn?1:0);if(s.end&&wp<1)gl.uniform4f(U.B,...bx);
 gl.uniform1f(U.O,calm?1:cl(t/1.35));const E=s.end?cl((u-(s.d-TAIL))/TAIL):0;gl.uniform1f(U.E,E);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);
 text(ref,t>=PRE+.6&&u>.9&&u<s.d-.5&&E<.05&&s.v?s.v:'');let c='';if(t>=PRE)for(let k=0;k<s.c.length;k++)if(u>=s.ct[k][0]&&u<s.ct[k][1])c=s.c[k];text(cap,E>.12?'':c);text(big,t>.9&&t<PRE-.1?'අවුරුදු 1500කට කලින්':'');el.classList.toggle('open',E>.02);
 if(dots.children[i]&&dots._i!==i){dots._i=i;[...dots.children].forEach((d,j)=>d.className=j<i?'done':j===i?'now':'');}if(dots.children[i])dots.children[i].firstChild.style.width=cl(u/s.d)*100+'%';
 return{i,u,E,ready};}
function step(n){if(!run)return;raf=requestAnimationFrame(step);let dt=Math.min(.1,(n-last)/1000);last=n;if(held||document.hidden)dt=0;
 const[i,u]=where(T);for(const j of[i,i+1,i-1])if(j>=0&&j<SHOTS.length){const e=want(j);if(e.b&&e.ok<2){up(e);break;}}for(const j in tex)if(+j<i-1||+j>i+2)drop(+j);
 // never draw past a picture that is still being unpacked
 const e=tex[i];if(e&&e.ok<2&&!e.bad&&T>PRE-.4&&u>INK[0]-.1)dt=0;
 T+=dt;const r=draw(T);if(cur!==r.i&&T>=PRE-.6){cur=r.i;A.shot(SHOTS[r.i],r.u);}A.tick(SHOTS[r.i],r.u,T<PRE?0:cl((r.u-INK[0])/INK[1]));A.speak(SHOTS[r.i],T<PRE?-1:r.u);
 if(T>1.4&&hooks.covered){const f=hooks.covered;hooks.covered=null;f();}if(r.E>0&&hooks.opening){const f=hooks.opening;hooks.opening=null;f();}
 if(r.E>=1)finish(false);}
function go(i){i=cl(i,0,SHOTS.length-1);T=PRE+start(i)+.0;cur=null;A.hush();if(held)hold(false);}
function hold(v){held=v;bPau.textContent=v?'දිගටම':'නවත්වන්න';el.classList.toggle('held',v);if(A.x&&!A.off)v?A.x.suspend():A.x.resume();}
function mute(v){A.off=v;if(v){A.hush();A.x&&A.x.suspend();}else A.unlock();lab();}
const lab=()=>{if(!bSnd)return;const on=!A.off&&A.x&&A.x.state==='running';if(on&&blocked){blocked=false;if(run&&T<PRE+SHOTS[0].d+3){T=Math.min(T,PRE-.7);cur=null;A.hush();}}if(on)el.classList.remove('mutehint');bSnd.textContent=on?'ශබ්දය ඇත':'ශබ්දය දාන්න';el.classList.toggle('quiet',!on&&!A.off);};
function key(e){if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(k==='Tab')return;if(src&&!src.hidden)return;A.unlock();if(k==='Enter'&&document.activeElement&&el.contains(document.activeElement)&&document.activeElement.tagName==='BUTTON'){e.stopImmediatePropagation();return;}e.stopImmediatePropagation();
 if(k==='Escape')finish(true);else if(k===' '){e.preventDefault();hold(!held);}else if(k==='ArrowRight'||k==='ArrowLeft'){e.preventDefault();const[i,u]=where(T);if(k==='ArrowRight')i<SHOTS.length-1?go(i+1):finish(true);else go(u>2.2?i:i-1);}}
function finish(skip){if(!run)return;run=false;cancelAnimationFrame(raf);removeEventListener('keydown',key,true);removeEventListener('resize',size);if(hooks.covered){const f=hooks.covered;hooks.covered=null;f();}if(hooks.opening){const f=hooks.opening;hooks.opening=null;f();}A.end();text(cap,'');text(big,'');
 const f=()=>{el.hidden=true;el.classList.remove('bye');for(const j in tex)drop(+j);const x=gl&&gl.getExtension('WEBGL_lose_context');x&&x.loseContext();gl=null;cv.remove();cv=$('canvas','');cv.setAttribute('aria-hidden','true');el.prepend(cv);};
 if(skip){el.classList.add('bye');setTimeout(f,650);}else f();const d=done;done=null;d&&d(skip?'skip':'end');}
// ---------- sound: everything is made here, no recordings ----------
let blocked=false; // the browser kept us silent: the first click starts the tale from its first word
const A={x:null,off:false,bus:null,vs:null,vk:'',vb:{},
 unlock(){if(A.off)return;try{A.x=A.x||A.make();if(A.x.state!=='running'&&!held)A.x.resume().then(lab).catch(()=>{});lab();}catch(e){}},
 make(){const x=new(window.AudioContext||window.webkitAudioContext)(),b=x.createBuffer(1,x.sampleRate*3,x.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.03*w)/1.03;d[i]=w*.35+l*2.2;}A.n=b;
  // a stone hall for the echo
  const iv=x.createBuffer(2,x.sampleRate*2.8,x.sampleRate);for(let c=0;c<2;c++){const q=iv.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,2.7);}
  A.m=x.createGain();A.m.gain.value=.8;const cp=x.createDynamicsCompressor();A.m.connect(cp).connect(x.destination);A.dk=x.createGain();A.dk.connect(A.m);A.vo=x.createGain();A.vo.gain.value=1.15;A.vo.connect(A.m);A.rv=x.createConvolver();A.rv.buffer=iv;const rg=x.createGain();rg.gain.value=.34;A.rv.connect(rg).connect(A.m);const vr=x.createGain();vr.gain.value=.10;A.vo.connect(vr).connect(A.rv);A.vb={};A.vs=null;A.vk='';
  const mk=(ty,f,q)=>{const s=x.createBufferSource();s.buffer=b;s.loop=true;const fl=x.createBiquadFilter();fl.type=ty;fl.frequency.value=f;fl.Q.value=q;const g=x.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(A.dk);s.start(0,Math.random()*2);return g;};A.pen=mk('bandpass',3400,1.1);A.rain=mk('highpass',1800,.4);A.wat=mk('lowpass',520,.6);A.fire=mk('bandpass',900,.5);x.onstatechange=lab;return x;},
 out(g){g.connect(A.bus);g.connect(A.br);},
 shot(s,u){const x=A.x;if(!x||A.off||x.state!=='running'){A.pend=[s,u];return;}const t=x.currentTime;if(A.bus){const o=A.bus,r=A.br;o.gain.setTargetAtTime(0,t,.45);r.gain.setTargetAtTime(0,t,.5);setTimeout(()=>{o.disconnect();r.disconnect();},3200);}A.bus=x.createGain();A.br=x.createGain();A.bus.gain.setValueAtTime(0,t);A.bus.gain.linearRampToValueAtTime(1,t+.9);A.bus.connect(A.dk);A.br.connect(A.rv);A.pend=null;A.music(s.m,t,s.d-u,u);for(const[a,n]of s.fx||[])if(a>=u-.05)A.fx(n,t+a-u);},
 tick(s,u,ink){const x=A.x;if(!x)return;if(A.pend&&x.state==='running'&&!A.off)A.shot(s,u);const t=x.currentTime,go=(g,v,k=.25)=>g.gain.setTargetAtTime(v,t,k);go(A.pen,ink>0&&ink<1&&!held?.020+.030*Math.pow(.5+.5*Math.sin(u*19+Math.sin(u*7)*3),2):0,.05);go(A.rain,s.rain?.085*s.rain:0,.6);go(A.wat,s.flow?.16*s.flow+.03:0,.7);go(A.fire,s.burn&&u>s.d-3.4?.22:s.l?.018:0,.5);
  if((s.l||s.burn)&&Math.random()<.045){const o=x.createBufferSource(),g=x.createGain(),f=x.createBiquadFilter();o.buffer=A.n;f.type='highpass';f.frequency.value=2200;g.gain.setValueAtTime(.05+.07*Math.random(),t);g.gain.exponentialRampToValueAtTime(.0005,t+.03);o.connect(f).connect(g).connect(A.m);o.start(t,Math.random()*2);o.stop(t+.05);}},
 // his lines: unpacked one picture ahead, started where the picture's clock stands, music steps back while he talks
 load(s){const x=A.x;if(!x||!s)return;s.c.forEach((_,i)=>{const k=s.k+'_'+i;if(A.vb[k]||!VO[k])return;A.vb[k]=1;x.decodeAudioData(buf(VO[k][1]).buffer).then(b=>{A.vb[k]=b;}).catch(()=>{});});},
 hush(){if(A.vs){const s=A.vs,x=A.x;A.vs=null;try{s.g.gain.setTargetAtTime(0,x.currentTime,.03);s.stop(x.currentTime+.15);}catch(e){}}A.vk='';},
 speak(s,u){const x=A.x;if(!x)return;if(A.off||x.state!=='running'||u<0)return;const n=SHOTS.indexOf(s);A.load(s);A.load(SHOTS[n+1]);let on=false;
  for(let i=0;i<s.c.length;i++){const k=s.k+'_'+i,b=A.vb[k],a=s.ct[i][0],o=u-a;if(!b||b===1||o<0||o>b.duration)continue;on=true;if(A.vk===k)break;A.hush();A.vk=k;const v=x.createBufferSource(),g=x.createGain();v.buffer=b;v.g=g;g.gain.setValueAtTime(o>.12?0:1,x.currentTime);if(o>.12)g.gain.linearRampToValueAtTime(1,x.currentTime+.08);v.connect(g).connect(A.vo);v.start(0,o>.12?o:0);A.vs=v;break;}
  A.dk.gain.setTargetAtTime(on?.50:1,x.currentTime,on?.12:.5);},
 end(){const x=A.x;if(!x)return;A.hush();A.pend=null;const t=x.currentTime;A.m.gain.setTargetAtTime(0,t,.5);A.x=null;setTimeout(()=>x.close().catch(()=>{}),2600);},
 tone(f,t,d,v,o={}){const x=A.x,g=x.createGain(),fl=x.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.c||1800;for(const[k,a]of o.h||[[1,1]]){const s=x.createOscillator(),h=x.createGain();s.type=o.w||'sine';s.frequency.value=f*k;s.detune.value=(Math.random()-.5)*(o.de||4);h.gain.value=a;if(o.vib){const l=x.createOscillator(),m=x.createGain();l.frequency.value=4.8+Math.random();m.gain.setValueAtTime(0,t);m.gain.linearRampToValueAtTime(f*k*.007*o.vib,t+Math.min(.8,d*.5));l.connect(m).connect(s.frequency);l.start(t);l.stop(t+d+.6);}s.connect(h).connect(fl);s.start(t);s.stop(t+d+.6);}
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.at??.12));g.gain.setTargetAtTime(v*(o.su??.75),t+(o.at??.12),.3);g.gain.setTargetAtTime(0,t+d,o.re||.18);fl.connect(g);A.out(g);},
 // reed flute: a soft tone with breath in it
 flute(f,t,d,v=.10){A.tone(f,t,d,v,{h:[[1,1],[2,.22],[3,.08]],vib:1,at:.09,c:2600});const x=A.x,s=x.createBufferSource(),b=x.createBiquadFilter(),g=x.createGain();s.buffer=A.n;s.loop=true;b.type='bandpass';b.frequency.value=f*2;b.Q.value=3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*.35,t+.05);g.gain.setTargetAtTime(v*.12,t+.08,.1);g.gain.setTargetAtTime(0,t+d,.1);s.connect(b).connect(g);A.out(g);s.start(t);s.stop(t+d+.6);},
 pad(f,t,d,v=.035){for(const k of[1,1.5,2])A.tone(f*k,t,d,v/k,{w:'sawtooth',h:[[1,.6],[1.004,.5]],at:1.6,re:.8,c:520+f,de:8});},
 beat(t,v=.5,hi=0){const x=A.x,o=x.createOscillator(),g=x.createGain();o.frequency.setValueAtTime(hi?310:150,t);o.frequency.exponentialRampToValueAtTime(hi?190:62,t+.11);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+(hi?.16:.42));o.connect(g);A.out(g);o.start(t);o.stop(t+.5);const s=x.createBufferSource(),f=x.createBiquadFilter(),h=x.createGain();s.buffer=A.n;f.type='bandpass';f.frequency.value=hi?2300:700;h.gain.setValueAtTime(v*.5,t);h.gain.exponentialRampToValueAtTime(.001,t+.05);s.connect(f).connect(h);A.out(h);s.start(t,Math.random()*2);s.stop(t+.08);},
 noise(t,d,v,ty,f0,f1,q=.7){const x=A.x,s=x.createBufferSource(),f=x.createBiquadFilter(),g=x.createGain();s.buffer=A.n;s.loop=true;f.type=ty;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.06,d*.2));g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g);A.out(g);s.start(t,Math.random());s.stop(t+d+.05);},
 music(m,t,d,u){const D=146.83,sc={alone:[0,1,3,5,7,8,10],dark:[0,1,3,6,7,8,11],wonder:[0,2,3,5,7,9,10],warm:[0,2,4,5,7,9,11],glory:[0,2,4,7,9,12,14],drums:[0,1,3,5,7,8,10],silence:[0,1,5,7,8,12,13]}[m]||[0,3,5,7,10,12,15],hz=n=>D*Math.pow(2,n/12),t0=t+.5;
  A.pad(hz(m==='glory'||m==='warm'?-12:-24),t,d+.4,m==='silence'?.018:m==='drums'?.030:.036);if(m==='glory'){A.pad(hz(-5),t+d*.35,d*.6,.024);A.pad(hz(-8),t+d*.6,d*.4,.018);}if(m==='dark')A.pad(hz(-23),t+d*.4,d*.5,.018);
  // short phrases that wander down the scale and rest
  let q=t0+(m==='drums'?.6:.9),i=m==='glory'?2:4;const nn=m==='silence'?3:m==='drums'?4:99;let n=0;while(q<t+d-1.6&&n<nn){const L=m==='glory'?.42:.62,k=[1,1,2,1,3][Math.random()*5|0]*L;i=cl(i+[-2,-1,-1,1,1,2][Math.random()*6|0],0,6);if(m!=='drums')A.flute(hz(sc[i]+12),q,k*.92,m==='silence'?.05:.075);else A.tone(hz(sc[i]),q,k,.05,{w:'sawtooth',c:900,at:.05,vib:1});q+=k;n++;if(Math.random()<.24)q+=L*1.6;}
  if(m==='drums'){let b=t0,j=0;const pt=[1,0,2,2,1,0,2,0,1,2,0,2,1,2,2,2];while(b<t+d-.8){const p=pt[j++%16];if(p)A.beat(b,(p===1?.42:.20)*Math.min(1,.45+j/22),p===2);b+=.232;}}else if(m==='glory'){for(let b=t0,j=0;b<t+d-1;b+=.93,j++)A.beat(b,j%4?.10:.22,j%4===2);}
  if(m==='warm'||m==='wonder')for(let b=t0+.4;b<t+d-1.5;b+=1.24)A.pluck(hz(sc[[0,2,4,2][Math.round((b-t0)/1.24)%4]]),b,.055);},
 pluck(f,t,v){A.tone(f,t,.02,v,{h:[[1,1],[2,.5],[3.01,.3],[4.02,.16]],at:.004,su:.6,re:.5,c:2400});},
 fx(n,t){const x=A.x;if(n==='thunder'){A.noise(t,3.6,.8,'lowpass',620,60);}
  else if(n==='whip'){A.noise(t-.22,.22,.12,'bandpass',500,3800,2);A.noise(t,.16,.9,'highpass',2600,1200);A.beat(t,.35,1);}
  else if(n==='thud'){A.beat(t,.7);A.noise(t+.02,.3,.25,'lowpass',900,200);}
  else if(n==='brick'){A.beat(t,.34,1);A.noise(t,.22,.32,'bandpass',900,420,1.4);}
  else if(n==='splash'){A.noise(t,1.1,.30,'bandpass',1500,500,.6);for(let i=0;i<9;i++)A.tone(700+Math.random()*900,t+.35+i*.11+Math.random()*.08,.03,.022,{at:.004,re:.04});}
  else if(n==='hiss')A.noise(t,1.3,.10,'highpass',4200,5200);
  else if(n==='heart'){A.beat(t,.34);A.beat(t+.27,.22);}
  else if(n==='chime')[0,4,7,12,16].forEach((k,i)=>A.pluck(587.3*Math.pow(2,k/12),t+i*.13,.06));
  else if(n==='roar'||n==='trumpet'){const lo=n==='roar',g=x.createGain(),f=x.createBiquadFilter(),d=lo?1.9:1.4,b=lo?74:250;f.type='bandpass';f.frequency.setValueAtTime(lo?300:1100,t);f.frequency.linearRampToValueAtTime(lo?620:1300,t+.5);f.frequency.linearRampToValueAtTime(lo?240:900,t+d);f.Q.value=.9;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(lo?.55:.16,t+.16);g.gain.setValueAtTime(lo?.5:.14,t+d*.55);g.gain.exponentialRampToValueAtTime(.001,t+d);for(const k of[1,1.01,2.02,3]){const o=x.createOscillator(),l=x.createOscillator(),m=x.createGain();o.type='sawtooth';o.frequency.setValueAtTime(b*k,t);o.frequency.exponentialRampToValueAtTime(b*k*(lo?1.5:2.2),t+.25);o.frequency.exponentialRampToValueAtTime(b*k*(lo?.8:1.4),t+d);l.frequency.value=lo?24:31;m.gain.value=b*k*.13;l.connect(m).connect(o.frequency);o.connect(f);o.start(t);l.start(t);o.stop(t+d+.1);l.stop(t+d+.1);}f.connect(g);A.out(g);if(lo)A.noise(t,d,.35,'lowpass',500,160);}}
};
// ---------- is it true? every scene against the chronicle ----------
const TRUE=[
['38 : 17–20','වැස්සේ පාඩම් කරපු ළමයාට නයෙක් පෙණය ඉහළපු එක. එයා රජ වෙනවා කියලා මාමා හාමුදුරුවෝ හිතපු එක.'],
['38 : 24–26','පිරිලා ගිය ගෝණ ගඟ (අද කලා ඔය) ළඟදී මාමා කියපු වචන.'],
['38 : 42','ඒ ගඟ හරස් කරලා කලා වැව හැදුව එක.'],
['38 : 113–114','භාවනා කරපු හාමුදුරු නමට රජු පස් ගැස්සුව එක. රජුගේ මරණය ඒකේ විපාකයක් කියලයි පොත කියන්නේ.'],
['38 : 81–86','කසපහර, සේනාපතිගේ අම්මාව පිච්චුව එක, කාශ්‍යප රජකම ගත්ත එක, මුගලන් ඉන්දියාවට ගිය එක.'],
['38 : 95–97','කරත්තය එළවපු මිනිහා විලඳ (බැදපු හාල්) රජුත් එක්ක බෙදාගත්ත එක, රජු එයාට පත්‍රයක් දුන්න එක. එයාගේ නම පොතේ නෑ.'],
['38 : 103','කලා වැවට බැහැලා රජු කියපු දේ: මගේ මුළු වස්තුවම මේක තමයි.'],
['38 : 110–111','රජුව බිත්තියක තියලා මැටිවලින් වහපු එක.'],
['39 : 2–5','කාශ්‍යප බයෙන් ගලට ගිය එක, සිංහ හැඩේ පඩිපෙළ, ගලට නම වැටුණ හැටි, මුදුනේ මාලිගාව.'],
['39 : 19','පරලොව ගැනත් මුගලන් ගැනත් බයෙන් ජීවත් වුණ එක.'],
['39 : 20–27','දහඅට වෙනි අවුරුද්දේ මුගලන් ආපු එක, මඩ වගුර දැකලා ඇතාව හැරෙව්ව එක, හමුදාව කැඩුණ එක.'],
['39 : 38–41','පත්‍රය දැකලා මුගලන් අඬපු එක, රියදුරාව මුරකාරයා කළ එක, සීගිරියේ විහාර හාමුදුරුවරුන්ට දුන්න එක.']];
const lk=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
function sources(){if(!el)build();
 if(!src){src=$('div','',document.body);src.id='srcs';src.hidden=true;src.setAttribute('role','dialog');src.setAttribute('aria-modal','true');src.setAttribute('aria-label','කතාව ඇත්තද?');
  src.innerHTML=`<article tabindex="-1"><header><h2>${'කතාව ඇත්තද?'}</h2><button type="button">${'වහන්න'}</button></header>${[
  '<p>කතාව එන්නේ චූලවංසයෙන්. ඒක මහාවංසයේ දිගටම ලියපු කොටස. දර්ශන ඔක්කොම එහි 38 සහ 39 පරිච්ඡේදවල ඉංග්‍රීසි සහ සිංහල පරිවර්තන දෙකත් එක්ක සැසඳුවා.</p>',
  '<h3>පොතේ තියෙන දේ</h3>'].join('')}<dl>${TRUE.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${[
  '<h3>වෙන තැන්වලින් ගත්ත දේ</h3><p>සීගිරි ළඳුන් ගැන මේ පොතේ මොකුත් නෑ. සිතුවම් තාමත් ගලේ තියෙනවා, සාමාන්‍යයෙන් පිළිගන්නේ කාශ්‍යපගේ කාලේ ඇන්ද කියලා. 1831 අප්‍රේල් මාසේ සීගිරිය හොයන්න පිටත් වුණ හැටි Jonathan Forbes එයාගේම පොතේ 391 පිටුවේ ලියලා තියෙනවා.</p>',
  '<h3>අපි හිතලා දාපු දේ</h3><p>රියදුරාගේ වචන, හැමෝගෙම මූණු සහ ඇඳුම්, මාලිගාවල හැඩය. සිංහයාගේ මූණත් අනුමානයක්, අද ඉතිරි පාද විතරයි. කාශ්‍යප මැරුණේ තමන්ගේම කිනිස්සෙන් කියලා පොතේ තියෙනවා, අපි පෙන්නුවේ වැටුණ ඔටුන්න විතරයි.</p>',
  '<h3>හැමෝම එකඟ නෑ</h3><p>පොත ලිව්වේ හාමුදුරුවරු, සිද්ධිවලින් අවුරුදු 700කට විතර පස්සේ. රාජා ද සිල්වා කියන්නේ සීගිරිය මාලිගාවක් නෙවෙයි, ආරාමයක් කියලා. සිරි ගුණසිංහ කියන්නේ මාලිගාවක් කියලා, ඒත් කාශ්‍යප තාත්තාව මැරුවා කියන චෝදනාව හරිද කියලා එයත් අහනවා.</p>',
  '<h3>මූලාශ්‍ර</h3>'].join('')}<ul><li>${lk('https://archive.org/details/in.ernet.dli.2015.66463','Cūḷavaṃsa, Part I')}, W. Geiger, C. M. Rickmers, Pali Text Society, 1929</li><li>${[lk('https://pitaka.lk/books/mahavanshaya/3-38.html','මහාවංශය 38'),lk('https://pitaka.lk/books/mahavanshaya/3-39.html','මහාවංශය 39')].join(', ')}, pitaka.lk</li><li>${lk('https://archive.org/details/elevenyearsincey01forbuoft','Eleven Years in Ceylon, Vol. I')}, J. Forbes, 1840</li><li>${lk('https://www.sundaytimes.lk/080608/Plus/plus000011.html','Siri Gunasinghe')}, Sunday Times, 2008</li><li>${lk('https://www.colombotelegraph.com/index.php/unsettling-the-palace-narrative-dr-raja-de-silvas-monastic-theory-of-sigiriya/','Raja de Silva')}, Colombo Telegraph, 2026</li></ul>${
  '<p class="s">කටහඬ පරිගණකයකින් හදපු එකක්: '}${lk('https://huggingface.co/dialoglk/SinhalaVITS-TTS-M1','SinhalaVITS-TTS-M1')}, Dialog Axiata, Dialog–UoM Research Lab, MPL-2.0. ${'මිනිස් රූප: '}MakeHuman, CC0.</p></article>`;
  src.shut=()=>{src.hidden=true;removeEventListener('keydown',esc,true);if(src.go){src.go=false;hold(false);}back&&back.focus({preventScroll:true});};
  src.querySelector('button').onclick=src.shut;src.onclick=e=>{if(e.target===src)src.shut();};}
 back=document.activeElement;src.go=run&&!held;if(src.go)hold(true);src.hidden=false;addEventListener('keydown',esc,true);const a=src.firstChild;a.scrollTop=0;a.focus({preventScroll:true});}
const esc=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();src.shut();}else if(!e.ctrlKey&&!e.metaKey)e.stopPropagation();};
window.STORY={sources,VO,shots:SHOTS,total:TOTAL+PRE,A,t:()=>T,where:()=>where(T),running:()=>run,go,hold,
 // get the first pictures ready while the world is still loading
 warm(){if(!el)build();want(0);want(1);},
 // plays the tale; resolves with 'end', 'skip' or 'fail'
 play(h={}){if(run)return Promise.resolve('busy');if(!el)build();hooks={...h};T=0;cur=null;held=false;fail=false;if(!gl)try{initGL();}catch(e){console.warn('story:',e.message);gl=null;return Promise.resolve('fail');}
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(run)finish(true);},{once:true});el.hidden=false;el.classList.remove('bye','open','held');dots._i=-1;size();bPau.textContent='නවත්වන්න';A.off=h.sound===false;if(A.off)lab();else{A.unlock();lab();setTimeout(()=>{if(run&&!A.off&&(!A.x||A.x.state!=='running')){blocked=true;el.classList.add('mutehint');setTimeout(()=>el.classList.remove('mutehint'),16000);}},250);}want(0);want(1);run=true;last=performance.now();addEventListener('keydown',key,true);addEventListener('resize',size);raf=requestAnimationFrame(step);el.classList.add('wake');setTimeout(()=>el.classList.remove('wake'),6500);return new Promise(r=>done=r);},
 // one frame of one picture, for tests
 async at(i,u){if(!el)build();if(!gl)initGL();el.hidden=false;size();run=false;for(const j of[i-1,i])if(j>=0){const e=want(j);await e.w;while(e.ok<2&&!e.bad)up(e);}T=u<0&&!i?PRE+u:PRE+start(i)+u;for(const j in tex)if(+j<i-1||+j>i)drop(+j);const r=draw(T);gl.finish();return r;}};
if(!/[?&](shot|manual|quick)\b/.test(location.search))setTimeout(()=>window.STORY.warm(),0);
