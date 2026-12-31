// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
import {HF,NR,RC,RT,CP} from './world.js';
import {MEAN,DMEAN} from './assets.js';
const f=x=>Number(x).toFixed(5);
export const COMMON=`precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;
#define PI 3.14159265
#define sat(x) clamp(x,0.,1.)
uniform vec3 uLod;uniform vec2 uBolt;uniform float uPD;uniform float uTime,uFrame,uWet,uRain,uCloud,uDry,uFlash,uMist,uHaze,uGust,uQual,uSoft,uCloudT,uCB,uCT,uAmb;
uniform vec3 uSunDir,uSunCol,uSunReal,uCam;uniform vec4 uWind;uniform vec2 uRes,uORes;uniform float uMb;uniform mat4 uVP,uInvVP,uPrevVP;
uniform highp sampler2D tBN;uniform sampler2D tSky,tIrr,tHF,tDem,tRock,tCap,tGround,tWide,tPhoto,tSh0,tSh1,tSh2,tHist,tMic;uniform mat4 uPrevInv;uniform vec3 uPrevCam;uniform vec4 uMic;uniform vec2 uPat;uniform sampler3D tN3;uniform mat4 uShM[3];uniform vec3 uShT;
float ign(vec2 p){return fract(texelFetch(tBN,ivec2(p)&63,0).r+.61803399*mod(uFrame,256.));}
float ig2(vec2 p){return fract(texelFetch(tBN,ivec2(p+vec2(29.,41.))&63,0).r+.75487767*mod(uFrame,256.));}
vec3 neu(vec3 c){return mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.03,1.,.94),.5);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.1));}
vec2 dirUV(vec3 d){return vec2(atan(d.x,-d.z)/(2.*PI)+.5,.5+.5*sign(d.y)*sqrt(abs(d.y)));}
vec3 uvDir(vec2 u){float a=(u.x-.5)*2.*PI,s=u.y*2.-1.;float y=sign(s)*s*s;float r=sqrt(max(0.,1.-y*y));return vec3(sin(a)*r,y,-cos(a)*r);}
vec3 sky(vec3 d){return textureLod(tSky,dirUV(d),0.).rgb;}
vec3 irr(vec3 n){return textureLod(tIrr,dirUV(n),0.).rgb;}
vec4 n3(vec3 p){return texture(tN3,p);}
vec4 n30(vec3 p){return textureLod(tN3,p,0.);}
const vec2 RC=vec2(${f(RC.x)},${f(RC.z)});
float gustAt(vec2 x){vec2 q=x-uWind.xy*uGust;float g=n30(vec3(q*.0042,uTime*.004)).r*.65+n30(vec3(q*.013,.4)).g*.35;return smoothstep(.36,.78,g);}
float hfAt(vec2 p){vec2 u=(p-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});if(u.x>.001&&u.y>.001&&u.x<.999&&u.y<.999)return textureLod(tHF,u,0.).r;vec2 w=(p+${f(NR.half)})/${f(2*NR.half)};return textureLod(tDem,(w*${f(NR.N-1)}+.5)/${f(NR.N)},0.).r-3.5;}
vec2 capUV(vec2 p){return vec2((p.x-(${f(CP.x0)}))/${f(CP.s*911)},(${f(CP.n0)}+p.y)/${f(CP.s*1342)});}
float rockR(vec2 q,float y){return textureLod(tRock,vec2(atan(q.x,-q.y)/(2.*PI),(y-${f(RT.y0)})/${f(RT.y1-RT.y0)}),0.).r;}
// ---- ray tracing: exact terrain height field + radial surface of the rock + summit ruins
float gHit;
float mapRock(vec3 p){vec2 q=p.xz-RC;float r=length(q);if(r>135.||p.y>185.)return max(r-128.,p.y-172.);float d=(r-rockR(q,p.y))*.5;float c=p.y-textureLod(tCap,capUV(p.xz),0.).r;return p.y>140.?max(d,c*.7):d;}
float mapAll(vec3 p){float g=(p.y-hfAt(p.xz))*.62,k=mapRock(p);gHit=k<g?1.:0.;return min(g,k);}
float traceAll(vec3 o,vec3 d,float t,float tmax,int n){for(int i=0;i<n;i++){vec3 p=o+d*t;float m=mapAll(p);if(m<.03+.0012*t)return t;t+=clamp(m,.14+.006*t,70.);if(t>tmax||(p.y>190.&&d.y>0.))return -1.;}return -1.;}
float shadowRock(vec3 o,vec3 d,float t0,int n){ // soft visibility of the sun past the rock only
 vec2 oc=o.xz-RC;float a=dot(d.xz,d.xz),b=dot(oc,d.xz),c=dot(oc,oc)-112.*112.;float D=b*b-a*c;if(D<0.||a<1e-5)return 1.;D=sqrt(D);float t1=(-b+D)/a;if(t1<0.)return 1.;float t=max(t0,(-b-D)/a);if(o.y+d.y*t>168.&&d.y>=0.)return 1.;
 float v=1.;for(int i=0;i<n;i++){vec3 p=o+d*t;if(p.y>168.&&d.y>=0.||t>t1)break;float m=mapRock(p);v=min(v,.5+m/(.012*t+.05));if(v<=0.)return 0.;t+=clamp(m*1.75,.2+.009*t,40.);}return smoothstep(0.,1.,v);}
float sunTrace(vec3 P,vec3 N,vec2 px){vec3 L=uSunDir;float a=ign(px)*2.*PI,r=sqrt(ig2(px))*uSoft;vec3 t=normalize(cross(L,vec3(.31,.2,.9))),b=cross(L,t);L=normalize(L+(t*cos(a)+b*sin(a))*r);vec3 o=P+N*(.12+.0008*distance(P,uCam));
 if(traceAll(o,L,.15,150.,int(uQual>1.5?34.:24.))>0.)return 0.;return shadowRock(o,L,150.,22);}
float shMap(sampler2D m,vec3 c,vec2 px,float r,float bias){if(any(lessThan(c.xy,vec2(.003)))||any(greaterThan(c.xy,vec2(.997)))||c.z>1.)return -1.;float s=0.,a0=ign(px)*6.283;for(int i=0;i<5;i++){float a=a0+float(i)*2.39996,q=sqrt((float(i)+.5)/5.)*r;s+=step(c.z-bias,textureLod(m,c.xy+vec2(cos(a),sin(a))*q,0.).r);}return s*.2;}
// the three maps melt into each other: near its edge each one hands over to the next, pixel by pixel
bool shEnd(vec2 c,float w,float n){vec2 e=min(c,1.-c);return min(e.x,e.y)<w*n;}
float shadowTrees(vec3 P,vec2 px){float r,n=ign(px+13.);vec3 c=(uShM[0]*vec4(P,1.)).xyz;if(!shEnd(c.xy,.10,n)){r=shMap(tSh0,c,px,1.6/2048.,.0009);if(r>=0.)return r;}c=(uShM[1]*vec4(P,1.)).xyz;if(!shEnd(c.xy,.26,n)){r=shMap(tSh1,c,px,1.4/2048.,.0012);if(r>=0.)return r;}c=(uShM[2]*vec4(P,1.)).xyz;if(shEnd(c.xy,.10,n))return 1.;r=shMap(tSh2,c,px,1.3/2048.,.0016);return r>=0.?r:1.;}
float sunGap(vec3 P){vec2 q=P.xz-uSunDir.xz/max(uSunDir.y,.22)*P.y;return n30(vec3(q*.075,.31)).g*.50+n30(vec3(q*.21,.77)).r*.32+n30(vec3(q*.62,.13)).b*.18;}
float cloudMap(vec2 x){vec2 q=x-uWind.xy*uCloudT;return n30(vec3(q*4.3e-5,.37)).r*.58+n30(vec3(q*1.3e-4,.71)).r*.42;}
float cloudCov(vec2 x){float th=mix(.78,-.1,uCloud);return smoothstep(th,th+.42,cloudMap(x));}
float cloudShade(vec3 P){vec3 L=uSunDir;float t=(uCB+350.-P.y)/max(L.y,.12);float c=cloudCov(P.xz+L.xz*t);return mix(1.,.07,smoothstep(.12,.75,c)*smoothstep(.05,.35,uCloud));}
vec3 gi1(vec3 P,vec3 N,vec2 px){
 float u=ign(px+vec2(11.,3.)),v=ig2(px+vec2(17.,5.));float a=u*6.2832,r=sqrt(v);vec3 t=normalize(abs(N.y)<.9?cross(N,vec3(0,1,0)):cross(N,vec3(1,0,0))),b=cross(N,t);vec3 d=normalize(t*cos(a)*r+b*sin(a)*r+N*sqrt(1.-v+1e-3));
 float h=traceAll(P+N*.25,d,.2,60.,int(uQual>1.5?18.:13.));
 if(h<0.)return PI*neu(d.y>0.?sky(d):sky(vec3(d.x,.02,d.z))*.5);
 vec3 q=P+d*h,al=gHit>.5?vec3(.17,.12,.08):vec3(.13,.12,.06);float s=traceAll(q+uSunDir*.8,uSunDir,.5,90.,10)>0.?0.:1.;
 return al*(uSunCol*s*.45*sat(uSunDir.y*2.+.25)*cloudShade(q)+irr(-d)*.55);}
vec3 giTrace(vec3 P,vec3 N,vec2 px){if(uQual<.5)return irr(N)*.75;vec3 a=gi1(P,N,px);if(uQual>1.5&&distance(P,uCam)<9.)a=(a+gi1(P,N,px+vec2(37.,23.)))*.5;return a;}
// reflections: march the previous frame, whose alpha holds the distance to the eye
vec4 ssr(vec3 P,vec3 N,vec3 R,float t,int n,float k){for(int i=0;i<n;i++){vec3 p=P+R*t;vec4 c=uPrevVP*vec4(p,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(any(lessThan(u,vec2(.002)))||any(greaterThan(u,vec2(.998))))break;vec4 h=texelFetch(tHist,ivec2(u*uORes),0);vec3 e=p-uPrevCam;float b=length(e);if(b>h.a&&b-h.a<max(.3,t*.24)&&dot(uPrevCam+e/b*h.a-P,N)>.04){vec2 f=smoothstep(vec2(.5),vec2(.42),abs(u-.5));return vec4(min(h.rgb,vec3(40.)),f.x*f.y);}t*=k;t+=.04;if(t>900.)break;}return vec4(0.);}
vec4 micAt(vec2 p){vec2 q=abs(p-uMic.xy);return uMic.w>-.5&&max(q.x,q.y)<uMic.z*.498?textureLod(tMic,p/uMic.z,0.):vec4(0.);}
float capG0(vec2 p,float gr){return smoothstep(.45,.60,n30(vec3(p*.085,.33)).g*.45+n30(vec3(p*.31,.2)).g*.25+gr*.42+n30(vec3(p*.021,.7)).r*.22-uDry*.05-.015);}
float capGrass(vec2 p,float g){float a=capG0(p,g),b=n30(vec3(p*.040,.83)).g*.50+n30(vec3(p*.13,.27)).r*.32+n30(vec3(p*.47,.61)).g*.18;return max(a,smoothstep(.435,.545,b)*(.84+.16*g));}
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(PI*d*d);}
vec3 lit(vec3 P,vec3 N,vec3 V,vec3 al,float ro,float f0,float vis,vec3 E){
 vec3 L=uSunDir,H=normalize(L+V);float nl=max(dot(N,L),0.),nv=max(dot(N,V),mix(.02,.3,smoothstep(.1,.36,ro))),nh=max(dot(N,H),0.),vh=max(dot(V,H),0.);float F=f0+(max(1.-ro,f0)-f0)*pow(1.-vh,5.);
 float k=ro*ro*.5+.02,G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 c=al/PI*(uSunCol*nl*vis+E);c+=uSunCol*min(ggx(nh,ro)*G*F,mix(12.,.06,smoothstep(.35,.8,ro)))*nl*vis;
 vec3 R=reflect(-V,N);float Fe=f0+(max(1.-ro,f0)-f0)*pow(1.-nv,5.);c+=mix(neu(sky(normalize(vec3(R.x,max(R.y,.03),R.z)))),E/PI,ro)*Fe*sat(dot(E,vec3(.33))/max(dot(irr(vec3(0,1,0)),vec3(.33)),1e-4))*(1.-ro*.7);return c;}
`;
export const VS_FS=`precision highp float;in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const VSTD=`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec3 normal;out vec3 vP;out vec3 vN;`;

// ---------- sky ----------
export const SKY_LUT=COMMON+`in vec2 vUv;out vec4 o;uniform float uTurb;uniform vec3 uNight;
vec2 rs(vec3 p,vec3 d,float r){float b=dot(p,d),c=dot(p,p)-r*r,D=b*b-c;if(D<0.)return vec2(1e9,-1e9);D=sqrt(D);return vec2(-b-D,-b+D);}
const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6),bO=vec3(.65e-6,1.88e-6,.085e-6);
void main(){vec3 d=uvDir(vUv),L=uSunReal;bool below=d.y<0.;vec3 dd=below?normalize(vec3(d.x,.004,d.z)):d;float Re=6.36e6,Ra=6.42e6;vec3 p=vec3(0.,Re+300.,0.);float tm=rs(p,dd,Ra).y;const int N=28;float bM=4.2e-6*uTurb;vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.),MS=vec3(0.);float t0=0.;
 for(int i=0;i<N;i++){float t1=tm*pow(float(i+1)/float(N),2.),ds=t1-t0,t=(t0+t1)*.5;t0=t1;vec3 q=p+dd*t;float h=length(q)-Re;float dR=exp(-h/8000.),dM=exp(-h/1200.),dO=max(0.,1.-abs(h-25000.)/15000.);vec3 s=(bR*dR+bM*1.1*dM+bO*dO)*ds;od+=s*.5;vec3 T=exp(-od);od+=s*.5;
  vec2 g=rs(q,L,Re);float sh=(g.x>0.&&g.x<1e8)?0.:1.;vec3 ol=vec3(0.);float tl=rs(q,L,Ra).y;for(int j=0;j<7;j++){float b=tl*(float(j)+.5)/7.;float hh=length(q+L*b)-Re;ol+=(bR*exp(-hh/8000.)+bM*1.1*exp(-hh/1200.)+bO*max(0.,1.-abs(hh-25000.)/15000.))*tl/7.;}
  vec3 Ts=exp(-min(ol,vec3(60.)))*sh;R+=T*Ts*dR*ds;M+=T*Ts*dM*ds;MS+=T*(bR*dR+bM*dM)*ds*(exp(-min(ol*.35,vec3(60.))))*smoothstep(-.12,.12,L.y);}
 float mu=dot(dd,L),g=.78;float pR=3./(16.*PI)*(1.+mu*mu),pM=3./(8.*PI)*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=20.*(R*bR*pR+M*bM*pM+MS*.055)+uNight*(.35+.65*dd.y);
 float lum=dot(c,vec3(.25,.6,.15));float up=20.*(.018+.085*pow(sat(L.y),.8))*smoothstep(-.12,.1,L.y);vec3 grey=vec3(.95,1.,1.08)*(up*(.55+.5*dd.y)*mix(1.,.5,uRain))+uNight;
 c=mix(c,mix(vec3(lum),grey,.75),smoothstep(.45,.97,uCloud)*.92);c+=uFlash*vec3(.15,.18,.28)*(.4+dd.y);
 if(below){vec3 gE=uSunCol*max(uSunDir.y,0.)*mix(1.,.15,uCloud)+c*2.2;vec3 gc=vec3(.075,.105,.04)*gE/PI;c=mix(c,gc,smoothstep(0.,-.12,d.y));}
 o=vec4(max(c,0.),1.);}`;
export const IRR=COMMON+`in vec2 vUv;out vec4 o;void main(){vec3 n=uvDir(vUv);vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);vec3 s=vec3(0.);const int N=96;for(int i=0;i<N;i++){float u=(float(i)+.5)/float(N),a=float(i)*2.39996,r=sqrt(u);s+=min(sky(normalize((t*cos(a)+b*sin(a))*r+n*sqrt(1.-u))),vec3(6.));}o=vec4(neu(s*PI/float(N)),1.);}`;

// ---------- scanned surface detail with ray marched self shadowing ----------
export const DETAIL=`
uniform highp sampler2DArray tDet,tDetN;const vec3 DM[${DMEAN.length}]=vec3[${DMEAN.length}](${DMEAN.map(m=>`vec3(${m.map(f).join()})`).join()});struct Dt{vec3 c;vec3 n;float h;float s;};
// one projection axis per pixel, picked with blue noise and blended by the temporal filter
Dt det(vec3 P,vec3 N,vec3 px,vec3 py,float sc,float ly,float seed,float amp,bool sh){vec3 w=pow(abs(N),vec3(10.));w/=w.x+w.y+w.z;float r=ign(gl_FragCoord.xy+seed);int ax=r<w.x?0:(r<w.x+w.y?1:2);
 vec2 u,dx,dy,l;if(ax==0){u=P.zy;dx=px.zy;dy=py.zy;l=uSunDir.zy;}else if(ax==1){u=P.xz;dx=px.xz;dy=py.xz;l=uSunDir.xz;}else{u=P.xy;dx=px.xy;dy=py.xy;l=uSunDir.xy;}
 u=u/sc+seed*.137;dx*=.72*uMb/sc;dy*=.72*uMb/sc;Dt d;d.c=textureGrad(tDet,vec3(u,ly),dx,dy).rgb;d.c/=DM[int(ly+.5)];vec3 t=textureGrad(tDetN,vec3(u,ly),dx,dy).rgb;vec2 n=t.xy*2.-1.;d.n=ax==0?vec3(0.,-n.y,n.x):ax==1?vec3(n.x,0.,-n.y):vec3(n.x,-n.y,0.);d.h=t.z;d.s=1.;
 if(sh){float nl=max(dot(N,uSunDir),.06),L=min(amp/nl,amp*7.),j=ign(gl_FragCoord.xy+seed+31.);float h0=t.z*amp,lo=log2(max(length(dx),length(dy))*float(textureSize(tDetN,0).x)+1e-6);for(int i=0;i<7;i++){float s=L*(float(i)+j)/7.;s*=s/L*.5+.5;float h=textureLod(tDetN,vec3(u+l*s/sc,ly),lo).b*amp;d.s=min(d.s,1.-sat((h-h0-nl*s-amp*.02)/(amp*.10)));}}
 return d;}
`;
// ---------- materials ----------
const ROCK=`
float gS,gC;uniform sampler2D tRkC;
float rkL(vec3 p){return n30(p*vec3(.043,.052,.043)).r*1.5+n30(p*.13).g*.42;}
// metre-sized bumps throw real shadows: march the relief towards the sun
float rkSh(vec3 P,vec3 N,float dist){float nl=max(dot(N,uSunDir),.02),h0=rkL(P)*1.15,j=ign(gl_FragCoord.xy+11.),s=.12+.2*j,v=1.;vec3 T=uSunDir-N*dot(N,uSunDir);for(int i=0;i<7;i++){float h=rkL(P+T*s)*1.15;v=min(v,1.-sat((h-h0-nl*s-.02)/(.05+.07*s)));if(v<=0.)break;s*=1.86;}return mix(v,1.,smoothstep(700.,1400.,dist));}
float rkH(vec3 p){float a=n3(p*vec3(.043,.052,.043)).r*1.5+n3(p*.13).g*.42+n3(p*vec3(.41,.30,.41)).r*.10+n3(p*1.35).g*.04;return a+n3(p*4.3).r*.012;}
vec3 lumi(vec3 c,float k){return mix(vec3(dot(c,vec3(.34))),c,k);}
// scanned stone wrapped round the cliff (one projection, so nothing is blurred by blending)
Dt detR(vec3 T,vec3 Ng,vec2 u,vec2 dx,vec2 dy,float sc,float ly,float seed,float amp,bool sh){u=u/sc+vec2(0.,seed*.137);dx*=.72*uMb/sc;dy*=.72*uMb/sc;Dt d;d.c=textureGrad(tDet,vec3(u,ly),dx,dy).rgb/DM[int(ly+.5)];vec3 t=textureGrad(tDetN,vec3(u,ly),dx,dy).rgb;vec2 n=t.xy*2.-1.;d.n=T*n.x-vec3(0.,n.y,0.);d.h=t.z;d.s=1.;
 if(sh){float nl=max(dot(Ng,uSunDir),.06),L=min(amp/nl,amp*7.),j=ign(gl_FragCoord.xy+seed+31.);vec2 l=vec2(dot(uSunDir,T),uSunDir.y);float h0=t.z*amp,lo=log2(max(length(dx),length(dy))*float(textureSize(tDetN,0).x)+1e-6);for(int i=0;i<7;i++){float s=L*(float(i)+j)/7.;s*=s/L*.5+.5;float h=textureLod(tDetN,vec3(u+l*s/sc,ly),lo).b*amp;d.s=min(d.s,1.-sat((h-h0-nl*s-amp*.02)/(amp*.10)));}}
 return d;}
// sheets that split off the cliff, each hanging a little over the one below: x own lip, y lip above, z metres above own lip, w metres below the next
vec4 folds(vec3 P,float lam,float seed){float w=(n3(P*vec3(.0072,.004,.0072)+seed).r-.5)*2.9+(n3(P*vec3(.021,.012,.021)+seed).g-.5)*.34+(n3(P*vec3(.11,.07,.11)+seed).g-.5)*.10,v=P.y/lam+w,k=floor(v),f=v-k;vec2 a=vec2(n30(vec3(P.x*.021,k*.37+seed,P.z*.021)).r,n30(vec3(P.x*.021,k*.37+.37+seed,P.z*.021)).r);a=smoothstep(.40,.68,a);return vec4(a,f*lam,(1.-f)*lam);}
// colour of the cliff: photographs wrapped round the rock, sharpened with scanned stone and fine run-off streaks
void rockMat(vec3 P,vec3 Ng,float dist,out vec3 al,out vec3 N,out float ro){
 float e=max(.16,dist*.0011);float h=rkH(P);vec3 g=vec3(rkH(P+vec3(e,0,0)),rkH(P+vec3(0,e,0)),rkH(P+vec3(0,0,e)))-h;g/=e;g-=Ng*dot(g,Ng);N=normalize(Ng-g*.40*exp(-dist*.0006));
 vec3 px=dFdx(P),py=dFdy(P);vec2 q=P.xz-RC;float r2=dot(q,q)+1e-3,r1=sqrt(r2),ang=atan(q.x,-q.y);vec3 Ta=vec3(-q.y/r1,0.,q.x/r1);
 vec2 du=vec2((-q.y*px.x+q.x*px.z)/r2,px.y),dv=vec2((-q.y*py.x+q.x*py.z)/r2,py.y),cx=vec2(du.x*77.35,du.y),cy=vec2(dv.x*77.35,dv.y),cv=vec2(ang*77.35,P.y);
 bool cyl=Ng.y<.6+(ign(gl_FragCoord.xy+17.)-.5)*.24,sh=dot(Ng,uSunDir)>0.;float f1=exp(-dist*.0065),f2=exp(-dist*.0013);Dt a1,a2;
 if(cyl){a1=detR(Ta,Ng,cv,cx,cy,2.7,0.,3.,.09,sh&&dist<170.);a2=detR(Ta,Ng,cv,cx,cy,13.5,1.,17.,.5,sh&&dist<650.);}else{a1=det(P,Ng,px,py,2.7,0.,3.,.09,sh&&dist<170.);a2=det(P,Ng,px,py,13.5,1.,17.,.5,sh&&dist<650.);}
 // the photograph follows the scanned relief, so stains break on the stone instead of fading softly
 vec2 wa=(vec2(n3(P*vec3(.09,.05,.09)).g,n3(P*vec3(.31,.17,.31)).r)-.5),wd=vec2(dot(a2.n,Ta),a2.n.y)*.55+vec2(dot(a1.n,Ta),a1.n.y)*.16*f1;
 vec2 cu=vec2(ang/(2.*PI)+wa.x*.0016+wa.y*.0008+wd.x/486.,(170.-P.y)/156.+wa.y*.006+wd.y/156.);
 vec2 dx=vec2(du.x/(2.*PI),-du.y/156.),dy=vec2(dv.x/(2.*PI),-dv.y/156.);
 vec3 c=textureGrad(tRkC,cu,dx*.7*uMb,dy*.7*uMb).rgb/1.6;{vec2 ts=vec2(textureSize(tRkC,0));float lo=max(log2(max(length(dx*ts),length(dy*ts))),0.)+2.3;vec3 cb=textureLod(tRkC,cu,lo).rgb/1.6;c=max(c+(c-cb)*.55,c*.4);
  float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l)*vec3(1.13,.995,.80),c,mix(.55,1.1,smoothstep(.28,.62,(c.r-c.b)/(c.r+.01))));c=max(c,0.);c.g=min(c.g,c.r*.98);c.b=min(c.b,c.g*mix(.60,.86,smoothstep(.68,.90,c.g/(c.r+1e-4))));}
 float wx=n3(P*.011).r*6.;vec3 s=vec3(P.x+wx,P.y,P.z-wx);
 float s3=n3(vec3(s.x*.19,s.y*.0085,s.z*.19)+.6).g,s4=n3(vec3(s.x*.61,s.y*.022,s.z*.61)).r,s6=n3(vec3(s.x*1.9,s.y*.07,s.z*1.9)+.2).g;
 float steep=1.-smoothstep(.45,.8,Ng.y),pt=n3(P*.028+.5).r,pf=n3(P*.21).r,mi=n3(P*1.9).g;
 // run-off: dark algae and pale salt, finer than the photograph can show
 float rn=smoothstep(.40,.60,n3(P*vec3(.030,.016,.030)+.15).r*.75+pf*.25);rn=mix(.12,1.,rn);float gy=P.y+(n3(P*.045+.4).g-.5)*9.,gb=n3(vec3(P.x*.045,gy*.55,P.z*.045)).g*.55+n3(vec3(P.x*.10,gy*1.7,P.z*.10)+.3).r*.45;c*=1.+(gb-.5)*1.15*(1.-.65*rn)*steep*exp(-dist*.0022);float nr=exp(-dist*.004);float dkp=smoothstep(.16,.05,dot(c,vec3(.3,.55,.15)));
 float bk=smoothstep(.5,.72,s3*.35+s4*.4+s6*.25)*steep;c*=mix(1.,.52,bk*rn*(.35+.5*dkp)*(.35+.65*nr));
 float wh=smoothstep(.6,.8,s4*.45+s3*.35+(1.-s6)*.2)*steep;c=mix(c,c*1.32+vec3(.022,.02,.016),wh*rn*.5*(1.-dkp*.6));
 vec3 top=mix(vec3(.082,.071,.062),vec3(.235,.185,.125),smoothstep(.42,.62,pf*.5+pt*.5));{float ve=smoothstep(.44,.60,n3(P*.17+.2).g*.5+n3(P*.61).r*.3+mi*.2);top=mix(top,mix(vec3(.050,.070,.018),vec3(.150,.135,.055),smoothstep(.35,.65,n3(P*.33).b))*(.55+.9*mi),ve*.85);}c=mix(c,top,(1.-steep)*.85*smoothstep(150.,120.,P.y));
 gS=1.;gC=1.;
 // lips, their shadow, the ochre stone they keep dry and the black drips that run from them
 if(steep>.02){vec4 F1=folds(P,10.5,.13),F2=folds(P,3.9,.57);F2.xy*=exp(-dist*.0032)*.62;float s7=n3(vec3(s.x*.95,s.y*.03,s.z*.95)+.33).g;float ln=max(dot(Ng,uSunDir),.10),ly=max(uSunDir.y,0.),s8=n3(vec3(s.x*.33,s.y*.006,s.z*.33)+.81).r,s9=n3(vec3(s.x*1.25,s.y*.016,s.z*1.25)+.27).g;c*=1.12*mix(1.,.62,smoothstep(.50,.66,s8*.6+s9*.4)*.8*rn);c*=1.+.30*rn*smoothstep(.56,.70,s9*.65+(1.-s8)*.35);
  for(int i=0;i<2;i++){vec4 F=i==0?F1:F2;float lam=i==0?10.5:3.9,up=F.y*steep,me=F.x*steep,A=lam*.085;N.y-=1.5*up*exp(-F.w/(lam*.035))+.55*me*exp(-F.z/(lam*.05));N.y+=.24*me*smoothstep(lam*.1,lam*.4,F.z)*smoothstep(lam,lam*.5,F.z);
   float L=A*min(ly/ln,1.5);gS*=1.-up*(1.-smoothstep(L*.82,L*1.06+.05,F.w))*step(.001,L);gC*=1.-.68*up*exp(-F.w/(lam*.12));c*=1.-.25*up*up*exp(-F.w/(lam*.04));
   float dr=smoothstep(.50,.60,s7*.5+s4*.3+s6*.2);c*=1.-.62*dr*up*exp(-F.w/(lam*.62));c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.62,.98,.52),(1.-dr)*up*exp(-F.w/(lam*.26))*.55*smoothstep(.35,.6,pt));c*=1.+.22*me*exp(-F.z/(lam*.03));}
  // joints that wander across the face
  float jv=textureLod(tN3,P*vec3(.0062,.013,.0062)+.3,3.).r+(n3(P*vec3(.05,.04,.05)).g-.5)*.022,jp=abs(jv-.5)/max(length(vec2(dFdx(jv),dFdy(jv))),1e-5),jw=max(1.,.05/max(dist*.0011,1e-4));float jk=(1.-smoothstep(jw*.45,jw,jp))*smoothstep(.50,.62,n3(P*.031+.77).g)*steep*exp(-dist*.0025);c*=1.-.34*jk;gC*=1.-.2*jk;N=normalize(N);}
 // the stone is not one colour: rusty ochre where little rain reaches, grey-green lichen, moss along the seeps
 float hy=P.y-hfAt(P.xz),dg=ang*57.2958,kz=smoothstep(-142.,-136.,dg)*smoothstep(-16.,-22.,dg)*smoothstep(76.,80.,P.y)*smoothstep(112.,106.,P.y),ms;
 {float z1=n3(P*vec3(.0135,.021,.0135)+.63).g,z2=n3(P*vec3(.024,.013,.024)+.27).r,z3=n3(P*vec3(.047,.031,.047)+.21).g,lm=dot(c,vec3(.3,.55,.15));
  c=mix(c,lm*vec3(1.86,.95,.40)+vec3(.012,.004,0.),smoothstep(.52,.70,z1*.72+s3*.28)*.62*(.35+.65*steep));c=mix(c,lm*vec3(1.02,1.06,.74),smoothstep(.50,.68,z2*.8+pf*.2)*.75);
  ms=smoothstep(.55,.74,z3*.50+s4*.30+pf*.20+.12*smoothstep(26.,2.,hy)+.05*smoothstep(.2,.6,Ng.y));c=mix(c,mix(vec3(.040,.055,.016),vec3(.105,.125,.034),mi*.7+pf*.3),ms*.72*(1.-.8*kz));
  float ol=smoothstep(.60,.70,n3(P*.62+.4).g*.5+n3(P*1.7+.1).r*.3+z1*.2);c=mix(c,vec3(.30,.145,.035)*(.6+.8*mi),ol*.45*f1);}
 {c*=mix(vec3(1.),clamp(lumi(a1.c,.35),.3,1.8),.62*f1)*mix(vec3(1.),clamp(lumi(a2.c,.25),.4,1.6),.36*f2);
  N=normalize(N+a1.n*.75*f1+a2.n*.62*f2);gS*=a1.s*mix(1.,a2.s,f2);gC*=mix(1.,.5+.8*a1.h,f1)*mix(1.,.6+.7*a2.h,f2);
  if(dist<9.){Dt a3;if(cyl)a3=detR(Ta,Ng,cv,cx,cy,.6,13.,7.,.012,sh);else a3=det(P,Ng,px,py,.6,13.,7.,.012,sh);float f=smoothstep(9.,2.,dist);c*=mix(vec3(1.),clamp(lumi(a3.c,.3),.4,1.7),.6*f);N=normalize(N+a3.n*.7*f);gS*=mix(1.,a3.s,f);}
  // rosettes of lichen
  float li=smoothstep(.52,.74,n3(P*.13).a*.5+n3(P*.47).g*.5)*smoothstep(.42,.6,pf);li=max(li,ms*.9*(1.-.8*kz));if(li*f1>.02){Dt l=det(P,Ng,px,py,2.6,11.,23.,.012,sh&&dist<40.);float k=smoothstep(.26,.60,li+(l.c.g-l.c.b)*.40+(dot(l.c,vec3(.34))-1.)*.18)*smoothstep(.02,.2,li)*f1;c=mix(c,clamp(l.c,.10,2.3)*mix(vec3(.175,.166,.110),vec3(.120,.136,.052),ms),k*.80);N=normalize(N+l.n*.4*k);}}
 // creepers and ferns that have taken hold: on ledges, in hollows, at the foot and below the rim
 float iv=n3(P*vec3(.036,.052,.036)+.4).g*.36+n3(P*vec3(.19,.050,.19)+.7).r*.30+n3(P*.52+.2).g*.18+n3(P*1.9+.1).r*.16+.085*smoothstep(.12,.5,Ng.y)+.10*smoothstep(24.,2.,hy)+.05*smoothstep(146.,160.,P.y)*steep-.30*kz-.632;
 if(iv>-.14){vec3 pl=P*vec3(3.3,2.7,3.3);float l1=n3(pl).a,l2=n3(P*1.05+.5).b,k=smoothstep(-.03,.07,iv+(l1-.5)*.20+(l2-.5)*.16)*mix(.55,1.,smoothstep(3.,16.,dist));if(k>.01){float nk=smoothstep(70.,18.,dist);l1=mix(l1,.5+(l1-.5)*.35,nk);vec3 lc=mix(vec3(.018,.030,.007),mix(vec3(.052,.082,.016),vec3(.088,.112,.024),pf),smoothstep(.30,.72,l1))*(.62+.76*smoothstep(.25,.75,l2));if(nk>.01){Dt q=det(P,Ng,px,py,1.35,4.,71.,.03,sh);float ql=dot(q.c,vec3(.34));lc*=mix(1.,clamp(ql*ql*1.15,.12,2.4),nk*.9);lc=mix(lc,lc*vec3(1.35,1.02,.7),nk*smoothstep(.55,.75,n3(P*2.3+.4).r));k*=mix(1.,smoothstep(.02,.40,k*1.25+(q.h-.62)*.9),nk);N=normalize(N+q.n*1.2*k*nk);gS*=mix(1.,q.s,k*nk);}c=mix(c,lc,k);vec3 ln=vec3(n3(pl+vec3(.09,0.,0.)).a,n3(pl+vec3(0.,.09,0.)).a,n3(pl+vec3(0.,0.,.09)).a)-l1;ln-=Ng*dot(ln,Ng);N=normalize(mix(N,normalize(Ng*.9+vec3(0.,.35,0.)-ln*2.6*exp(-dist*.006)),k*.85));gC*=mix(1.,.45+.65*smoothstep(.25,.65,l1),k);gS*=mix(1.,.55+.45*smoothstep(.2,.5,l1),k);}}
 c*=.84+.32*mi;c*=mix(.8,1.1,smoothstep(.25,.6,n3(P*vec3(.043,.052,.043)).r));
 float w=uWet*(.55+.45*s3);c*=mix(1.,.5,w);ro=mix(.88,.32,w*(.5+.5*smoothstep(.4,.6,s4)));al=c;}
// free-standing boulders: grey, streaked tops and pale undersides
void boulderMat(vec3 P,vec3 Ng,float dist,out vec3 al,out vec3 N,out float ro){
 float e=max(.24,dist*.0011);float h=rkH(P*1.7);vec3 g=vec3(rkH((P+vec3(e,0,0))*1.7),rkH((P+vec3(0,e,0))*1.7),rkH((P+vec3(0,0,e))*1.7))-h;g/=e;g-=Ng*dot(g,Ng);N=normalize(Ng-g*.2*exp(-dist*.002));
 vec3 px=dFdx(P),py=dFdy(P);float s3=n3(vec3(P.x*.33,P.y*.03,P.z*.33)+.6).g,s4=n3(vec3(P.x*.52,P.y*.05,P.z*.52)).r,pf=n3(P*.31).r,mi=n3(P*1.9).g,gy=P.y-hfAt(P.xz);
 float up=Ng.y+(n3(P*.17).g-.5)*.7;vec3 c=mix(vec3(.300,.258,.200),vec3(.215,.178,.132),smoothstep(-.55,.05,up));c=mix(c,vec3(.10,.09,.08),smoothstep(.15,.8,up)*.85);
 c=mix(c,vec3(.044,.04,.037),smoothstep(.48,.66,s3*.78+s4*.22)*smoothstep(-.5,.1,up)*.75);c=mix(c,vec3(.42,.36,.27),smoothstep(.54,.72,s4*.16+s3*.30+pf*.54)*.40);
 gS=1.;gC=1.;float f1=exp(-dist*.008),f2=exp(-dist*.002);bool sh=dot(Ng,uSunDir)>0.;Dt a1=det(P,Ng,px,py,1.9,13.,3.,.05,sh&&dist<120.),a2=det(P,Ng,px,py,5.7,1.,17.,.2,sh&&dist<300.);
 c*=mix(vec3(1.),clamp(lumi(a1.c,.35),.3,1.8),.5*f1)*mix(vec3(1.),clamp(lumi(a2.c,.3),.4,1.6),.28*f2);{vec3 sw=P+(n3(P*.09).rgb-.5)*3.;float st=n3(vec3(sw.x*.19,P.y*.030,sw.z*.19)+.4).g*.62+n3(vec3(sw.x*.55,P.y*.07,sw.z*.55)).r*.38;c*=mix(1.,.50,smoothstep(.50,.68,st)*smoothstep(.34,.60,n3(P*.085+.7).g*.6+mi*.4)*smoothstep(.75,.35,Ng.y)*smoothstep(-.45,.05,Ng.y));}if(dist<16.){float f3=smoothstep(16.,4.,dist);Dt a3=det(P,Ng,px,py,.58,13.,51.,.012,sh&&dist<8.);c*=mix(vec3(1.),clamp(lumi(a3.c,.4),.35,1.7),.7*f3);N=normalize(N+a3.n*.75*f3);a1.s*=mix(1.,a3.s,f3);a1.h*=mix(1.,.62+.5*a3.h,f3);}N=normalize(N+a1.n*.85*f1+a2.n*.7*f2);gS=a1.s*mix(1.,a2.s,f2);gC=mix(1.,.5+.8*a1.h,f1)*mix(1.,.6+.7*a2.h,f2);
 float li=smoothstep(.47,.66,n3(P*.23).a*.5+n3(P*.71).g*.5);float mo=smoothstep(.45,.72,n3(P*.5+.4).g*.6+mi*.25+.22*exp(-max(gy,0.)*.9)+.12*(1.-a1.h)*f1)*smoothstep(-.35,.5,Ng.y);li=max(li,mo);c=mix(c,vec3(.055,.085,.02)*(.6+.8*mi),mo*mix(.75,.35,f1));if(li*f2>.02){Dt l=det(P,Ng,px,py,2.3,11.,23.,.012,sh&&dist<40.);float k=smoothstep(.26,.60,li*.92+(l.c.g-l.c.b)*.40+(dot(l.c,vec3(.34))-1.)*.18)*smoothstep(.02,.2,li)*mix(f2*.6,1.,f1);c=mix(c,clamp(l.c,.10,2.3)*mix(vec3(.185,.176,.120),vec3(.110,.132,.044),mo),k*.80);N=normalize(N+l.n*.4*k*f1);}
 c=mix(c,vec3(.115,.090,.062),smoothstep(.5,0.,gy)*.55);c*=mix(.62,1.,smoothstep(-.1,.9,gy));c*=.84+.32*mi;float w=uWet*(.5+.5*s3);c*=mix(1.,.5,w);ro=mix(.88,.35,w);al=c;}`;
const BRICK=`
float mS,mC;struct Ms{vec3 c;vec3 n;float h;float s;};
// face of a wall under this pixel: T runs along the courses, B up the face
void wFrame(vec3 N,out vec3 T,out vec3 B){vec3 a=abs(N);float j=(ign(gl_FragCoord.xy+5.)-.5)*.3;if(a.y>max(a.x,a.z)*1.15){T=vec3(1,0,0);B=vec3(0,0,1);}else{T=a.x+j>a.z?vec3(0,0,1):vec3(1,0,0);B=vec3(0,1,0);}}
// scanned masonry seen in depth: view ray and sun ray are marched through the height map
Ms relief(vec3 P,vec3 Ng,vec3 T,vec3 B,vec2 u0,float sc,float ly,float dep,float di){Ms r;vec3 px=dFdx(P),py=dFdy(P);vec2 dx=vec2(dot(px,T),dot(px,B))/sc,dy=vec2(dot(py,T),dot(py,B))/sc,u=u0/sc;vec3 V=normalize(uCam-P);float lo=log2(max(length(dx),length(dy))*float(textureSize(tDetN,0).x)+1e-6),f=1.-smoothstep(9.,18.,di);
 if(f>0.){float ns=di<5.?14.:9.;vec2 st=-vec2(dot(V,T),dot(V,B))/max(dot(V,Ng),.2)*dep*f/sc/ns;float d=0.,h=textureLod(tDetN,vec3(u,ly),lo).b,q=h;for(int i=0;i<14;i++){if(1.-h<=d)break;d+=1./ns;u+=st;q=h;h=textureLod(tDetN,vec3(u,ly),lo).b;}float a=d-1.+h,b=1.-q-d+1./ns;u-=st*sat(a/max(a+b,1e-4));}
 r.c=textureGrad(tDet,vec3(u,ly),dx,dy).rgb/DM[int(ly+.5)];vec3 t=textureGrad(tDetN,vec3(u,ly),dx,dy).rgb;vec2 n=t.xy*2.-1.;r.n=T*n.x-B*n.y;r.h=t.z;r.s=1.;
 float nl=dot(Ng,uSunDir);if(nl>0.&&di<32.){nl=max(nl,.06);float L=min(dep/nl,dep*7.),j=ign(gl_FragCoord.xy+31.);vec2 l=vec2(dot(uSunDir,T),dot(uSunDir,B));for(int i=0;i<5;i++){float s=L*(float(i)+j)/5.;s*=s/L*.5+.5;float h=textureLod(tDetN,vec3(u+l*s/sc,ly),lo).b*dep;r.s=min(r.s,1.-sat((h-t.z*dep-nl*s-dep*.03)/(dep*.12)));}r.s=mix(r.s,1.,smoothstep(18.,32.,di));}
 return r;}
vec2 detile(vec2 u,float s,vec2 a,vec2 b){float k=n3(vec3(u*.13/s*2.,.37)).g*.6+n3(vec3(u*.41/s,.71)).r*.4+(ign(gl_FragCoord.xy+13.)-.5)*.05;return k>.55?u+a*s:k>.46?u:u+b*s;}
void brickCol(vec3 P,vec3 Ng,vec3 T,vec3 B,vec2 u,float y,float di,out vec3 al,out vec3 N,out float ro){float bg=step(8.5,y);vec2 cr=u;u*=mix(1.,.72,bg);u=detile(u,1.72,vec2(.37,7./22.),vec2(.71,15./22.));Ms m=relief(P,Ng,T,B,u,1.72,7.,.036,di);float f=exp(-di*.012),a=n3(P*.16).r,b=n3(P*.7).g,c2=n3(P*2.6).g,sun=smoothstep(98.,140.,P.y);
 vec3 lo=mix(vec3(.080,.047,.034),vec3(.108,.056,.038),sun),hi=mix(vec3(.205,.104,.064),vec3(.262,.130,.078),sun);vec3 c=mix(lo,hi,smoothstep(.28,.74,a*.5+b*.35+c2*.15));
 c*=mix(vec3(1.),clamp(mix(vec3(dot(m.c,vec3(.34))),m.c,.55),.25,1.9),mix(.35,.95,f));
 float run=n3(vec3(P.x*.7,P.y*.09,P.z*.7)).g*.55+n3(vec3(P.x*2.1,P.y*.22,P.z*2.1)).r*.45;c=mix(c,vec3(.036,.031,.027)*(.7+.6*m.h),smoothstep(.43,.72,run)*(.72-.3*sun));
 c=mix(c,vec3(.29,.285,.225)*(.6+.8*b),smoothstep(.6,.72,n3(P*1.1+.6).g*.7+n3(P*4.7).r*.3)*.42*smoothstep(.2,.6,m.h));
 float mo=smoothstep(.47,.74,n3(P*.33+.5).g*.5+n3(P*1.6).r*.25+n3(P*6.3).g*.2+.16*sat(Ng.y)+.17*(1.-m.h)+.16*exp(-max(y,0.)*1.6)-.05-.035*step(8.,y))*(1.-.7*sun)*(1.-.62*bg);c=mix(c,vec3(.052,.080,.018)*(.55+.9*c2),mo*.82);
 {float ch=mix(.0782,.1086,bg),fw=max(length(vec2(dFdx(cr.y),dFdy(cr.y))),1e-4);ch*=fw>ch*.30?2.:1.;float k=smoothstep(6.,17.,di)*smoothstep(.62,.28,fw/ch);if(k>.01){float v=cr.y/ch,r=floor(v),g=abs(fract(v)-.5)*2.,uu=cr.x/(ch*2.7)+.5*mod(r,2.),fx=abs(fract(uu)-.5)*2.,w=min(fw/ch*1.2,.5),id=h21(vec2(floor(uu),r)*.137+3.1);float jn=max(smoothstep(.72-w,.96,g),smoothstep(.90-w*.4,.985,fx));c*=mix(1.,(.87+.26*id)*(1.-.55*jn),k);mC=1.;}}
 c=mix(c,vec3(.17,.11,.07),smoothstep(.35,-.05,y)*.5);c*=mix(1.,.34+.8*smoothstep(.12,.6,m.h),f*.9);
 N=normalize(Ng+m.n*1.05+(vec3(c2,n3(P*2.6+.4).g,n3(P*2.6+.7).r)-.5)*.4*f);mS=m.s;mC=mix(1.,.42+.7*m.h,f);al=c*mix(1.,.52,uWet);ro=mix(.92,.4,uWet);}
void stoneCol(vec3 P,vec3 Ng,vec3 T,vec3 B,vec2 u,float y,float di,out vec3 al,out vec3 N,out float ro){u=detile(u,2.7,vec2(.43,4./13.),vec2(.77,9./13.));Ms m=relief(P,Ng,T,B,u,2.7,9.,.06,di);float f=exp(-di*.010),a=n3(P*.13).r,b=n3(P*.6).g,c2=n3(P*2.2).g;
 vec3 c=mix(vec3(.125,.098,.07),vec3(.255,.205,.145),smoothstep(.3,.7,a*.5+b*.5));c*=mix(vec3(1.),clamp(mix(vec3(dot(m.c,vec3(.34))),m.c,.5),.25,1.9),mix(.4,.95,f));
 float run=n3(vec3(P.x*.6,P.y*.08,P.z*.6)).g*.6+n3(vec3(P.x*2.3,P.y*.2,P.z*2.3)).r*.4;c=mix(c,vec3(.045,.041,.036),smoothstep(.45,.7,run)*.65);c=mix(c,vec3(.27,.265,.2),smoothstep(.56,.7,n3(P*.9+.6).g*.7+n3(P*4.1).r*.3)*.45);
 float mo=smoothstep(.46,.72,n3(P*.3+.5).g*.5+n3(P*1.4).r*.25+n3(P*5.9).g*.2+.18*sat(Ng.y)+.15*(1.-m.h)+.14*exp(-max(y,0.)*1.2)-.04);c=mix(c,vec3(.052,.082,.018)*(.55+.9*c2),mo*mix(.8,.38,smoothstep(98.,102.,P.y)));c=mix(c,vec3(.17,.11,.07),smoothstep(.35,-.05,y)*.5);c*=mix(1.,.3+.85*smoothstep(.45,.85,m.h),f*.9);
 N=normalize(Ng+m.n*1.1+(vec3(c2,n3(P*2.2+.4).g,n3(P*2.2+.7).r)-.5)*.45*f);mS=m.s;mC=mix(1.,.25+.85*m.h,f);al=c*mix(1.,.52,uWet);ro=mix(.92,.4,uWet);}
void brickMat(vec3 P,vec3 Ng,float dist,out vec3 al,out vec3 N,out float ro){vec3 T,B;wFrame(Ng,T,B);brickCol(P,Ng,T,B,vec2(dot(P,T),dot(P,B)),5.,dist,al,N,ro);}
void rubbleMat(vec3 P,vec3 Ng,float dist,out vec3 al,out vec3 N,out float ro){vec3 T,B;wFrame(Ng,T,B);stoneCol(P,Ng,T,B,vec2(dot(P,T),dot(P,B)),5.,dist,al,N,ro);}`;
// fine relief in the pixel: normal, cavity and self shadow from the same height map
const PATCHF=`
#ifdef PATCH
in float vB;in float vE;
void micro(vec3 P,vec3 Ng,float di,out vec3 N,out float s,out float cav,out vec4 M){vec2 p=P.xz;M=micAt(p);float e=.055;float a=micAt(p+vec2(e,0.)).r,b=micAt(p-vec2(e,0.)).r,c=micAt(p+vec2(0.,e)).r,d=micAt(p-vec2(0.,e)).r;N=normalize(Ng-vec3(a-b,0.,c-d)/(2.*e)*vE);s=1.;cav=1.;if(di>24.)return;float fk=vE*smoothstep(24.,17.,di);
 float av=0.;for(int i=0;i<4;i++){float q=float(i)*1.5708+.6;av+=micAt(p+vec2(cos(q),sin(q))*.17).r;}cav=mix(1.,clamp(1.+(M.r-av*.25)*13.,.35,1.15),fk);
 vec3 L=uSunDir;float lh=length(L.xz);if(L.y>.01&&lh>.05){vec2 l=L.xz/lh;float t=max(L.y/lh,.05)-dot(Ng.xz,-l)*0.,j=ign(gl_FragCoord.xy+41.);for(int i=0;i<7;i++){float x=.03+.75*pow((float(i)+j)/7.,1.7);float h=micAt(p+l*x).r+dot(-Ng.xz/Ng.y,l)*x;s=min(s,1.-sat((h-M.r-t*x-.004)/(.006+.05*x)));}s=mix(1.,s,fk);}}
#endif
`;
export const ROCK_VS=COMMON+VSTD+`void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const ROCK_FS=COMMON+DETAIL+ROCK+BRICK+PATCHF+`in vec3 vP;in vec3 vN;layout(location=0) out vec4 o;
void main(){vec3 P=vP,Ng=normalize(vN),V=normalize(uCam-P),al,N,Pt=vP;float ro,di=distance(P,uCam);gS=1.;gC=1.;
#ifdef CAP
 float rmd=rockR(P.xz-RC,169.)-length(P.xz-RC);vec4 M=vec4(0.);vec3 Nm=Ng;float ms=1.,mcv=1.;
#ifdef PATCH
 if(rmd<1.)discard;micro(P,Ng,di,Nm,ms,mcv,M);Pt.y=vB+max(M.r,0.)+.02;
#else
 if(uMic.w>.5&&rmd>=1.&&max(abs(P.x-uMic.x),abs(P.z-uMic.y))<uPat.x-.2)discard;
#endif
 vec2 cu=capUV(P.xz);vec3 ph=texture(tPhoto,cu).rgb;ph*=ph*(ph*.305+.682)+.0125;float steep=smoothstep(.78,.5,Ng.y),green=sat((ph.g-ph.r*.98)*14.),dq=n3(P*1.7).g,d2=n3(P*.45).r,dr=n3(P*.06).r,f=exp(-di*.011);
 // sun-baked orange-tan earth; the aerial photograph only steers the brightness and where grass grows
 float lum=dot(ph,vec3(.3,.55,.15));vec3 soil=mix(vec3(.205,.132,.080),vec3(.360,.250,.160),smoothstep(.25,.75,d2*.45+dr*.35+dq*.2));soil*=mix(1.,clamp(lum/.12,.5,1.7),.55)*(.72+.56*n3(vec3(P.xz*.027,.35)).g);vec3 grass=mix(vec3(.074,.108,.026),vec3(.175,.180,.064),sat(uDry*.7+(dq-.5)*.8+dr-.42));
 float gd=capGrass(P.xz,green);
 vec3 px=dFdx(P),py=dFdy(P);Dt d1=det(P,Ng,px,py,1.9,n3(P*.33).g>.5?3.:2.,1.,.025,di<60.&&dot(Ng,uSunDir)>0.);soil*=mix(vec3(1.),clamp(lumi(d1.c,.45),.35,1.8),.85*exp(-di*.035))*mix(1.,.72+.56*n3(vec3(P.xz*.23,.6)).g,.7);
#ifdef PATCH
 vec3 th=mix(vec3(.085,.068,.034),vec3(.13,.115,.04),dq);al=mix(soil,mix(soil*.75,th,.7),smoothstep(.05,.5,M.b)*vE);al=mix(al,mix(soil,grass,gd*.85),1.-vE);
 float sg=smoothstep(.34,.62,M.g);if(sg>.01){Dt q=det(P,Nm,px,py,.9,13.,51.,.01,di<20.);vec3 rc=mix(vec3(.21,.165,.12),vec3(.40,.32,.22),n3(P*.9).g)*mix(vec3(1.),clamp(q.c,.3,1.8),exp(-di*.03));rc=mix(rc,vec3(.07,.06,.05),smoothstep(.52,.7,n3(P*1.3).r)*.55);al=mix(al,rc,sg*vE);d1.n=mix(d1.n,q.n*.8,sg*vE);}
 if(di<8.){Dt g1=det(P,Ng,px,py,.38,2.,13.,.004,true);float k=smoothstep(8.,1.8,di)*(1.-M.g);al*=mix(vec3(1.),clamp(g1.c,.35,1.8),.6*k);d1.n+=g1.n*.6*k;ms*=mix(1.,g1.s,k);}
#else
 al=mix(soil,mix(grass,vec3(.066,.090,.026),.62*smoothstep(35.,130.,di))*(.62+.76*mix(dq,n3(P*.62).r,smoothstep(20.,90.,di))),gd*.92);
#endif
 // washed slopes: darker earth, held together by roots and grass
 {float sl=smoothstep(.975,.86,Ng.y)*(1.-steep),rg=smoothstep(.40,.58,n3(P*.47+.1).g*.55+n3(P*2.1+.6).r*.45);al*=mix(1.,.66,sl);al=mix(al,grass*(.45+.7*dq),sl*rg*.8);}
 // foot of every wall: weeds, washed-down brick dust and shade; worn pale crowns on the terraces
 float wsh=1.;if(rmd>1.5){float h0=textureLod(tCap,capUV(P.xz),0.).r,up=0.,dn=0.,wd=.7+.9*n3(vec3(P.xz*.19,.2)).r;for(int i=0;i<6;i++){float a=float(i)*1.0472+.3;vec2 q=vec2(cos(a),sin(a));up=max(up,textureLod(tCap,capUV(P.xz+q*wd),0.).r-h0);dn=max(dn,h0-textureLod(tCap,capUV(P.xz+q*.8),0.).r);}
  float fo=smoothstep(.25,.9,up)*(1.-steep),wn=n3(vec3(P.xz*.13,.7)).g*.6+n3(vec3(P.xz*.61,.3)).r*.4;al=mix(al,vec3(.20,.092,.052)*(.7+.6*dq),fo*.55);al=mix(al,grass*(.55+.6*dq),fo*smoothstep(.44,.58,wn)*.9);wsh=1.-.38*fo;
  al*=1.+.22*smoothstep(.25,.9,dn)*(1.-steep);float dm=smoothstep(.52,.68,n3(vec3(P.xz*.045,.9)).g*.7+n3(vec3(P.xz*.21,.1)).r*.3);al*=mix(vec3(1.),vec3(.62,.55,.50),dm*.6*(1.-gd));float pb=n3(vec3(P.xz*2.3,.5)).g;al*=mix(1.,.72+.56*pb,smoothstep(160.,30.,di)*.8);}
 N=normalize(Nm+d1.n*.85*f+(vec3(dq,.5,n3(P*2.6+.7).r)-.5)*.3*f);gS=mix(1.,d1.s,f)*ms;gC=mcv*wsh*mix(1.,.6+.6*d1.h,f);ro=mix(.94,.5,uWet);
 if(steep>.01){vec3 a2,N2;float r2,bk=smoothstep(.36,.46,n3(P*.23+.1).g*.5+n3(P*1.1).r*.3+n3(P*3.9).g*.2)*smoothstep(3.,4.,rmd)*smoothstep(.40,.22,Ng.y);Dt q=det(P,Ng,px,py,1.7,n3(P*.6).g>.5?14.:13.,41.,.05,di<60.&&dot(Ng,uSunDir)>0.);vec3 e=mix(vec3(.150,.098,.060),vec3(.250,.172,.108),n3(P*.7).r)*mix(vec3(1.),clamp(lumi(q.c,.4),.35,1.8),.8*f);e=mix(e,grass*(.5+.7*dq),smoothstep(.46,.62,n3(P*.41+.3).g*.6+n3(P*1.9+.3).r*.4)*.85);vec3 Nb=normalize(Ng+q.n*.9*f);if(bk>.01){brickMat(P,Ng,di,a2,N2,r2);e=mix(e,a2,bk);Nb=normalize(mix(Nb,N2,bk));}al=mix(al,e,steep);N=normalize(mix(N,Nb,steep));gS*=mix(1.,q.s,steep*(1.-bk));}
 float bare=smoothstep(4.5,1.,rmd);if(bare>.01){float g0=gS,g1=gC;vec3 a3,N3;float r3;rockMat(P,Ng,di,a3,N3,r3);gS=g0;gC=g1;vec3 rk=mix(vec3(.12,.10,.082),vec3(.27,.215,.15),n3(P*.31).g)*(.7+.6*dq);al=mix(al,rk,bare*.85);}
 al*=mix(1.,.6,uWet);
#else
 #ifdef FREE
 boulderMat(P,Ng,di,al,N,ro);
 #else
 rockMat(P,Ng,di,al,N,ro);
 #endif
 #ifndef FREE
 float rim=smoothstep(6.,0.,textureLod(tCap,capUV(RC+normalize(P.xz-RC)*(rockR(P.xz-RC,175.)-3.)),0.).r-P.y);al=mix(al,vec3(.2,.15,.09)*(.6+.8*n3(P*.8).r),rim*.35*sat(Ng.y+.2));
 #endif
#endif
 float vis=dot(Ng,uSunDir)>-.05?1.:0.;
 #ifdef FREE
 if(vis>0.){vis=shadowRock(P+Ng*.5,uSunDir,.5,18)*shadowTrees(P+Ng*.12,gl_FragCoord.xy);}vec3 E=giTrace(P+Ng*1.2,Ng,gl_FragCoord.xy)*mix(.55,1.,sat(Ng.y*.6+.5));
 #else
 if(vis>0.){vis=sunTrace(Pt,Ng,gl_FragCoord.xy);if(vis>0.)vis*=shadowTrees(P+Ng*.15,gl_FragCoord.xy);}vec3 E=giTrace(Pt,Ng,gl_FragCoord.xy);
 #endif
 #ifdef CAP
 vis*=gS;E*=gC;
 #endif
 #ifndef CAP
 if(vis>0.&&uQual>.5)vis*=gS*rkSh(P,Ng,di);
 E*=gC*mix(.62,1.06,smoothstep(.3,.62,n3(P*.13).g*.55+n3(P*vec3(.043,.052,.043)).r*.45));
 #endif
 vis*=cloudShade(P);vec3 c=lit(P,N,V,al,ro,.04,vis,E*vec3(1.02,1.,.95)*uAmb*.92);
 o=vec4(c,1.);}`;
// R: height above the base ground, G: stone, B: grass density, A: grass height
const PEDGE=`
float pathE(vec2 p,float R){float w=smoothstep(.01,.30,R)*smoothstep(1.,.70,R);return w<=0.?R:R+w*((n3(vec3(p*.31,.2)).g-.5)*.62+(n3(vec3(p*1.15,.3)).r-.5)*.42+(n3(vec3(p*3.7,.4)).g-.5)*.20);}
`;
const BASEH=`float baseH(vec2 p){return uMic.w>.5?textureLod(tCap,capUV(p),0.).r:hfAt(p);}`;
export const MIC_FS=COMMON+BASEH+PEDGE+`in vec2 vUv;out vec4 o;uniform sampler2D tEdge;
float N1(vec2 p,float s){return n30(vec3(p,s)).r;}float N2(vec2 p,float s){return n30(vec3(p,s)).g;}
vec2 stones(vec2 p,float s,float pr,float seed){vec2 q=p/s,i=floor(q),f=q-i;float h=0.,m=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),id=i+g+seed;float k=h21(id);if(k>pr)continue;vec2 d=g+h22(id+3.7)*.7+.15-f;float an=h21(id+9.1)*6.28;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;d.y*=1.2+.8*h21(id+5.);float r=.13+.27*h21(id+1.3);d+=(vec2(N2(p*.9/s*.4,id.x*.13),N1(p*.9/s*.4,id.y*.17))-.5)*r*.9;float l=length(d)/r;if(l<1.){float e=sqrt(max(0.,1.-l*l));e=min(e*1.35,.72+.28*e);h=max(h,e*r*s*(.22+.42*h21(id+7.7)));m=max(m,smoothstep(1.,.8,l));}}return vec2(h,m);}
vec3 slabs(vec2 p,float s){vec2 q=p/s+(vec2(N2(p*.35,.2),N2(p*.35,.7))-.5)*.35,i=floor(q),f=q-i;float a=9.,b=9.;vec2 id=vec2(0.),dv=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+h22(i+g)*.75+.12-f;float d=dot(r,r);if(d<a){b=a;a=d;id=i+g;dv=r;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),h21(id+4.4),dot(dv,h22(id)-.5));}
// half buried stones that line a path; each one is tested at its own centre so none is cut
vec2 lineStones(vec2 p,float s,float pr,float a,float b){vec2 q=p/s,i=floor(q),f=q-i;float h=0.,m=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),id=i+g+61.;float k=h21(id);if(k>pr)continue;vec2 c=g+h22(id+3.7)*.6+.2;float R=textureLod(tGround,((i+c)*s-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)}),0.).r;if(R<a||R>b)continue;vec2 d=c-f;float an=h21(id+9.1)*6.28;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;d.y*=1.15+.6*h21(id+5.);float r=.27+.27*h21(id+1.3);d+=(vec2(N2(p*2.1,id.x*.13),N1(p*2.1,id.y*.17))-.5)*r*.8;float l=length(d)/r;if(l<1.){float e=sqrt(max(0.,1.-l*l));e=min(e*1.35,.72+.28*e);h=max(h,e*r*s*(.42+.5*h21(id+7.7)));m=max(m,smoothstep(1.,.86,l));}}return vec2(h,m);}
void main(){vec2 p=vUv*uMic.z;p+=uMic.z*floor((uMic.xy-p)/uMic.z+.5);float h=0.,m=0.,de=0.,gh=0.;float e=.45;vec2 gb=vec2(baseH(p+vec2(e,0.))-baseH(p-vec2(e,0.)),baseH(p+vec2(0.,e))-baseH(p-vec2(0.,e)))/(2.*e);float flat_=smoothstep(1.1,.45,length(gb));
 float n1=N1(p*.075,.1),n2=N2(p*.31,.2),n3_=N1(p*1.15,.3),n4=N2(p*3.7,.4),rl=abs(N1(p*.10+(vec2(n2,n1)-.5)*.13,.55)-.5),rill=smoothstep(.045,.0,rl)*smoothstep(.42,.6,N2(p*.04,.8));
 if(uMic.w>.5){vec3 ph=texture(tPhoto,capUV(p)).rgb;float gr=sat((ph.g-ph.r*.98)*14.),rim=rockR(p-RC,169.)-length(p-RC),st=0.;for(int i=0;i<4;i++){float a=float(i)*1.5708;st=max(st,baseH(p+vec2(cos(a),sin(a))*.75)-baseH(p));}
  h=(n1-.5)*.13+(n2-.5)*.075+(n3_-.5)*.022+(n4-.5)*.008-.035*rill;vec2 s1=stones(p,1.1,.12,1.),s2=stones(p,.42,.24,7.),s3=stones(p,.15,.3,3.);h+=s1.x+s2.x+s3.x;m=max(s1.y,max(s2.y,s3.y*.8));
  float we=smoothstep(.3,.9,st)*smoothstep(.36,.6,n2*.6+n3_*.4),pt=capGrass(p,gr);h+=.05*we;de=max(pt*.85,we);gh=mix(.05+.13*n2*pt,.16+.3*n3_,we);de*=smoothstep(.5,1.5,rim)*flat_;h*=flat_*smoothstep(1.2,2.6,rim);
 }else{vec2 gu=(p-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});vec4 G=textureLod(tGround,gu,0.);float D=textureLod(tEdge,gu,0.).r;D=min(D,length(p-RC)-rockR(p-RC,baseH(p)+.6));float w=max(D,0.);float R=G.r*(1.-G.g),Fo=G.b;
  h=(n1-.5)*mix(.13,.24,Fo)*(1.-.4*G.g)+(n2-.5)*mix(.065,.10,Fo)+(n3_-.5)*mix(.026,.012,G.g)+(n4-.5)*.009*(1.-.6*G.g);
  float Rq=pathE(p,G.r);h+=.022*R*(1.-R)*4.-.05*smoothstep(.30,.72,Rq)-.04*rill*(1.-G.g);h*=1.-.35*smoothstep(.5,.9,Rq);
  vec2 s1=stones(p,1.3,mix(.035,.22,Fo)*(1.-G.g),1.),s2=stones(p,.45,mix(.10,.30,Fo)*(1.-.8*G.g),7.),s3=stones(p,.16,.32*(1.-.85*G.g),3.);h+=s1.x+s2.x+s3.x;m=max(s1.y,max(s2.y,s3.y*.75));if(G.r>.02&&G.r<.98){vec2 s4=lineStones(p,.44,mix(.20,.14,smoothstep(-190.,-150.,p.x)),.14,.46);h+=s4.x;m=max(m,s4.y);}
  // worn paving that still shows in places
  float pv=smoothstep(.55,.62,N2(p*.052,.62)+(n3_-.5)*.1)*smoothstep(.5,.9,R)*step(baseH(p),96.);if(pv>.01){vec3 q=slabs(p,.72);float k=smoothstep(.03,.10,q.x)*step(q.y,.82)*smoothstep(.35,.55,pv+(q.y-.4)*.35);h=mix(h,h*.35+.03+.05*q.z,k);m=max(m,k);}
  float dirt=exp(-w/.24)*step(D,3.9);h+=dirt*(.05+.09*n2);
  float bare=smoothstep(.6,.72,N1(p*.09,.77)*.65+n2*.35),pt=smoothstep(.50,.66,N2(p*.13,.41)*.6+n3_*.4),we=exp(-w/.32)*step(D,3.9)*smoothstep(.30,.56,n2*.55+N1(p*.62,.9)*.45);
  float lawn=G.g*(1.-.7*bare);gh=.032+.045*n3_+.085*pt;de=lawn;{float md=smoothstep(.53,.66,N2(p*.047,.27)*.58+N1(p*.155,.5)*.42)*smoothstep(.35,.8,G.g)*smoothstep(.10,.0,G.r);gh=mix(gh,.17+.20*N1(p*.6,.71),md);de=max(de,md*.95);}float ed=R*(1.-R)*4.*smoothstep(.45,.62,n2*.5+n3_*.5)*.75;if(ed>de){de=ed;gh=.06+.12*n2;}float fg=Fo*smoothstep(.52,.68,N2(p*.11,.17)*.6+n2*.4)*.55;if(fg>de){de=fg;gh=.12+.2*n2;}
  
  if(we*.95>de)de=we*.95;gh=mix(gh,.15+.34*N1(p*.5,.66),we);{float on=smoothstep(.30,.46,Rq);de*=1.-on;gh*=1.-.6*smoothstep(.04,.3,G.r);}
  de*=(1.-sat(G.a*3.))*(1.-m)*step(0.,D)*smoothstep(1.3,.6,length(gb));h*=flat_*(1.-sat(G.a*2.));}
 o=vec4(h,m,de,gh);}`;
export const PATCH_VS=COMMON+BASEH+VSTD.replace('in vec3 normal;','')+`out float vB;out float vE;
float meshH(vec2 p){vec2 o=vec2(${f(HF.x0)},${f(HF.z0)}),c=vec2(${f(HF.W)},${f(HF.H)})/640.,u=(p-o)/c,i=floor(u),f=u-i;float b=hfAt(o+(i+vec2(1.,0.))*c),d=hfAt(o+(i+vec2(0.,1.))*c);if(f.x+f.y<1.){float a=hfAt(o+i*c);return a+f.x*(b-a)+f.y*(d-a);}float e=hfAt(o+(i+1.)*c);return e+(1.-f.x)*(d-e)+(1.-f.y)*(b-e);}
// height of the next coarser ring at this spot, with that ring's own triangles
float ringH(vec2 p,float c){vec2 u=p/c+1e-3,i=floor(u),f=max(u-i-1e-3,0.),q=i*c;float a=baseH(q)+micAt(q).r,b=baseH(q+vec2(c,0.))+micAt(q+vec2(c,0.)).r,e=baseH(q+vec2(0.,c))+micAt(q+vec2(0.,c)).r,d=baseH(q+c)+micAt(q+c).r;if(mod(i.x+i.y,2.)>.5)return f.x+f.y<1.?a+f.x*(b-a)+f.y*(e-a):d+(1.-f.x)*(e-d)+(1.-f.y)*(b-d);return f.x>f.y?a+f.x*(b-a)+f.y*(d-b):a+f.y*(e-a)+f.x*(d-e);}
void main(){vec2 p=uMic.xy+position.xz;float b=baseH(p);vec4 m=micAt(p);float r=max(abs(position.x),abs(position.z));{float g=r<6.01?smoothstep(3.6,5.8,r):r<16.01?smoothstep(11.,15.7,r):0.;if(g>0.)m.r=mix(m.r,ringH(p,r<6.01?.1:.2)-b,g);}float k=smoothstep(uPat.x-9.,uPat.x-.4,r);vE=1.-k;float y=b+m.r;if(k>0.&&uMic.w<.5)y=mix(y,meshH(p),k);else y=mix(y,b,k);y-=position.y;vB=b;vP=vec3(p.x,y,p.y);float e=uMic.w>.5?.35:.9;vN=normalize(vec3(baseH(p-vec2(e,0.))-baseH(p+vec2(e,0.)),2.*e,baseH(p-vec2(0.,e))-baseH(p+vec2(0.,e))));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const TER_FS=COMMON+DETAIL+PATCHF+PEDGE+`in vec3 vP;in vec3 vN;layout(location=0) out vec4 o;
float canH(vec2 x,float s){vec2 u=x/s;vec2 i=floor(u),F=fract(u);float m=0.;for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec2 g=vec2(z,y),q=h22(i+g);vec2 r=g+q*.8+.1-F;float R=.62+.38*q.y;m=max(m,sqrt(max(0.,1.-dot(r,r)/(R*R)))*(.6+.4*q.x));}return m;}
void main(){vec3 P=vP,Ng=normalize(vN),V=normalize(uCam-P);float di=distance(P,uCam);
#ifndef PATCH
 if(uMic.w>-.5&&uMic.w<.5&&max(abs(P.x-uMic.x),abs(P.z-uMic.y))<uPat.x-.2)discard;
#endif
 vec2 gu=(P.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});float inn=step(0.,gu.x)*step(gu.x,1.)*step(0.,gu.y)*step(gu.y,1.);vec4 G=inn>0.?texture(tGround,gu):vec4(0.,0.,1.,0.);vec2 wu=(P.xz+12000.)/24000.;
#ifdef PATCH
 vec4 W=vec4(0.);
#else
 vec4 W=max(abs(P.x),abs(P.z))<11900.&&inn<.5?texture(tWide,wu):vec4(0.);
#endif
 vec3 Pr=vec3(P.x*.79+P.z*.61,P.y,P.z*.79-P.x*.61);float a=n3(P*.037).r*.55+n3(Pr*.093).g*.45,b=n3(Pr*.41).g*.6+n3(P*.23).r*.4,c1=mix(.5,n3(Pr*2.3).g*.5+n3(P*5.7).r*.5,exp(-di*.012)),big=n3(vec3(P.xz*.0031,.2)).r,mid=n3(vec3(P.xz*.0105,.6)).r;vec3 N=Ng;float ro=.94;vec3 Pt=P;vec4 M=vec4(0.);float ms=1.,mcv=1.;
#ifdef PATCH
 micro(P,Ng,di,N,ms,mcv,M);Pt.y=vB+max(M.r,0.)+.02;
#endif
 vec3 Nm=N;
 vec3 soil=mix(mix(vec3(.29,.162,.082),vec3(.50,.315,.172),b*.5+a*.5),mix(vec3(.31,.142,.060),vec3(.56,.315,.155),b*.5+a*.5),smoothstep(70.,100.,P.y)*.8)*(.72+.56*c1)*(.74+.52*n3(vec3(P.xz*.031,.45)).g);vec3 lawn=mix(vec3(.098,.150,.028),vec3(.170,.228,.045),b);vec3 dryL=mix(vec3(.2,.175,.085),vec3(.33,.265,.14),b);float dk=sat(uDry*1.35-.25+(a-.5)*1.1+(big-.5));lawn=mix(lawn,dryL,dk);lawn=mix(lawn,soil,smoothstep(.62,.8,a*.8+c1*.2)*.6)*(.75+.5*c1);
 {vec2 r1=mat2(.80,.60,-.60,.80)*P.xz,r2=mat2(.28,.96,-.96,.28)*P.xz,r3=mat2(-.64,.77,-.77,-.64)*P.xz;float q0=n3(vec3(P.xz*.0137,.35)).g,q1=n3(vec3(r1*.047,.15+P.x*.0021)).g,q2=n3(vec3(r2*.131,.55+P.z*.0043)).r,q3=n3(vec3(r3*.37,.85+P.x*.0067)).g,cl=smoothstep(.30,.70,q1*.30+q2*.42+q3*.28),kf=smoothstep(9.,34.,di)*G.g;lawn*=mix(vec3(1.),vec3(.80,.86,.74),kf);lawn=mix(lawn,mix(dryL*vec3(.86,.84,.72),lawn,.35),smoothstep(.46,.66,q0*.6+q1*.4)*.62*smoothstep(5.,30.,di));lawn*=mix(1.,.34+1.12*cl,kf);N=normalize(N+vec3(q2-.5,0.,q3-.5)*.85*kf);}
 vec3 lit_=mix(vec3(.062,.045,.024),vec3(.12,.082,.045),b)*(.6+.8*c1);lit_=mix(lit_,vec3(.05,.085,.02),smoothstep(.48,.66,a*.6+mid*.4)*.75);
 float Rq=inn>0.&&G.r>.01?pathE(P.xz,G.r):G.r,Rk=mix(smoothstep(.36,.50,Rq),G.r,smoothstep(50.,160.,di)),wd=smoothstep(-190.,-150.,P.x)*step(P.y,96.);
 soil=mix(soil,soil*mix(vec3(1.04,1.,.95),vec3(.86,.77,.64),wd)*mix(.60,1.06,smoothstep(.36,.92,Rq)),smoothstep(.02,.2,G.r)*step(P.y,150.));
 float gs=1.,gc=1.;vec3 gn=vec3(0.);if(inn>0.&&di<320.){vec3 px=dFdx(P),py=dFdy(P),up=Ng;float f=exp(-di*.013),n1=smoothstep(.42,.58,n3(vec3(P.xz*.21,.4)).g*.6+n3(vec3(P.xz*.9,.1)).r*.4);bool sh=di<45.;
  Dt s1=det(P,up,px,py,1.9,n1>ign(gl_FragCoord.xy+3.)?3.:2.,1.,.022,sh),s2=det(P,up,px,py,2.3,n1>ign(gl_FragCoord.xy+9.)?5.:4.,5.,.05,sh);
  vec3 sc=mix(vec3(1.),clamp(s1.c,.3,1.9),.85*f),lc=mix(vec3(1.),clamp(s2.c,.2,2.4),.95*f);float cover=smoothstep(.62,.4,a*.6+mid*.4);
  soil*=sc;lawn*=mix(vec3(1.),vec3(.55+.5*s1.h),.7*f)*mix(1.,.62,smoothstep(16.,4.,di));vec3 lb=lit_*lc*mix(1.,1.45,f);lb=mix(lb,vec3(.045,.07,.016)*(.4+s2.h),(1.-cover)*.45*f);lit_=mix(lb,lit_*sc,smoothstep(.6,.75,b)*.5);
  float wl=(1.-G.g)*(1.-Rk);gn=(mix(s1.n,s2.n,wl))*1.1*f*(1.-.4*G.g);gs=mix(1.,mix(s1.s,s2.s,wl),f);gc=mix(1.,mix(.55+.55*s1.h,.35+.8*s2.h,wl),f);
  // trodden earth: stones and grit pressed into it, leaves blown to the sides
  if(Rk>.01&&P.y<150.){Dt p1=det(P,up,px,py,2.4,14.,3.,.055,sh);vec3 q=mix(vec3(1.),clamp(p1.c,.28,2.1),f);soil=soil/max(sc,vec3(.05))*mix(vec3(1.),sc,.35)*q*mix(1.,.72+.62*p1.h,f);gn=mix(gn,p1.n*1.25*f,Rk);gs=mix(gs,mix(1.,p1.s,f),Rk);gc=mix(gc,mix(1.,.50+.85*p1.h,f),Rk);
   float la=mix(.10,.62,wd)*(.35+.9*smoothstep(.95,.40,Rq))*smoothstep(.30,.62,n3(vec3(P.xz*.33,.7)).g*.6+n3(vec3(P.xz*1.4,.2)).r*.4),lt=mix(1.02,.50,la),lk=smoothstep(lt,lt+.05,s2.h)*f;vec3 lcol=mix(vec3(.17,.092,.036),vec3(.33,.205,.082),n3(P*2.9).g)*clamp(s2.c,.3,2.);soil=mix(soil,lcol,lk);gn=mix(gn,s2.n*1.1,lk*Rk);}
  if(di<8.){Dt g1=det(P,up,px,py,.38,2.,13.,.004,true);float k=smoothstep(8.,1.8,di);vec3 q=mix(vec3(1.),clamp(g1.c,.35,1.8),.75*k);soil*=q;lit_*=mix(vec3(1.),q,.5);gn+=g1.n*.75*k*(1.-G.g);gs*=mix(1.,g1.s,k);
   // single quartz grains that glint
   vec2 gp=P.xz*260.;vec2 gi=floor(gp);float gr=h21(gi);float gk=smoothstep(3.2,1.,di)*(1.-smoothstep(.12,.42,length(fract(gp)-.5)));soil*=1.+gk*(gr>.5?.35:-.3);if(gr>.965){soil=mix(soil,vec3(.75,.7,.6),gk*.8);ro=mix(ro,.25,gk);}}}
 vec3 al=mix(lit_,lawn,G.g);al=mix(al,soil,Rk);
 // from afar the undergrowth hides the forest floor
 {float ug=(1.-G.r)*max(1.-G.g,smoothstep(.95,.82,Ng.y)*.85*step(P.y,99.))*inn*smoothstep(28.,110.,di)*smoothstep(.30,.46,a*.55+b*.45);if(ug>.01){float hh=max(canH(P.xz,2.6),canH(P.xz*1.07+9.,1.5)*.8);vec3 sg=mix(vec3(.030,.048,.012),vec3(.088,.118,.032),hh*.75+b*.25);al=mix(al,sg,ug*.92);gc*=mix(1.,.45+.6*hh,ug);}}
#ifdef PATCH
 // damp dark soil and thatch between the blades, dust in the hollows, stone where stone shows
 {vec3 th=mix(vec3(.075,.066,.028),vec3(.105,.128,.032),n3(P*1.3).g);if(di<34.){vec3 qx=dFdx(P),qy=dFdy(P);Dt q=det(P,Ng,qx,qy,.95,4.,61.,.01,di<12.);float k=smoothstep(34.,8.,di);th*=mix(1.,clamp(dot(q.c,vec3(.34)),.30,2.),k)*mix(1.,.62+.8*n3(P*4.3).g,k);gn+=q.n*.5*k*(1.-Rk);}al=mix(al,mix(soil*.8,mix(th,lawn*.72,smoothstep(3.,14.,di)),.8),G.g*smoothstep(0.,.35,M.b)*.85*vE*(1.-Rk));al=mix(al,soil*.92,G.g*(1.-smoothstep(.0,.35,M.b))*vE*.85);al=mix(al,th,(1.-G.g)*M.b*.45*vE);
 float sg=smoothstep(.34,.62,M.g);if(sg>.01){vec3 px=dFdx(P),py=dFdy(P);Dt q=det(P,N,px,py,.9,13.,51.,.01,di<20.);vec3 rt=mix(vec3(1.),clamp(q.c,.25,1.9),exp(-di*.03));float m1=n3(P*.31+.3).g,m2=n3(P*1.7).r;vec3 rc=mix(vec3(.150,.122,.090),vec3(.285,.235,.170),m1*.5+n3(P*.9).g*.5)*rt*mix(.55,1.12,q.h);rc=mix(rc,soil*.8,.22+.3*smoothstep(.55,.30,q.h));rc=mix(rc,vec3(.052,.048,.042)*rt,smoothstep(.46,.72,m2*.6+q.h*.4)*.45);rc=mix(rc,vec3(.30,.31,.245)*rt,smoothstep(.60,.70,n3(P*2.6+.7).g*.7+q.h*.3)*.45);rc=mix(rc,mix(vec3(.034,.050,.014),vec3(.080,.108,.028),q.h)*mix(.7,1.2,m2),smoothstep(.40,.74,m1*.62+m2*.2+(1.-q.h)*.22)*smoothstep(-.2,.8,Ng.y)*(.25+.6*G.b));al=mix(al,rc,sg*vE);gn=mix(gn,q.n*.7,sg*vE);gs=mix(gs,q.s,sg*vE);}}
#endif
 float canopy=0.;
 float r=length(P.xz);float far=smoothstep(1650.,2150.,r);float fld=0.;
 if(inn<.5){fld=max(W.g,smoothstep(.585,.63,big*.6+mid*.4)*smoothstep(600.,1400.,r));vec3 fc=mix(vec3(.13,.21,.035),vec3(.31,.235,.105),smoothstep(.35,.65,n3(vec3(P.xz*.0061,.9)).g*.6+uDry*.4));fc*=.8+.4*n3(vec3(P.xz*.02,.1)).r;al=mix(al,fc,fld);
  if(far>0.){canopy=far*(1.-fld)*(1.-W.r);if(canopy>.01){float s=11.,e=max(1.2,di*.0016);float fade=exp(-di*.00022);float h=canH(P.xz,s),hx=canH(P.xz+vec2(e,0.),s),hz=canH(P.xz+vec2(0.,e),s);vec3 cn=normalize(vec3((h-hx)*5./e,1.,(h-hz)*5./e));float k=h21(floor(P.xz/s));vec3 cc=mix(vec3(.034,.056,.017),vec3(.086,.118,.032),k*.45+mid*.35+n3(vec3(Pr.xz*.0019,.4)).g*.3);cc=mix(cc,cc*vec3(1.5,1.05,.85),uDry*(.4+.5*k));cc*=mix(1.,.3+1.05*h,fade);al=mix(al,cc,canopy);N=normalize(mix(N,cn,canopy*fade*.85));}}}
 float steep=smoothstep(.8,.62,Ng.y)*inn*(1.-G.b*.55);if(steep>.01){ vec3 px=dFdx(P),py=dFdy(P);Dt q=det(P,Ng,px,py,2.6,13.,41.,.08,di<60.);float f=exp(-di*.01),rk=smoothstep(-.10,.12,n3(P*.16).g*.6+n3(P*.55).r*.25+n3(P*1.7).g*.15-.52+(q.h-.5)*.5*f);vec3 rc=mix(vec3(.135,.108,.080),vec3(.20,.160,.115),n3(P*.33).r)*mix(vec3(1.),clamp(q.c,.3,1.8),f)*(.8+.4*n3(vec3(P.x*.3,P.y*2.3,P.z*.3)).g);rc=mix(rc,vec3(.055,.075,.020),smoothstep(.45,.75,n3(P*.6+.3).g+(.5-q.h)*.35*f)*.55);vec3 a2=mix(mix(soil*.62,lit_,.5),rc,rk);al=mix(al,a2,steep);gn+=q.n*.8*f*steep*rk;gs*=mix(1.,q.s,steep*rk);}
 N=normalize(N+gn+(vec3(c1,.5,n3(P*3.1+.5).r)-.5)*.3*exp(-di*.02));
 float pud=uWet*(1.-M.g)*smoothstep(.03,-.03,M.r-.02)*smoothstep(.56,.66,n3(vec3(P.xz*.085,.3)).r*.8+n3(vec3(P.xz*.31,.6)).g*.2+G.r*.1-G.g*.12)*step(.93,Ng.y)*(1.-canopy)*(1.-far)*(1.-.93*smoothstep(28.,120.,di));al=mix(al,vec3(dot(al,vec3(.34)))*vec3(1.24,.99,.76),uWet*.62*(1.-G.g));al*=mix(1.,.58,uWet*(1.-canopy*.6));ro=mix(ro,.55,uWet);if(pud>0.){ro=mix(ro,.06,pud);N=normalize(mix(N,vec3(0,1,0),pud*.95));al*=1.-.5*pud;}
 float vis=1.,occ=1.;vec3 E;if(di<1500.&&inn>0.){vis=dot(Ng,uSunDir)>0.?sunTrace(Pt,Ng,gl_FragCoord.xy):0.;if(vis>0.)vis*=shadowTrees(P+Ng*.1,gl_FragCoord.xy);E=giTrace(Pt,Ng,gl_FragCoord.xy);occ=mix(1.,.34,G.b);}else{vis=shadowRock(P,uSunDir,1.,20)*shadowTrees(P+Ng*.2,gl_FragCoord.xy);E=irr(N);occ=mix(1.,.36,(1.-far)*(1.-fld));if(di>1000.)vis=mix(vis,vis*mix(1.,.25,(1.-far)*(1.-fld)),smoothstep(1000.,1500.,di));}
 vis*=mix(gs*ms,1.,pud);E*=mix(gc*mcv,1.,pud);vis*=cloudShade(P);vec3 c=lit(P,N,V,al,ro,pud>0.?.03:.02,vis,E*occ*uAmb);
#ifdef PATCH
 if(uWet>.05&&(di<60.||pud>.03&&di<260.)){float k=max(pud,uWet*.28*(1.-G.g));vec3 Nr=normalize(mix(Nm,vec3(0.,1.,0.),pud)+(vec3(ign(gl_FragCoord.xy+7.),.5,ig2(gl_FragCoord.xy))-.5)*mix(.22,.012,pud)),R=reflect(-V,Nr);R.y=abs(R.y);float F=.02+.98*pow(1.-max(dot(Nr,V),0.),5.);vec4 h=ssr(P,vec3(0.,1.,0.),R,.15+.15*ign(gl_FragCoord.xy+17.),26,1.24);{vec3 s0=neu(sky(normalize(vec3(R.x,max(R.y,.03),R.z))));vec3 tr=s0*mix(1.,mix(.18,1.,smoothstep(.10,.34,R.y)),smoothstep(0.,.3,pud));c=max(c+(mix(tr,h.rgb,h.a)-s0)*F*k,c*.35);}}
#else
 // farther out the trees and walls round a puddle hide the low sky
 if(pud>.02){vec3 R=reflect(-V,vec3(0.,1.,0.));R.y=abs(R.y);float F=.02+.98*pow(1.-max(V.y,0.),5.);vec3 s0=neu(sky(normalize(vec3(R.x,max(R.y,.03),R.z))));c=max(c-s0*(1.-mix(.18,1.,smoothstep(.10,.34,R.y)))*F*smoothstep(0.,.5,pud),c*.22);}
#endif
 if(W.r>.3){vec3 Nw=normalize(vec3(n3(vec3(P.xz*.06,uTime*.05)).g-.5,14.,n3(vec3(P.xz*.06,uTime*.05+.5)).g-.5));vec3 R=reflect(-V,Nw);R.y=abs(R.y);float F=.03+.97*pow(1.-max(dot(Nw,V),0.),5.);c=mix(vec3(.018,.03,.02)*irr(vec3(0,1,0))/PI*2.,sky(R),F)+uSunCol*vis*ggx(max(dot(Nw,normalize(V+uSunDir)),0.),.09)*F*.25;}
 o=vec4(c,1.);}`;

export const IRON=`
// scanned plate laid along the piece's own coordinates (metres)
struct Pl{vec3 c;vec3 n;float h;};mat2x3 frameUV(vec3 P,vec3 N,vec2 u){vec3 a=dFdx(P),b=dFdy(P);vec2 s=dFdx(u),t=dFdy(u);vec3 q=cross(b,N),r=cross(N,a);vec3 T=q*s.x+r*t.x,B=q*s.y+r*t.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return mat2x3(T*m,B*m);}
Pl plateAt(vec2 u,float sc,float ly,mat2x3 F,vec2 dx,vec2 dy){Pl r;u/=sc;dx*=.8*uMb/sc;dy*=.8*uMb/sc;r.c=textureGrad(tDet,vec3(u,ly),dx,dy).rgb;vec3 t=textureGrad(tDetN,vec3(u,ly),dx,dy).rgb;vec2 n=t.xy*2.-1.;r.n=F[0]*n.x-F[1]*n.y;r.h=t.z;return r;}
// old brown paint over rust: chips show the primer, edges and water lines rust through
void rustCol(vec3 P,vec3 Ng,vec2 u,float sd,mat2x3 F,vec2 dx,vec2 dy,float di,out vec3 al,out vec3 N,out float ro,out float f0){Pl p=plateAt(u.yx+vec2(sd*3.7,sd*7.1),.62,15.,F,dx.yx,dy.yx);float l=dot(p.c,vec3(.33)),a=n3(P*.9+sd).g,b=n3(P*4.3).r,c=n3(P*13.).g;
 float chip=smoothstep(.17,.42,l)*smoothstep(.35,.6,a*.6+b*.4);vec3 paint=mix(vec3(.060,.031,.021),vec3(.108,.058,.038),smoothstep(.3,.7,a))*(.62+l*3.2);
 vec3 rust=mix(vec3(.105,.042,.016),vec3(.205,.098,.040),c)*(.65+.7*b);float ru=smoothstep(.50,.66,n3(P*2.1+sd*3.).g*.55+n3(vec3(P.x*6.,P.y*1.3,P.z*6.)).r*.45);al=mix(paint,rust,ru*.85);al=mix(al,vec3(.225,.205,.18)*(.6+1.1*l),chip*(1.-ru)*.75);
 float dust=smoothstep(.2,.95,Ng.y)*smoothstep(.30,.62,b*.5+a*.5);al=mix(al,vec3(.175,.118,.068)*(.75+.5*c),dust*.62);N=normalize(Ng+p.n*exp(-di*.05)*(.75+.5*ru)+(vec3(c,n3(P*13.+.4).g,n3(P*13.+.7).r)-.5)*.35*exp(-di*.2));ro=mix(mix(.50,.62,l),.88,max(ru,dust));f0=mix(.05,.03,ru);}
// height of a round bolt head at q, with the shadow it leaves on the plate
float bolt(vec2 q,float r){float d=length(q);return smoothstep(r,r*.72,d);}
`;
export const STR_VS=COMMON+VSTD+`in float aM,aF;in vec4 aU;flat out float vM;out vec4 vU;out float vF;void main(){vP=position;vN=normal;vM=aM;vU=aU;vF=aF;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const STR_FS=COMMON+DETAIL+BRICK+IRON+`in vec3 vP;in vec3 vN;flat in float vM;in vec4 vU;in float vF;layout(location=0) out vec4 o;uniform sampler2D tMural,tRkC;
// what the polished wall sees when the screen cannot tell: the cliff opposite, or the sky
vec3 cliffSeen(vec3 P,vec3 R){float a=0.,b=0.;bool hit=false;for(int i=0;i<14;i++){b=a+.22+a*.22;vec3 p=P+R*b;vec2 q=p.xz-RC;if(length(q)<rockR(q,p.y)){hit=true;break;}a=b;}if(!hit){vec3 k=neu(sky(normalize(vec3(R.x,max(R.y,.02),R.z))));return mix(k,vec3(.045,.060,.026)*(uSunCol*max(uSunDir.y,0.)+irr(vec3(0,1,0)))/PI,smoothstep(.0,-.12,R.y));}for(int i=0;i<5;i++){float m=(a+b)*.5;vec3 p=P+R*m;vec2 q=p.xz-RC;if(length(q)<rockR(q,p.y))b=m;else a=m;}
 vec3 p=P+R*a;vec2 q=p.xz-RC;vec3 n=normalize(vec3(q.x,.18*length(q),q.y));vec3 c=textureLod(tRkC,vec2(atan(q.x,-q.y)/(2.*PI),(170.-p.y)/156.),2.5).rgb/1.6;float nl=max(dot(n,uSunDir),0.);float v=nl>0.?shadowRock(p+n*.7,uSunDir,.8,12):0.;return c*1.1*(uSunCol*nl*v/PI+irr(n)/PI*uAmb*.75);}
void main(){vec3 P=vP,Ng=normalize(vN),V=normalize(uCam-P),al=vec3(.3),N=Ng;mS=1.;mC=1.;float gloss=0.;float ro=.9,f0=.04,di=distance(P,uCam),gs=1.,gc=1.;float a=n3(P*.19).r,b=n3(P*1.1).g;int m=int(vM+.5);
 if(m==0||m==1){vec3 T,B;vec2 u;if(dot(vU.zw,vU.zw)>.2){T=normalize(vec3(vU.z,0.,vU.w));B=normalize(cross(Ng,T));if(abs(Ng.y)<.8)B*=B.y<0.?-1.:1.;else{vec3 qx=dFdx(P),qy=dFdy(P);B*=dFdx(vU.y)*dot(qx,B)+dFdy(vU.y)*dot(qy,B)<0.?-1.:1.;}u=vU.xy;}else{wFrame(Ng,T,B);u=vec2(dot(P,T),dot(P,B));}
  if(m==0)brickCol(P,Ng,T,B,u,vF,di,al,N,ro);else stoneCol(P,Ng,T,B,u,vF,di,al,N,ro);gs=mS;gc=mC;
  // earth, thatch and moss lie on every broken top, with the courses showing through in places
  float tp=smoothstep(.42,.80,Ng.y);if(tp>.01){vec3 px=dFdx(P),py=dFdy(P);float q=n3(P*.83+.2).g*.45+n3(P*2.7).r*.33+n3(P*8.1).g*.22,k=tp*smoothstep(.40,.50,q+.13*n3(P*.17).r);Dt d=det(P,Ng,px,py,1.1,14.,9.,.012,di<40.&&dot(Ng,uSunDir)>0.);float c=n3(P*9.1).r,mo=smoothstep(.44,.62,n3(P*.47+.6).g*.55+n3(P*3.3+.1).r*.45);vec3 e=mix(vec3(.135,.088,.052),vec3(.225,.158,.100),n3(P*1.9).g)*mix(1.,.45+.55*dot(d.c,vec3(.34)),exp(-di*.014));e=mix(e,mix(vec3(.050,.066,.020),vec3(.140,.128,.050),n3(P*.9+.4).r)*(.65+.7*c),mo*.85);al=mix(al,e,k);N=normalize(mix(N,normalize(Ng+d.n*.8+(vec3(c,.5,n3(P*9.1+.5).g)-.5)*.35*exp(-di*.05)),k));gs=mix(gs,d.s,k);gc=mix(gc,1.,k);ro=mix(ro,.93,k);}}
 else if(m==10){vec4 t=texture(tMural,vU.xy);vec2 e=min(vU.xy,1.-vU.xy)*vec2(4.68,1.);float er=(n3(P*.23).r-.5)*1.5+(n3(P*.8).g-.5)*.55;float r3=n3(P*3.1).r-.5,k=min(min(e.x+er,(1.-vU.y)*3.25+er*.34-.20),vU.y*3.25+er*.20+r3*.12-.17)+r3*.09;if(smoothstep(.0,.20,k)<ign(gl_FragCoord.xy+2.))discard;vec3 px=dFdx(P),py=dFdy(P);Dt d1=det(P,Ng,px,py,1.4,6.,2.,.006,di<20.);al=t.rgb*(.86+.2*dot(d1.c,vec3(.34)));N=normalize(Ng+d1.n*.28);gs=mix(1.,d1.s,.6);ro=.8;}
 else if(m==2){float st=n3(vec3(P.x*.13,P.y*.02,P.z*.13)).g,s2=n3(vec3(P.x*.6,P.y*.05,P.z*.6)).r;al=mix(vec3(.27,.155,.092),vec3(.41,.27,.17),a*.6+n3(P*.05).r*.4);al=mix(al,vec3(.13,.082,.055),smoothstep(.5,.75,st*.65+s2*.35)*.65);al=mix(al,vec3(.5,.38,.28),smoothstep(.6,.78,b*.5+n3(P*.37).a*.5)*.5);al*=.85+.3*n3(P*3.1).g;{vec3 px=dFdx(P),py=dFdy(P);Dt d1=det(P,Ng,px,py,2.1,6.,2.,.012,di<45.);float f=exp(-di*.012);al*=mix(vec3(1.),vec3(.5+.52*dot(d1.c,vec3(.34))),.8*f);N=normalize(Ng+d1.n*.45*f);gs=d1.s;}if(dot(Ng.xz,P.xz-RC)>0.||Ng.y>.6){vec3 a2,N2;float r2;brickMat(P,Ng,di,a2,N2,r2);float top=n3(vec3(P.x*.027,P.y*.09,P.z*.027)).g*.55+n3(P*.27).r*.3+n3(P*1.3).g*.15,fr=n3(P*4.1).g*.6+n3(P*9.7).r*.4,k=smoothstep(.545,.655,top*.82+fr*.22+.08*sat(Ng.y)-.02);
   vec3 pl=mix(vec3(.31,.175,.105),vec3(.47,.30,.19),a*.6+b*.4)*(al/vec3(.34,.21,.13)*.35+.65);pl=mix(pl,vec3(.052,.043,.035),smoothstep(.40,.66,n3(vec3(P.x*.37,P.y*.05,P.z*.37)).g*.5+n3(vec3(P.x*1.3,P.y*.14,P.z*1.3)).r*.3+n3(P*1.1+.2).r*.2)*mix(.12,.85,smoothstep(.38,.62,n3(P*.10+.6).g*.6+n3(P*.41).r*.4)));pl=mix(pl,vec3(.075,.062,.048),smoothstep(.52,.70,n3(P*vec3(.16,.30,.16)+.1).r*.55+n3(P*1.5).g*.25+n3(P*5.).r*.2)*.6);pl*=.72+.56*n3(P*.55+.7).r;pl=mix(pl,vec3(.36,.29,.20),smoothstep(.6,.75,n3(P*1.3+.4).g)*.4);pl=mix(pl,vec3(.055,.080,.02),smoothstep(.55,.7,n3(P*.6+.3).r*.6+n3(P*2.3).g*.4)*.45);
   float rim=smoothstep(.0,.25,k)*(1.-k);al=mix(mix(pl,vec3(.30,.235,.165)*(.7+.6*fr),rim*1.4),mix(a2*1.12,pl,.22+.25*fr),k);N=normalize(mix(N,N2,k)+(vec3(n3(P*1.7).g,n3(P*1.7+.3).g,n3(P*1.7+.6).g)-.5)*.35*(1.-k));gs=mix(gs,mS,k);gc=mix(1.,mC,k);ro=.9;}
  else{if(abs(Ng.y)<.5){vec2 q=P.xz-RC;float a0=atan(q.x,-q.y);vec2 A=vec2(sin(a0-.05),-cos(a0-.05)),B=vec2(sin(a0+.05),-cos(a0+.05));vec2 tg=normalize(B*rockR(B,84.4)-A*rockR(A,84.4)),nn=vec2(-tg.y,tg.x);Ng=normalize(vec3(dot(nn,q)>0.?-nn:nn,0.).xzy);N=normalize(Ng+(N-normalize(vN)));}
   float pt=smoothstep(.80,.24,n3(P*.8).g*.4+n3(P*.23).r*.45+n3(P*2.9).r*.15);vec3 pol=mix(vec3(.43,.30,.185),vec3(.56,.44,.30),n3(P*.6+.2).r)*(.82+.36*n3(P*2.3).g);pol=mix(pol,pol*vec3(.55,.45,.38),smoothstep(.5,.75,st*.5+s2*.5)*.55);al=mix(al,pol,.62+.22*pt);gloss=mix(.45,.95,pt)*(.8+.2*uWet);ro=mix(.6,.30,gloss);N=normalize(mix(N,Ng,.6*pt));}
  // splashed soil and moss at its foot, black runs of water from the broken top
  if(vU.y>.5){float c=n3(P*6.3).r,q=n3(P*1.7).g*.6+c*.4,lo=smoothstep(.10+.95*q*q+.30*st,.02,vF),rn=n3(vec3(P.x*1.9,P.y*.16,P.z*1.9)).g*.6+n3(vec3(P.x*5.3,P.y*.30,P.z*5.3)).r*.4,hi=smoothstep(.15+2.6*max(0.,rn-.40),.0,vU.x)*smoothstep(.36,.60,rn+.12*c);al=mix(al,mix(vec3(.110,.074,.046),vec3(.055,.076,.022),smoothstep(.48,.66,n3(P*.9+.4).g*.6+c*.4))*(.7+.6*c),lo*.82);al=mix(al,vec3(.046,.042,.035)*(.7+.6*c),hi*.78);gloss*=(1.-lo)*(1.-hi*.8);ro=mix(ro,.92,max(lo,hi));}al*=mix(1.,.6,uWet);}
 else if(m==3||m==4||m==11||m==13){vec2 u=vU.xy;vec3 px=dFdx(P),py=dFdy(P);vec2 dx=dFdx(u),dy=dFdy(u);if(dot(abs(vU),vec4(1.))<1e-5){vec3 T,B;wFrame(Ng,T,B);u=vec2(dot(P,T),dot(P,B));dx=vec2(dot(px,T),dot(px,B));dy=vec2(dot(py,T),dot(py,B));}
  if(dot(Ng,V)<0.)Ng=-Ng;mat2x3 F=frameUV(P,Ng,u);float sd=vU.z,kd=vU.w,fw=max(length(dx),length(dy));
  if(m==3){rustCol(P,Ng,u,sd,F,dx,dy,di,al,N,ro,f0);
   if(kd>.5&&kd<1.5){float f=1.-smoothstep(.004,.016,fw);if(f>0.){vec2 q=vec2(fract(u.x/.375)*.375-.1875,u.y-.10);q.y=abs(q.y)-.055;float e=.0018,h=bolt(q,.0135),hx=bolt(q+vec2(e,0.),.0135),hy=bolt(q+vec2(0.,e),.0135);N=normalize(N-(F[0]*(hx-h)+F[1]*(hy-h))*1.5*f);float w=smoothstep(.024,.0135,length(q))*(1.-h);gc*=1.-.55*w*f;gs*=1.-.45*w*f;float dr=smoothstep(.012,.0,abs(q.x))*smoothstep(-.001,-.02,q.y)*smoothstep(-.10,-.02,q.y);al=mix(al,vec3(.16,.066,.024),f*max(dr*.55,h*.45));}}
   else if(kd>1.5){float w=u.x*115.+u.y*46.,f=1.-smoothstep(.25,.9,fw*115.);float s=sin(w);N=normalize(N+(F[0]*.93+F[1]*.37)*cos(w)*.75*f);al*=mix(1.,.62+.5*smoothstep(-.7,.5,s),f);gc*=mix(1.,.55+.45*smoothstep(-.8,.2,s),f);}}
  else if(m==4){float a=n3(P*1.7+sd).g,b=n3(P*7.1).r,c=n3(P*23.).g,k=step(1.5,kd),hr=step(.5,kd)*(1.-k);vec3 z=vec3(.150,.153,.155)*(.72+.55*c);float ox=smoothstep(.45,.75,a*.5+b*.5);z=mix(z,vec3(.27,.27,.262),ox*.6*(1.-hr*.7));float ru=smoothstep(.60,.76,n3(P*2.9+sd*5.).g*.55+b*.3+.17*k+.05*(1.-hr));al=mix(z,vec3(.155,.072,.030)*(.6+.8*c),ru*.8);float dirt=smoothstep(.42,.7,n3(P*3.3+.3).r*.6+c*.4)*(1.-hr*.6);al=mix(al,vec3(.105,.080,.055),dirt*.45);
   ro=mix(mix(mix(.40,.60,ox),.27,hr*.8),.86,max(ru,dirt*.5));f0=mix(.56,.05,max(ru,dirt*.55));vec3 R=reflect(-V,Ng);f0*=mix(.30,1.,smoothstep(-.45,.15,R.y));N=normalize(Ng+(vec3(b,n3(P*7.1+.4).g,n3(P*7.1+.7).r)-.5)*.10);}
  else if(m==11){Pl p=plateAt(u+vec2(sd,sd*.3),.46,16.,F,dx,dy);float f=exp(-di*.05),l=dot(p.c,vec3(.33))/dot(DM[16],vec3(.33)),h=smoothstep(.38,.72,p.h),mid=kd>5.?1.:smoothstep(.62,.12,abs(u.x-.7)),a=n3(P*1.3+sd).g,b=n3(P*6.1).r,D=kd>5.?9.:kd;float wear=mid*smoothstep(.25,.65,a*.5+b*.5+.12);
   vec3 br=mix(vec3(.070,.041,.027),vec3(.135,.083,.050),a)*(.55+.55*l),st=vec3(.20,.185,.165)*(.6+.5*l);vec3 du=vec3(.185,.128,.076)*(.75+.5*b);al=mix(br,du,(1.-h)*smoothstep(.3,.6,b*.6+a*.4)*.6);float up=mix(h,.45,1.-f),ed=smoothstep(.020,.004,u.y)*step(kd,5.);float sh=max(up*wear*.85,ed*(.45+.5*wear));al=mix(al,st,sh);f0=mix(.04,.42,sh);ro=mix(.84,.40,sh);
   N=normalize(Ng+p.n*1.15*mix(.35,1.,f));gc*=mix(.62,1.,smoothstep(.1,.6,p.h));if(D<5.){float bk=smoothstep(D-.11,D,u.y);gc*=1.-.62*bk;al*=1.-.35*bk;}}
  else{rustCol(P,Ng,u,sd,F,dx,dy,di,al,N,ro,f0);float s=.0165,w=u.y/s*6.28318,f=1.-smoothstep(.22,.55,fw/s),wr=smoothstep(.36,.62,n3(P*3.1+sd).g*.6+n3(P*9.).r*.4),rim=smoothstep(kd-.055,kd-.075,length(u))*smoothstep(.012,.03,u.y);float h=.5+.5*cos(w);f*=rim*mix(.35,1.,wr);N=normalize(N-F[1]*(-sin(w))*.95*f);float g=1.-h;al=mix(al,vec3(.150,.098,.055)*(.7+.6*n3(P*8.).g),.55);al*=mix(1.,.50+.68*h,f);gc*=mix(1.,.55+.45*h,f);float sh=smoothstep(.72,1.,h)*f*smoothstep(1.0,.45,abs(length(u)-.68)*2.4);al=mix(al,vec3(.21,.175,.135),sh*.55+(1.-rim)*.35);ro=mix(ro,.46,sh*.7);f0=mix(f0,.22,sh);}
  al*=mix(1.,.62,uWet);ro=mix(ro,min(ro,.32),uWet);}
 else if(m==12){float H=vU.w,sq=step(3.,H),s=mix(.062,.056,sq);vec2 u=sq>.5?vU.xy:vec2(vU.x+vU.y,vU.x-vU.y)*.7071;vec2 fw=vec2(length(vec2(dFdx(u.x),dFdy(u.x))),length(vec2(dFdx(u.y),dFdy(u.y))));float wv=sq>.5?0.:.0;vec2 q=abs(fract(u/s)-.5)*s,r=vec2(.00165+wv);q=s*.5-q;vec2 c=clamp((r+fw*.5-q)/max(fw,vec2(1e-5)),0.,1.)*min(vec2(1.),2.*r/max(fw,vec2(1e-5))+step(fw,2.*r));c=min(c,1.);float av=max(c.x,c.y);av=mix(av,.5*(4.*r.x/s),smoothstep(.25,.8,max(fw.x,fw.y)/s));if(av<=ign(gl_FragCoord.xy+3.))discard;if(dot(Ng,V)<0.)Ng=-Ng;float b=n3(P*5.).r,a=n3(P*1.3).g;al=mix(sq>.5?vec3(.115,.062,.034):vec3(.17,.165,.155),vec3(.165,.075,.03),smoothstep(.45,.7,a*.5+b*.5)*.8)*(.7+.6*b);vec3 tg=c.x>c.y?vec3(0.):Ng;N=normalize(Ng+vec3(0.,.4,0.)*(c.y>c.x?1.:0.));ro=.62;f0=sq>.5?.06:.25;}
 else if(m==15){vec3 px=dFdx(P),py=dFdy(P),O=vec3(vU.z*7.3,vU.z*3.1,vU.z*11.7);vec3 G=normalize(cross(px,py));if(dot(G,Ng)<0.)G=-G;bool sh=di<40.&&dot(Ng,uSunDir)>0.;float f=exp(-di*.014),f2=exp(-di*.11);Dt d1=det(P+O,Ng,px,py,.95,1.,2.,.020,sh),d2=det(P+O.zxy,Ng,px,py,.40,13.,9.,.007,sh&&di<9.);float a=n3(P*.45+O).r,b=n3(P*2.3+O).g,c=n3(P*8.7).r,ao=vU.w,mid=1.-sat(vF),top=smoothstep(.75,.97,Ng.y),edg=smoothstep(.93,.75,Ng.y)*smoothstep(.08,.35,Ng.y);
  vec3 s0=mix(vec3(.150,.128,.104),vec3(.262,.232,.190),fract(vU.z*5.7)),s1=mix(vec3(.205,.165,.120),vec3(.300,.250,.185),fract(vU.z*9.1));al=mix(s0,s1,smoothstep(.35,.7,a))*(.82+.36*b);float l1=dot(d1.c,vec3(.34)),l2=dot(d2.c,vec3(.34));al*=mix(vec3(1.),mix(vec3(l1),d1.c,.45)*.8+.2,f)*mix(1.,.55+.45*l2,f2);
  float walk=top*smoothstep(.15,.75,mid)*smoothstep(.25,.9,ao);float li=smoothstep(.50,.66,n3(P*1.3+O).g*.5+n3(P*4.9).r*.35+c*.15)*(1.-walk*.85);al=mix(al,vec3(.062,.056,.047)*(.7+.6*c),li*.62);al=mix(al,vec3(.30,.295,.24)*(.7+.5*c),smoothstep(.62,.74,n3(P*3.7+.6).g*.6+c*.4)*(1.-walk)*.45);
  al=mix(al,al*1.22+.012,walk*.8);al=mix(al,vec3(.30,.265,.215)*(.7+.6*l2),edg*.42*smoothstep(.35,.6,b));float so=smoothstep(.62,.12,ao+(c-.5)*.25);al=mix(al,vec3(.128,.088,.052)*(.7+.6*c),so*.78);float mo=smoothstep(.54,.74,n3(P*.7+.5).g*.5+n3(P*3.1).r*.3+.34*(1.-ao)+.10*(1.-mid))*(1.-walk*.9)*(1.-smoothstep(98.,104.,P.y)*.65);al=mix(al,vec3(.055,.080,.020)*(.6+.8*c),mo*.72);
  N=normalize(Ng+d1.n*mix(.85,.5,walk)*f+d2.n*.55*f2+(vec3(c,n3(P*8.7+.4).g,n3(P*8.7+.7).r)-.5)*.22*f2);gs=d1.s*mix(1.,d2.s,f2);gc=mix(.30,1.,smoothstep(.0,.85,ao))*mix(1.,.62+.5*d1.h,f);al*=mix(.62,1.,smoothstep(.0,.6,ao));ro=mix(.92,.74,walk);al*=mix(1.,.55,uWet);ro=mix(ro,.34,uWet);}
 else if(m==5){vec3 px=dFdx(P),py=dFdy(P);bool sh=di<45.&&dot(Ng,uSunDir)>0.;float f=exp(-di*.014),f2=exp(-di*.11);Dt d1=det(P,Ng,px,py,1.05,1.,2.,.022,sh),d2=det(P,Ng,px,py,.42,13.,9.,.007,sh&&di<9.);float b1=n3(P*2.3).g,c=n3(P*8.7).r;N=normalize(Ng+d1.n*.85*f+d2.n*.5*f2);gs=d1.s*mix(1.,d2.s,f2);gc=mix(1.,.6+.5*d1.h,f);
  al=mix(vec3(.190,.158,.120),vec3(.285,.240,.180),smoothstep(.3,.7,a*.6+b*.4))*(.82+.36*b1)*mix(vec3(1.),mix(vec3(dot(d1.c,vec3(.34))),d1.c,.45)*.8+.2,f)*mix(1.,.55+.45*dot(d2.c,vec3(.34)),f2);al=mix(al,vec3(.062,.056,.047)*(.7+.6*c),smoothstep(.52,.68,n3(P*1.3).g*.5+n3(P*4.9).r*.35+c*.15)*.55);al=mix(al,vec3(.30,.295,.24)*(.7+.5*c),smoothstep(.62,.74,n3(P*3.7+.6).g*.6+c*.4)*.4);al*=mix(1.,.55,uWet);ro=mix(.9,.36,uWet);}
 else if(m==16){ // worn paving: slabs of uneven size laid in courses
  vec3 px=dFdx(P),py=dFdy(P);bool sh=di<40.&&dot(Ng,uSunDir)>0.;float f=exp(-di*.014),f2=exp(-di*.11);vec2 u=P.xz+(n3(P*.7).rg-.5)*.09;float cw=.62,r=floor(u.y/cw),h1=fract(sin(r*12.9898)*43758.5453),lw=.72+.42*h1,ux=u.x/lw+h1*7.,c0=floor(ux);vec2 q=vec2(fract(ux)*lw,fract(u.y/cw)*cw);
  float id=fract(sin(dot(vec2(c0,r),vec2(127.1,311.7)))*43758.5453),e=min(min(q.x,lw-q.x),min(q.y,cw-q.y))+(n3(P*7.3).g-.5)*.024,fw=max(length(px),length(py)),jn=smoothstep(.015+fw,.003-fw*.3,e)*mix(1.,.55,smoothstep(.02,.12,fw)),rim=smoothstep(.085,.02,e);
  vec3 O=vec3(id*7.3,0.,id*11.7);Dt d1=det(P+O,Ng,px,py,.95,1.,2.,.018,sh),d2=det(P+O.zxy,Ng,px,py,.40,13.,9.,.007,sh&&di<9.);float b1=n3(P*2.3+O).g,c=n3(P*8.7).r,w1=smoothstep(.30,.65,n3(P*.8).g*.6+b1*.4);
  vec3 k=mix(mix(vec3(.225,.190,.148),vec3(.330,.288,.226),fract(id*5.7)),mix(vec3(.260,.205,.145),vec3(.360,.300,.220),fract(id*9.1)),smoothstep(.35,.7,a))*(.84+.34*b1);k*=mix(vec3(1.),mix(vec3(dot(d1.c,vec3(.34))),d1.c,.45)*.8+.2,f)*mix(1.,.55+.45*dot(d2.c,vec3(.34)),f2);k=mix(k,k*1.15+.012,w1);
  k=mix(k,vec3(.115,.082,.050)*(.7+.6*c),max(jn*.72,rim*.22*(1.-w1)+smoothstep(.60,.76,n3(P*1.1+.4).g*.6+c*.4)*.45));k=mix(k,vec3(.055,.078,.02)*(.6+.8*c),smoothstep(.55,.75,n3(P*.8+.7).g*.6+n3(P*3.3).r*.25+jn*.22)*.5);
  vec2 g=vec2(q.x<lw-q.x?-1.:1.,q.y<cw-q.y?-1.:1.)*step(vec2(min(q.x,lw-q.x),min(q.y,cw-q.y)),vec2(min(q.y,cw-q.y),min(q.x,lw-q.x)));N=normalize(Ng+(vec3(g.x,0.,g.y)*.42*rim*(1.-jn)+vec3(id-.5,0.,fract(id*7.7)-.5)*.10)*f+d1.n*.6*f+d2.n*.5*f2);gs=d1.s*mix(1.,d2.s,f2);gc=mix(1.,.62,jn)*mix(1.,.62+.5*d1.h,f);if(vU.z>.5){float e_=min(vU.x,vU.y-vU.x),q2=n3(P*.75+.2).g*.55+b1*.3+c*.15,dr=smoothstep(.10+1.5*max(0.,q2-.30),.0,e_),pt=smoothstep(.56,.70,q2+.10*jn);dr=max(dr,pt*.75);vec3 s=mix(vec3(.120,.082,.052),vec3(.205,.150,.098),b1*.6+c*.4)*mix(1.,.6+.4*dot(d2.c,vec3(.34)),f2);k=mix(k,s,dr*.86);k=mix(k,vec3(.055,.080,.020)*(.6+.8*c),smoothstep(.50,.66,n3(P*1.3+.7).g*.6+b1*.3+.12*jn)*smoothstep(1.1,.1,e_)*.7);N=normalize(mix(N,normalize(Ng+(vec3(c,b1,n3(P*9.1+.7).r)-.5)*.35*f2),dr*.6));}al=k*mix(1.,.55,uWet);ro=mix(mix(.90,.76,w1),.30,uWet);}
 else if(m==17){ // soil, fallen brick, old mortar and stone in the joints
  vec3 px=dFdx(P),py=dFdy(P);float k=floor(vU.w+.5),f=exp(-di*.014),f2=exp(-di*.10),b1=n3(P*2.9).g,c=n3(P*9.1).r,b2=n3(P*1.05+.3).g;bool sh=di<30.&&dot(Ng,uSunDir)>0.;
  if(k<.5&&min(vU.x*1.4,1.-vU.x)<.015+.24*sat(b1*.55+c*.65-.18))discard;
  vec3 O=k<.5?vec3(0.):vec3(vU.x*7.3,vU.x*3.1,vU.x*11.7);Dt d1=det(P+O,Ng,px,py,k<.5?.80:.46,k<.5?14.:k<1.5?3.:k<2.5?6.:1.,2.,.018,sh),d2=det(P+O.zxy,Ng,px,py,k<.5?.42:.30,k<.5?4.:13.,9.,.008,sh&&di<9.);float l1=dot(d1.c,vec3(.34)),l2=dot(d2.c,vec3(.34)),up=sat(Ng.y);
  vec3 so=mix(vec3(.098,.066,.042),vec3(.190,.134,.086),b1*.7+c*.3),lm=mix(vec3(.330,.275,.200),vec3(.480,.415,.315),c);
  if(k<.5){al=so*mix(1.,.45+.55*l1,f);float cr=smoothstep(.60,.72,n3(P*5.7+.2).g*.45+n3(P*13.).r*.35+d2.h*.25);al=mix(al,mix(lm,vec3(.29,.13,.075),step(.62,n3(P*3.9).r)),cr*vU.y*f);al=mix(al,vec3(.165,.098,.045)*(.6+.8*c),smoothstep(.56,.70,n3(P*1.7+.6).g*.5+n3(P*7.3).g*.5)*.55*up);}
  else if(k<1.5){al=mix(vec3(.235,.092,.050),vec3(.370,.178,.105),fract(vU.x*7.7)*.6+b1*.4);al=mix(al,lm,smoothstep(.56,.66,n3(P*6.1+O).g*.6+c*.4)*.75);}
  else if(k<2.5){al=lm*(.80+.35*fract(vU.x*5.3));al=mix(al,vec3(.30,.135,.080),smoothstep(.66,.74,n3(P*17.+O).g)*.6);}
  else al=mix(vec3(.150,.132,.110),vec3(.270,.240,.196),fract(vU.x*7.7)*.6+b1*.4);
  if(k>.5){al*=mix(1.,.40+.60*l1,f)*mix(1.,.55+.45*l2,f2);al=mix(al,vec3(.050,.046,.039)*(.7+.6*c),smoothstep(.52,.68,n3(P*3.3+O).g*.6+c*.4)*.60);al=mix(al,so,(1.-smoothstep(.25,.62,vF+(c-.5)*.25))*.8);al=mix(al,so*1.15,up*smoothstep(.45,.75,b2)*.35);}
  al=mix(al,vec3(.050,.078,.018)*(.6+.8*c),smoothstep(.52,.70,b2*.55+b1*.30+c*.15+.05*up)*smoothstep(-.1,.6,Ng.y)*(k>.5?.42:.75));
  N=normalize(Ng+d1.n*.85*f+d2.n*.6*f2+(vec3(c,n3(P*9.1+.4).g,n3(P*9.1+.7).r)-.5)*.30*f2);gs=d1.s*mix(1.,d2.s,f2);gc=mix(.42,1.,sat(vF))*mix(1.,.55+.6*d1.h,f);al*=mix(1.,.55,uWet);ro=mix(.93,.36,uWet);}
 else if(m==9){vec3 T,B;wFrame(Ng,T,B);brickCol(P,Ng,T,B,vec2(dot(P,T),dot(P,B)),9.,di,al,N,ro);gs=mS;gc=mC;}
 else if(m==6||m==8){vec3 px=dFdx(P),py=dFdy(P);bool sh=di<60.&&dot(Ng,uSunDir)>0.;float f=exp(-di*.012);Dt d1=det(P,Ng,px,py,1.7,6.,3.,.03,sh),d2=det(P,Ng,px,py,.52,6.,9.,.008,sh&&di<14.);float f2=exp(-di*.09);
  float y=P.y-103.4,run=n3(vec3(P.x*.9,P.y*.09,P.z*.9)).g*.6+n3(vec3(P.x*2.3,P.y*.16,P.z*2.3)).r*.4;vec3 pl=mix(vec3(.170,.106,.063),vec3(.315,.215,.132),smoothstep(.32,.68,a*.45+b*.55));
  pl=mix(pl,vec3(.052,.044,.037),smoothstep(.44,.82,run)*mix(.45,.8,sat(Ng.y*.9+.25)));pl=mix(pl,vec3(.42,.325,.225),smoothstep(.5,.85,n3(P*.42+.3).g)*.45);
  pl=mix(pl,vec3(.055,.075,.022),smoothstep(.55,.72,n3(P*.52+.7).r*.55+n3(P*2.1).g*.45)*sat(Ng.y+.35)*.38);
  // hairline cracks in the old render
  float ck=abs(n3(P*.55+.2).r-.5)*.62+abs(n3(P*1.7).g-.5)*.12;pl*=mix(1.,.38,(1.-smoothstep(.0,.0075,ck))*f);
  pl*=mix(.5,1.,sat(y*1.6+.25));
  if(m==8){vec3 lm=mix(vec3(.40,.335,.25),vec3(.25,.195,.135),smoothstep(.35,.65,b));lm=mix(lm,vec3(.07,.06,.05),smoothstep(.5,.75,run)*.6);float h=smoothstep(.47,.53,n3(P*.33+.4).g*.8+n3(P*1.9).r*.2);vec3 a2,N2;float r2;brickMat(P,Ng,di,a2,N2,r2);pl=mix(lm,a2*.8,h);d1.h=mix(d1.h,.25,h);}
  al=pl*mix(vec3(1.),vec3(.5+.62*dot(d1.c,vec3(.34))),f)*mix(vec3(1.),vec3(.45+.6*dot(d2.c,vec3(.34))),f2);N=normalize(Ng+d1.n*.75*f+d2.n*.6*f2);gs=d1.s*mix(1.,d2.s,f2);gc=mix(1.,.5+.6*d1.h,f);{float ao=vU.x;gc*=mix(.3,1.,ao);al*=mix(vec3(.34,.27,.22),vec3(1.),smoothstep(.0,.85,ao));}al*=mix(1.,.55,uWet);ro=mix(.88,.38,uWet);}
 else{vec3 px=dFdx(P),py=dFdy(P);Dt d1=det(P,Ng,px,py,1.9,2.,1.,.02,di<45.);float f=exp(-di*.013);al=mix(vec3(.150,.082,.046),vec3(.265,.160,.095),b*.6+n3(P*2.7).r*.4)*mix(vec3(1.),clamp(d1.c,.3,1.9),.9*f);al=mix(al,vec3(.075,.052,.033),smoothstep(.45,.7,n3(vec3(P.x*1.6,P.y*.35,P.z*1.6)).g*.65+n3(P*5.1).r*.35)*.7);al=mix(al,vec3(.05,.075,.02),smoothstep(.52,.72,n3(P*1.1+.3).g*.6+n3(P*4.3).r*.4)*smoothstep(-.2,.6,Ng.y)*.6);al*=mix(1.,.55,uWet);N=normalize(Ng+d1.n*f);gs=d1.s;al*=mix(.10,1.,sat(vF));}
 if(m==9){{float rn=n3(vec3(P.x*.7,P.y*.07,P.z*.7)).g*.6+n3(vec3(P.x*1.9,P.y*.12,P.z*1.9)).r*.4;al=mix(al,vec3(.04,.035,.03),smoothstep(.5,.8,rn)*.4);}{float ao=mix(.38,1.,vU.x);gc*=ao;al*=mix(.7,1.,ao);}al=mix(al,vec3(.06,.095,.02),smoothstep(.42,.75,n3(P*.33+.5).g*.5+n3(P*1.6).r*.25+n3(P*6.3).g*.25)*smoothstep(.45,.95,Ng.y)*.6);}
 float vis=dot(Ng,uSunDir)>0.?1.:0.;if(vis>0.){vec3 o_=P+Ng*.3;vis=shadowTrees(P+Ng*.07,gl_FragCoord.xy);if(vis>0.)vis*=shadowRock(o_,uSunDir,.6,18);}
 vec3 E=giTrace(P+Ng*.35,Ng,gl_FragCoord.xy);E=mix(E,vec3(dot(E,vec3(.3,.5,.2))),m==2||m==5||m==15||m>15?.6:.35);if(m==16)E*=2.3;else if(m==17)E*=1.+vU.z*mix(.95,.5,uWet);vis*=gs;E*=gc;vis*=cloudShade(P);vec3 col=lit(P,N,V,al,ro,f0,vis,E*vec3(1.02,1.,.96)*uAmb);
 if(gloss>.02&&di<60.){vec3 Nr=normalize(mix(Ng,N,.16)+(vec3(ign(gl_FragCoord.xy+7.),ig2(gl_FragCoord.xy),ign(gl_FragCoord.xy+51.))-.5)*.05),R=reflect(-V,Nr);float F=.09+.24*pow(1.-max(dot(Nr,V),0.),3.);vec4 h=ssr(P,Ng,R,.12+.1*ign(gl_FragCoord.xy+17.),26,1.22);vec3 rf=h.a<.98?mix(cliffSeen(P+Ng*.05,R),h.rgb,h.a):h.rgb;rf/=1.+.30*dot(rf,vec3(.3,.5,.2));col=mix(col,col*(1.-F)+rf*F*1.15,gloss*.9);}
 o=vec4(col,1.);}`;

// ---------- vegetation ----------
const SWAY=`vec3 sway(vec3 w,vec3 base,float h,float ph,float fl){float g=gustAt(base.xz);float s=uWind.z;float A=s*(.25+1.1*g);vec3 d=vec3(uWind.x,0.,uWind.y);float k=h*h;w+=d*A*k*(1.05+.45*sin(uTime*(1.1+.5*s)+ph*6.28+base.x*.05));w.xz+=vec2(-d.z,d.x)*A*k*.35*sin(uTime*1.7+ph*9.);w+=fl*(.02+.13*s*(.35+g))*vec3(sin(uTime*6.3+w.x*2.1+ph*20.),sin(uTime*7.7+w.z*2.7),cos(uTime*5.9+w.y*2.3));return w;}`;
export const TREE_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec3 normal;in vec4 aL;in vec2 uv;in vec4 iA;in vec4 iB;out vec3 vP;out vec3 vN;out vec2 vUv;out vec4 vK;flat out vec2 vT;flat out float vLy;out vec3 vL;out float vRk;out float vAm;flat out vec2 vFd;flat out float vIn;flat out float vSh;
`+SWAY+`void main(){vRk=1.;vSh=0.;
#ifndef PLANT
 vSh=step(4.5,iB.y);
#endif
vFd=vec2(0.,1.);float fd=distance(iA.xyz,uLod);vIn=1.;
#if !defined(PLANT) && !defined(MID) && !defined(SHADOW)
 if(aL.x>.5&&uQual>.5)vIn=mix(.30,.60,smoothstep(26.,41.,iB.y>4.5?fd*1.6:fd));
#endif
#ifdef MID
 if(aL.x>.5&&uQual>.5)vIn=mix(.60,.70,smoothstep(44.,90.,iB.y>4.5?fd*1.6:fd));
#endif
#ifdef PLANT
 float pr=mod(iB.y,2.),pD=floor(iB.y*.5)*uPD;vFd.x=smoothstep(pD*.70,pD,fd);
#ifdef SHADOW
 if(fd>min(pD,58.)){gl_Position=vec4(0.,0.,2.,1.);return;}
#else
 if(fd>pD){gl_Position=vec4(0.,0.,2.,1.);return;}
#endif
#else
 vFd.x=smoothstep(FADE0,FADE1,fd);
#ifdef MID
 float fb=fd*(iB.y>4.5?1.8:1.);vFd.x=smoothstep(FADE0,FADE1,fb);if(fb>FADE1){gl_Position=vec4(0.,0.,2.,1.);return;}
 vFd.y=smoothstep(FADEN0,FADEN1,fd);
#endif
#ifndef SHADOW
 if(fd>FADE1||vFd.y<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
#endif
#endif
 {vec2 gu=(iA.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});float fo=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))&&iA.y<125.?textureLod(tGround,gu,2.).b:iA.y>125.?0.:1.;
#ifdef PLANT
 vAm=mix(1.,.46,fo);
#else
 if(iB.y>5.5)fo=0.;
 vAm=mix(1.,mix(.40,1.05,smoothstep(1.5,11.,position.y*iA.w)),fo);
#endif
 }vLy=aL.w;float c=cos(iB.x),s=sin(iB.x);vec3 p=position;p.xz=mat2(c,-s,s,c)*p.xz;vec3 n=normal;n.xz=mat2(c,-s,s,c)*n.xz;vL=p*iA.w;vec3 w=iA.xyz+p*iA.w;
#ifdef PLANT
 w=sway(w,iA.xyz,p.y*iA.w*.26*(1.-pr),iB.w,aL.x*(.3*(1.-pr)+.13*aL.z));
#else
 w=sway(w,iA.xyz,p.y/13.*iA.w,iB.w,aL.x*.5);
#endif
 vP=w;vN=n;vUv=uv;vK=vec4(aL.y,aL.x,aL.z,gustAt(iA.xz));vT=vec2(iB.z,iB.w);
#ifdef SHADOW
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
#else
 
#ifdef MID
 vRk=shadowRock(vP,uSunDir,1.5,6);
#else
 vRk=shadowRock(vP,uSunDir,1.,10);
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
#endif
}`;
const LEAFC=`vec3 shrCol(vec3 a,float r){float h=fract(r*23.7);vec3 g=mix(vec3(1.30,1.30,1.02),vec3(1.95,1.66,.94),h);return a*mix(g,vec3(1.75,1.62,1.62),smoothstep(.70,.74,fract(r*51.3))*.8);}vec3 leafCol(float tint,float rnd,float g){vec3 a=mix(vec3(.036,.058,.014),vec3(.074,.104,.026),sat(tint*1.3));a=mix(a,vec3(.110,.138,.032),smoothstep(.76,1.,tint));a=mix(a,vec3(.12,.105,.05),smoothstep(.62,1.1,rnd*.75+uDry*.45)*.6);a=mix(a,a*vec3(1.35,1.02,.8),uDry*.5);a*=vec3(.80,.88,.82);return mix(a,a*1.35+vec3(.02,.028,.014),g*uWind.z*.55);}
vec3 leafLit(vec3 P,vec3 N,vec3 V,vec3 al,float vis,float ao,float leaf){vec3 L=uSunDir;float nl=dot(N,L);float d=sat(nl*.75+.25);d*=d*.9+.2;float tr=leaf*(.35*sat(-nl*.7+.45)+.75*pow(sat(dot(-V,L)),5.));vec3 c=al/PI*uSunCol*vis*d*.88;c+=al*vec3(1.38,1.34,.45)/PI*uSunCol*vis*tr*mix(.25,1.,ao);c+=al/PI*irr(N)*mix(vec3(1.02,1.05,.78),vec3(1.,1.02,.92),ao)*mix(.12,1.08,ao*ao*.5+ao*.5)*mix(.42,1.16,sat(N.y*.62+.45))*uAmb;float ro=mix(.52,.3,uWet);vec3 H=normalize(L+V);c+=uSunCol*vis*min(ggx(sat(dot(N,H)),ro),2.)*(.005+.012*uWet)*sat(nl)*ao*leaf;c+=neu(sky(vec3(N.x,abs(N.y)+.15,N.z)))*.012*leaf*ao*(1.+2.*uWet);return c;}`;
const VMEAN=`const vec3 VM[3]=vec3[3](${MEAN.map(m=>`vec3(${m.map(f).join()})`).join()});const vec3 LW=vec3(.3,.55,.15);`;
export const TREE_FS=COMMON+LEAFC+VMEAN+`uniform highp sampler2DArray tVeg,tSpN;in vec3 vP;in vec3 vN;in vec2 vUv;in vec4 vK;flat in vec2 vT;flat in float vLy;in vec3 vL;in float vRk;in float vAm;flat in vec2 vFd;flat in float vIn;flat in float vSh;layout(location=0) out vec4 o;
void main(){vec3 N=normalize(vN);float leaf=step(.5,vK.y);vec3 q=vec3(vUv,floor(vLy+.5));vec2 ux=dFdx(vUv),uy=dFdy(vUv);
#if !defined(PLANT) && !defined(SHADOW)
 if(leaf<.5&&(vLy<3.5||abs(vLy-6.)<.5)){vec3 lx=dFdx(vL),ly=dFdy(vL),a=abs(normalize(cross(lx,ly)+N*1e-6));float jn=ign(gl_FragCoord.xy)-.5;bool s=a.x>a.z+jn*.4,h=a.y>max(a.x,a.z)+.12+jn*.3;q=vec3((h?vL.xz:s?vL.zy:vL.xy)*vec2(.85,.62),6.);ux=(h?lx.xz:s?lx.zy:lx.xy)*vec2(.85,.62);uy=(h?ly.xz:s?ly.zy:ly.xy)*vec2(.85,.62);}
#endif
 ux*=uMb;uy*=uMb;if(leaf>.5){ux*=.7;uy*=.7;}vec4 t=vLy>90.?vec4(vec3(.2),1.):textureGrad(tVeg,q,ux,uy);vec3 px=dFdx(vP),py=dFdy(vP);if(leaf>.5){vec2 fw=max(abs(ux),abs(uy))*1024.;float lo=max(0.,log2(max(max(fw.x,fw.y),1.)));
#if !defined(PLANT) && !defined(SHADOW)
 // once leaves are smaller than a pixel, cover the right share of pixels instead of filling the whole sprig
 float hk=smoothstep(1.1,2.8,lo);if(t.a*mix(1.+lo*.17,1.22,hk)<mix(.45,.06+.88*ign(gl_FragCoord.xy+floor(vT.y*61.)),hk))discard;}
#else
 if(t.a*(1.+lo*.17)<.45)discard;}
#endif
#ifndef PLANT
 float cg=.5;if(leaf>.5){cg=n30(vL*.085+vec3(vT.y*3.1,vT.y*1.7,.2)).g;float hole=smoothstep(.57,.66,cg)*(1.-vSh);if(hole>.02&&t.a*(1.-hole*.9)<.45*hole+.02||hole>.97)discard;}
#ifdef SHADOW
 if(leaf>.5&&sunGap(vP)>.545)discard;
#endif
#endif
#if !defined(PLANT) && !defined(SHADOW)
 if(leaf>.5&&smoothstep(.45,1.05,distance(vP,uCam))<ign(gl_FragCoord.xy+61.))discard;
#endif

#ifndef SHADOW
 float di=distance(vP,uCam);{float jf=ign(gl_FragCoord.xy);if(vFd.x>jf||vFd.y<=jf&&vFd.y<1.)discard;}
 vec3 V=normalize(uCam-vP),al;float dt=ux.x*uy.y-ux.y*uy.x,sg=dt<0.?-1.:1.;vec3 T=normalize((px*uy.y-py*ux.y)*sg+vec3(1e-9,0.,0.)),B=normalize((py*ux.x-px*uy.x)*sg+vec3(0.,1e-9,0.));
#ifndef PLANT
 if(leaf>.5){float ew=abs(dot(normalize(cross(px,py)),V));if(smoothstep(.10,.34,ew)<ign(gl_FragCoord.xy+27.))discard;}
#endif
#ifdef PLANT
 al=t.rgb*mix(.85,1.3,vT.y)*mix(vec3(1.),vec3(1.12,1.,.72),sat(vT.x*.7+uDry*.35));{float gr=sat((t.g-max(t.r,t.b))*9.);al=mix(al,vec3(dot(al,vec3(.34)))*vec3(1.08,1.12,.5),gr*.38);}if(vK.z>.5){float h=fract(sin(dot(floor(vL*9.),vec3(12.99,78.23,37.72)))*43758.5);al*=mix(vec3(.40,.60,.44),vec3(.74,.84,.58),h*h)*(.62+.9*dot(t.rgb,vec3(.34)))*mix(1.,.56,uWet);}if(vLy>90.){float id=vUv.x,u=vUv.y,i2=fract(id*17.3);al=mix(vec3(.052,.072,.020),mix(vec3(.085,.145,.022),vec3(.150,.215,.036),i2),smoothstep(.0,.55,u));al=mix(al,vec3(.235,.265,.075),smoothstep(.55,1.,u)*(.35+.5*i2));al=mix(al,mix(vec3(.21,.165,.080),vec3(.38,.31,.165),i2),smoothstep(.80-.32*uDry-.12*vT.x,.90,id)*(.55+.45*u));al*=mix(.78,1.18,vT.y);al=mix(al,al*vec3(1.25,1.02,.72),vT.x*.45+uDry*.25);}else if(vLy>23.5){al=mix(vec3(dot(al,vec3(.34)))*vec3(1.16,1.,.80),al,.42);float w=uWet;al*=mix(1.,.55,w);float mo=smoothstep(.45,.65,n3(vP*.8).g*.6+n3(vP*2.7).r*.4)*smoothstep(-.1,.7,N.y);al=mix(al,vec3(.05,.078,.018),mo*.65);}if(dot(N,V)<0.)N=-N;if(leaf>.5)N=normalize(N+vec3(0.,.55,0.));float ao=vK.x;
#else
 float ao=vK.x;if(leaf>.5){vec3 m=VM[int(q.z)],nm=texture(tSpN,q).rgb*2.-1.;float L=dot(t.rgb,LW)/dot(m,LW);al=leafCol(vT.x,vT.y,vK.w)*mix(vec3(L),t.rgb/m,.85);if(vSh>.5)al=shrCol(al,vT.y);if(dot(T,T)>.5)N=normalize(N*.8+(T*nm.x+B*nm.y)*.95);ao*=mix(.5,1.,sat(nm.z))*mix(.55,1.1,sat(L*.75))*mix(1.08,.55,smoothstep(.42,.60,cg));}
 else{float k=exp(-di*.03),l0=dot(t.rgb,LW),lx=dot(texture(tVeg,q+vec3(.004,0.,0.)).rgb,LW),ly=dot(texture(tVeg,q+vec3(0.,.004,0.)).rgb,LW);al=t.rgb*.95;al=mix(dot(al,vec3(.34))*vec3(1.16,1.,.80),al,.45);al=mix(al,vec3(.05,.07,.02),smoothstep(.5,.7,n3(vP*.7).r)*.4*sat(1.-(vP.y-0.)*.0));N=normalize(N-(T*(lx-l0)+B*(ly-l0))*5.*k);}
#endif
#ifdef PLANT
 float vis=shadowTrees(vP+uSunDir*mix(.05,.22,leaf*step(vK.z,.5)),gl_FragCoord.xy);
#else
 float vis=shadowTrees(vP+uSunDir*mix(.05,.22,leaf),gl_FragCoord.xy);
#endif
vis*=vRk*cloudShade(vP)*(leaf>.5?mix(.20,1.,sat(vIn*2.2-.9)):1.);o=vec4(leafLit(vP,N,V,al,vis,ao*vAm*vIn,leaf),.5);
#else
 o=vec4(1.);
#endif
}`;
// single leaves: no cut-outs, so every edge is a true edge
export const LEAF_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec4 aB;in vec4 aO;in vec4 aN;in vec2 uv;in vec4 iA;in vec4 iB;out vec3 vP;out vec3 vN;out vec2 vUv;out vec3 vK;flat out vec4 vT;flat out float vSh;
`+SWAY+`void main(){vSh=step(4.5,iB.y);float fd=distance(iA.xyz,uLod)*(iB.y>4.5?1.6:1.),rn=aO.w,fl=1.-smoothstep(25.+10.*rn,33.+10.*rn,fd),k=1.;
#ifdef L0
 if(aB.w>.7)k=1.-smoothstep(6.+11.*rn,14.+11.*rn,fd);else k=1.+.17*smoothstep(6.,25.,fd);
#endif
#ifdef L1
 k=1.17;if(aB.w>.3)k*=fl;else k=mix(1.25,k,1.-smoothstep(25.,43.,fd));
#endif
#ifdef L2
 if(aB.w>.1)k=1.25*(1.-smoothstep(54.+18.*rn,66.+18.*rn,fd));else k=mix(1.25,1.6,smoothstep(48.,84.,fd));
#endif
#ifdef L3
 if(aB.w>.02)k=1.6*(1.-smoothstep(86.+14.*rn,96.+14.*rn,fd));else k=mix(1.6,2.3,smoothstep(84.,110.,fd));
#endif
#ifdef L4
 k=2.3*(1.-smoothstep(126.+18.*rn,140.+18.*rn,fd));
#endif
 gl_Position=vec4(0.,0.,2.,1.);vP=vN=vK=vec3(0.);vUv=vec2(0.);vT=vec4(0.);if(k<=.01)return;if(vSh>.5&&fract(rn*71.3+iB.w*5.)>mix(.42,1.,smoothstep(.15,.85,iA.w)))return;
 float c=cos(iB.x),s=sin(iB.x);mat2 R=mat2(c,-s,s,c);vec3 b=aB.xyz,o=aO.xyz*.4,n=aN.xyz;b.xz=R*b.xz;o.xz=R*o.xz;n.xz=R*n.xz;b*=iA.w;
#ifndef L0
 // the far side of a crown is hidden by the crown itself
 if(iB.y<4.5){vec3 cc=vec3(0.,7.*iA.w,0.);if(dot(b-cc,normalize(uCam-iA.xyz-cc))<
#ifdef L1
 -2.2
#else
 -.9
#endif
 )return;}
#endif
 float cg=n30(b*.085+vec3(iB.w*3.1,iB.w*1.7,.2)).g;if(cg>.615&&vSh<.5)return;
 vec3 w=sway(iA.xyz+b,iA.xyz,b.y/13.,iB.w,.5);float l=length(o),g=gustAt(iA.xz),a=uWind.z*(.10+.55*g)*sin(uTime*(5.+4.*rn)+rn*61.+w.x*1.3)+.05*sin(uTime*1.7+rn*40.);
 k*=smoothstep(.35,.95,distance(w,uCam));if(aN.w<0.){vec3 sd=cross(n,uCam-w);w+=sd/max(length(sd),1e-4)*aO.x*.4*k;}else w+=(o+n*l*a*.55)*k*mix(1.,iA.w,.4);
 {vec2 gu=(iA.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});float fo=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))&&iA.y<125.?textureLod(tGround,gu,2.).b:iA.y>125.?0.:1.;if(iB.y>5.5)fo=0.;vK.x=aN.w*mix(1.,mix(.40,1.05,smoothstep(1.5,11.,b.y)),fo)*mix(1.08,.62,smoothstep(.42,.60,cg));}
 vP=w;vN=normalize(n+vec3(o.z,0.,-o.x)*a);vUv=uv;
#if defined(L2) || defined(L3) || defined(L4)
 vK.y=shadowRock(w,uSunDir,1.5,4);
#else
 vK.y=shadowRock(w,uSunDir,1.,8);
#endif
 vK.z=g;vT=vec4(iB.z,iB.w,rn,fract(rn*57.3+iB.w*7.));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const LEAF_FS=COMMON+LEAFC+`uniform highp sampler2DArray tVeg;uniform float uLy;in vec3 vP;in vec3 vN;in vec2 vUv;in vec3 vK;flat in vec4 vT;flat in float vSh;layout(location=0) out vec4 o;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN),L=uSunDir;bool un=dot(N,V)<0.;if(un)N=-N;vec3 t=texture(tVeg,vec3(vUv,uLy)).rgb;const vec3 LW=vec3(.3,.55,.15);float lm=dot(t,LW)/(uLy>15.?.0435:.094);
 vec3 al=leafCol(vT.x,vT.y,vK.z)*mix(.12,1.,min(lm,2.2))*1.12;if(vSh>.5)al=shrCol(al,vT.y);float gl=vSh>.5?.30+.7*uWet:1.;
 // no two leaves alike: young ones pale and yellowish, old ones dark, a few turning
 float r=vT.w;al*=mix(.58,1.30,vT.z*vT.z*.5+vT.z*.5);al=mix(al,al*vec3(1.35,1.20,.66),smoothstep(.74,1.,r)*.65);al=mix(al,dot(al,LW)*vec3(2.6,1.5,.45),step(.982,r)*.8);if(un)al=mix(al,dot(al,LW)*vec3(1.12,1.22,.86),.55)*1.22;
 bool tw=vK.x<0.;if(tw)al=vec3(.085,.062,.040)*mix(.7,1.4,vT.z);float ao=abs(vK.x),di=distance(vP,uCam);float vis=shadowTrees(vP+L*.30,gl_FragCoord.xy)*vK.y*cloudShade(vP);
 float fz=smoothstep(12.,62.,di);al*=mix(1.,.86,fz);float nl=dot(N,L);vec3 c=al/PI*uSunCol*vis*mix(sat(nl)*.95+.05,sat(nl*.62+.30)*.86,fz);
 // sun through the blade
 if(!tw)c+=al*vec3(1.28,1.55,.36)/PI*uSunCol*vis*(sat(-nl)*.72+.30*pow(sat(dot(-V,L)),6.))*mix(.45,1.,ao);
 vec3 Na=normalize(N+vec3(0.,.45,0.));c+=al/PI*irr(Na)*mix(vec3(1.10,1.06,.74),vec3(1.05,1.02,.88),ao)*mix(.14,1.08,ao*ao*.5+ao*.5)*mix(.40,1.16,sat(N.y*.55+.5))*uAmb;
 // waxy skin: a tight glint from the sun, a sheen from the sky
 vec3 H=normalize(L+V);float ro=max(mix(un?.62:.40,.22,uWet),min(.24+di*.012,.6)),fr=pow(1.-sat(dot(N,V)),5.);c+=gl*uSunCol*vis*min(ggx(sat(dot(N,H)),ro),3.5)*sat(nl)*(un?.006:.030)*mix(.5,1.,sat(lm))*ao*(1.-.9*fz);c+=gl*(1.-.9*fz)*neu(sky(reflect(-V,N)*vec3(1.,.8,1.)+vec3(0.,.25,0.)))*(un?.010:.030+.17*fr)*ao*ao*(1.+.5*uWet);
 o=vec4(c,.62);}`;
export const CAPT_VS=`precision highp float;uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec3 normal;in vec4 aL;in vec2 uv;out vec3 vN;out vec2 vUv;out vec4 vK;out float vD;flat out float vLy;out vec3 vO;void main(){vO=position;vN=normal;vUv=uv;vK=aL;vLy=aL.w;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);vD=gl_Position.z*.5+.5;}`;
export const CAPT_FS=COMMON+`uniform highp sampler2DArray tVeg,tSpN;uniform float uPx,uHo;`+VMEAN+`in vec3 vN;in vec2 vUv;in vec4 vK;in float vD;in vec3 vO;flat in float vLy;layout(location=0) out vec4 a;layout(location=1) out vec4 b;float hh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}void main(){vec3 N=normalize(vN);float leaf=step(.5,vK.x),l=.5,ao=vK.y;vec3 q=vec3(vUv,floor(vLy+.5));vec4 t=texture(tVeg,q,-.5);if(leaf>.5){float ew=uPx*uPx/max(length(cross(dFdx(vO),dFdy(vO))),1e-9);if(smoothstep(.10,.34,ew)<hh(vec3(gl_FragCoord.xy,3.)))discard;if(t.a*1.2<.06+.88*hh(vec3(gl_FragCoord.yx,11.)))discard;float cg=n30(vO*.085+vec3(1.55,.85,.2)).g,hole=smoothstep(.57,.66,cg)*uHo;if(hole>.02&&t.a*(1.-hole*.9)<.45*hole+.02||hole>.97)discard;float L=dot(t.rgb,LW)/dot(VM[int(q.z)],LW);l=sat(L*.5);vec3 n=texture(tSpN,q).rgb*2.-1.,px=dFdx(vO),py=dFdy(vO);vec2 ux=dFdx(vUv),uy=dFdy(vUv);float sg=ux.x*uy.y-ux.y*uy.x<0.?-1.:1.;vec3 T=normalize((px*uy.y-py*ux.y)*sg+vec3(1e-9,0.,0.)),B=normalize((py*ux.x-px*uy.x)*sg+vec3(0.,1e-9,0.));N=normalize(N*.8+(T*n.x+B*n.y)*1.05);ao*=mix(.5,1.,sat(n.z))*mix(.55,1.1,sat(L*.75))*mix(1.08,.55,smoothstep(.42,.60,cg));}a=vec4(l*mix(1.,.85,leaf),leaf,ao*mix(1.,.55,leaf),1.);b=vec4(N*.5+.5,1.);}`;
export const CLEAF_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;uniform float uHo;in vec4 aB;in vec4 aO;in vec4 aN;in vec2 uv;out vec3 vN;out vec2 vUv;flat out vec3 vK;void main(){float cg=n30(aB.xyz*.085+vec3(1.55,.85,.2)).g;vN=aN.xyz;vec3 z=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);if(aN.w>0.&&dot(vN,z)<0.)vN=-vN;vUv=uv;vK=vec3(aO.w,aN.w*mix(1.08,.62,smoothstep(.42,.60,cg)),aN.w);gl_Position=cg>.615&&uHo>.5||aN.w<0.?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(aB.xyz+aO.xyz*.4*1.3,1.);}`;
export const CLEAF_FS=COMMON+`uniform highp sampler2DArray tVeg;uniform float uLy;in vec3 vN;in vec2 vUv;flat in vec3 vK;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){float lm=dot(texture(tVeg,vec3(vUv,uLy)).rgb,vec3(.3,.55,.15))/(uLy>15.?.0435:.094),r=vK.x;a=vec4(sat(.56*mix(.3,1.,min(lm,1.8))*mix(.58,1.35,r*r*.5+r*.5)),1.,vK.y,1.);b=vec4(normalize(normalize(vN)+vec3(0.,.3,0.))*.5+.5,1.);}`;
// a tile is drawn three times as large and averaged, so edges and gaps get their true share
export const TILE_FS=COMMON+`uniform sampler2D tC,tD;uniform vec4 uTile;layout(location=0) out vec4 a;layout(location=1) out vec4 b;void main(){ivec2 p=ivec2(gl_FragCoord.xy-uTile.xy)*3;a=b=vec4(0.);for(int k=0;k<9;k++){ivec2 q=p+ivec2(k%3,k/3);a+=texelFetch(tC,q,0);b+=texelFetch(tD,q,0);}a/=9.;b/=9.;}`;
// octahedral impostors
const OCT=`const float GN=8.;vec2 octE(vec3 d){d.y=max(d.y,.02);d/=abs(d.x)+abs(d.y)+abs(d.z);return vec2(d.x+d.z,d.z-d.x)*.5+.5;}vec3 octD(vec2 e){e=e*2.-1.;vec2 p=vec2(e.x-e.y,e.x+e.y)*.5;return normalize(vec3(p.x,1.-abs(p.x)-abs(p.y),p.y));}`;
export const IMP_VS=COMMON+OCT+SWAY+`uniform mat4 viewMatrix,projectionMatrix;uniform vec2 uAtl;uniform vec4 uBox[8];in vec3 position;in vec4 iA;in vec4 iB;out vec2 vQ;out vec3 vP;flat out vec4 vF;flat out vec4 vG;flat out vec4 vR;flat out vec2 vT;out float vVis;out float vCr;flat out float vFd;flat out float vFo;
void main(){{vec2 gu=(iA.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});vFo=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))&&iA.y<125.?textureLod(tGround,gu,2.).b:iA.y>125.?0.:1.;if(iB.y>5.5)vFo=0.;}vFd=smoothstep(FADE0,FADE1,distance(iA.xyz,uLod)*(iB.y>4.5?1.8:1.));int vi=int(iB.y+.5);vec4 bx=uBox[vi];vec3 ctr=iA.xyz+vec3(0.,bx.y*iA.w,0.);if(vi==6)ctr+=vec3(cos(iB.x),0.,-sin(iB.x))*.62*iA.w;
#ifdef SHADOW
 vec3 vd=uSunDir;
#else
 vec3 vd=normalize(uCam-ctr);
#endif
 float c=cos(iB.x),s=sin(iB.x);vec3 ld=vd;ld.xz=mat2(c,s,-s,c)*ld.xz;vec2 e=octE(normalize(ld))*(GN-1.);vec2 e0=clamp(floor(e),vec2(0.),vec2(GN-2.)),fr=e-e0;vF=vec4(e0,fr);vG=vec4(mod(float(vi),uAtl.x),floor(float(vi)/uAtl.x),c,s);
 vec3 up=abs(vd.y)>.985?vec3(0,0,-1):vec3(0,1,0);vec3 fwd=vd;if(abs(vd.y)>.985){up.xz=mat2(c,-s,s,c)*vec2(0.,-1.);}vec3 rt=normalize(cross(up,fwd)),u2=cross(fwd,rt);vec2 q=position.xy;vQ=q*.5+.5;float R=bx.x*iA.w;vec3 w=ctr+(rt*q.x+u2*q.y)*R;
 w=sway(w,iA.xyz,sat((w.y-iA.y)/13.),iB.w,0.);vP=w;vCr=w.y-iA.y;vR=vec4(R,fwd);vT=vec2(iB.z,iB.w);vVis=1.;
#ifdef SHADOW
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
#else
 vec3 top=iA.xyz+vec3(0.,bx.x*1.1*iA.w,0.);if(iB.y>4.5)top=iA.xyz+(iB.y>5.5?vec3(c,-.3,-s)*.9:vec3(0.,.7,0.))*iA.w;vVis=shadowRock(position.y>0.||iB.y>4.5?top:iA.xyz+vec3(0.,2.,0.),uSunDir,1.,14);if(vFd<=0.)w=vec3(0.,-9e3,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
 // the card of a hanging plant lies against the rock: test its depth a little nearer, so the rock does not cut it
 if(vi==6&&vFd>0.){vec4 q=projectionMatrix*viewMatrix*vec4(w+vd*1.3*iA.w,1.);gl_Position.z=q.z/q.w*gl_Position.w;}
#endif
}`;
export const IMP_FS=COMMON+LEAFC+`const float GN=8.;uniform sampler2D tI0,tI1;uniform vec2 uAtl;in vec2 vQ;in vec3 vP;flat in vec4 vF;flat in vec4 vG;flat in vec4 vR;flat in vec2 vT;in float vVis;in float vCr;flat in float vFd;flat in float vFo;layout(location=0) out vec4 o;
void main(){vec2 px=gl_FragCoord.xy;float n1=ign(px+3.7),n2=ign(px+19.1);vec2 fr=vF.xy+vec2(step(n1,smoothstep(.15,.85,vF.z)),step(n2,smoothstep(.15,.85,vF.w)));vec2 q=vQ;q.x+=sin(uTime*5.+vP.y*1.3+vP.x*.7)*.006*uWind.z;q=clamp(q,.012,.988);vec2 uv=(vG.xy+(fr+q)/GN)/uAtl;vec2 dx=dFdx(vQ)/GN/uAtl,dy=dFdy(vQ)/GN/uAtl;vec4 a=textureGrad(tI0,uv,dx*.6,dy*.6);
 if(a.a<.05+.9*ign(px+31.))discard;
#ifndef SHADOW
 float di=distance(vP,uCam);if(vFd<=ign(px)&&vFd<1.)discard;
 a.rgb/=max(a.a,.01);vec4 b=textureGrad(tI1,uv,dx*.6,dy*.6);vec3 N=normalize(b.rgb/max(b.a,.01)*2.-1.);N.xz=mat2(vG.z,-vG.w,vG.w,vG.z)*N.xz;float leaf=smoothstep(.2,.6,a.g);vec3 V=normalize(uCam-vP);float g=gustAt(vP.xz);if(di<900.){vec4 nq=n30(vP*.95+vG.z);float q=nq.g*.55+nq.r*.45,k=leaf*smoothstep(900.,250.,di);a.b*=mix(1.,.72+.56*smoothstep(.34,.66,q),k);a.r*=mix(1.,.90+.20*smoothstep(.3,.7,q),k);}
 a.b*=mix(1.,mix(.40,1.05,smoothstep(1.5,11.,vCr)),vFo);vec3 al=mix(vec3(.17,.14,.11),leafCol(vT.x,vT.y,g)*2.*a.r,leaf);if(vG.y>.5&&vG.x>.5)al=mix(al,shrCol(al,vT.y),leaf);vec3 S=vP+(N*vR.x*.3+uSunDir*1.2)*leaf;if(vG.y>.5&&vG.x>.5){a.b=mix(a.b,1.,vG.x>1.5?.20:.18);if(vG.x>1.5)al*=mix(vec3(1.),vec3(.76,.78,.68),leaf);}float vis=vVis;if(vis>0.)vis*=shadowTrees(S,px);vis*=cloudShade(vP);vis*=mix(1.,mix(.40,1.08,smoothstep(.12,.62,a.b)),leaf);float far=smoothstep(900.,1500.,di);vis*=mix(1.,mix(.55,1.,a.b),far);
 o=vec4(leafLit(vP,N,V,al,vis,a.b,leaf),.5);
#else
 o=vec4(1.);
#endif
}`;
export const GRASS_VS=COMMON+BASEH+`uniform mat4 viewMatrix,projectionMatrix;uniform float uGR,uGN,uGW;uniform vec4 uGB;in vec3 position;in vec4 iG;out vec3 vP;out vec3 vC;out float vH;out vec3 vN;flat out float vA;
void main(){vA=1.;vec2 tc=(floor(iG.xy*uGN)+.5)/uGN;vec2 b=(floor(uLod.xz/uGR+.5-tc)+iG.xy)*uGR;float d=distance(b,uLod.xz);vP=vec3(0.,-9e3,0.);vC=vec3(0.);vH=0.;vN=vec3(0.,1.,0.);gl_Position=vec4(0.,0.,2.,1.);
 float fo=1.-smoothstep(uGB.y*.34,uGB.y,d),fi=uGB.x>.01?smoothstep(uGB.x*.70,uGB.x*1.18,d):1.;vA=min(sat((fo*1.3-iG.w)*3.4),sat((fi*1.3-iG.w)*3.4));if(vA<=0.)return;
 vec4 m;if(max(abs(b.x-uMic.x),abs(b.y-uMic.y))>uMic.z*.49){if(uGB.x<40.)return;vec2 gu=(b-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});if(any(lessThan(gu,vec2(0.)))||any(greaterThan(gu,vec2(1.))))return;vec4 G=textureLod(tGround,gu,0.);float cl=n30(vec3(mat2(.80,.60,-.60,.80)*b*.083,.15)).g*.5+n30(vec3(mat2(.28,.96,-.96,.28)*b*.031,.55)).r*.5;m=vec4(0.,0.,G.g*(1.-smoothstep(.15,.45,G.r))*(1.-smoothstep(.1,.4,G.a))*smoothstep(.36,.58,cl),.075+.10*smoothstep(.42,.70,cl));}else m=micAt(b);
 if(iG.z>m.b)return;float bi=position.z,h1=fract(iG.z*57.31+bi*.377),h2=fract(iG.w*91.7+bi*.619),h3=fract(h1*17.7+h2*5.3);
 float nh=n30(vec3(b*.21,.1)).r;float h=m.a*(.55+.75*h1*h1+.5*nh)*mix(1.,.85,uDry);float tall=smoothstep(.09,.22,m.a);
 float an=(h1+bi*.37)*6.2832;vec2 dir=vec2(cos(an),sin(an)),sd=vec2(-dir.y,dir.x),q=b+vec2(cos(an*3.1),sin(an*3.1))*uGB.w*h2;float y=baseH(q)+m.r-.008;
 float t=position.y,g=gustAt(b);vec2 w=uWind.xy*uWind.z*(.22+.9*g)*(1.+.35*sin(uTime*4.+b.x*1.7+b.y+h1*2.))*mix(.5,1.,tall);
 float la=n30(vec3(b*.027,.44)).r*13.;vec2 be=dir*(.30+.75*h3)*t*t*h+w*t*t*h+vec2(cos(la),sin(la))*tall*(.35+.45*h2)*t*t*h;float dr=.35*min(dot(be,be)/(h*h+1e-5),1.6);vec3 p=vec3(q.x,y,q.y);p.xz+=sd*position.x*(uGB.z*(.7+.6*h2)*(1.+.6*tall)+distance(b,uCam.xz)*uGW*(1.+.5*(1.-fo)))*(1.-t*t*.92)+be;p.y+=h*t*(1.-dr*t*.55);
 vP=p;vH=t;vec3 fn=normalize(vec3(dir.x*.55,.75,dir.y*.55)+vec3(sd.x,0.,sd.y)*position.x*.45);vN=fn;
 float dry=sat(uDry*1.25-.55+(nh-.5)*1.2+(h3-.5)*.8);vec3 fr=mix(vec3(.090,.150,.022),vec3(.190,.255,.043),h2*.6+nh*.4);fr=mix(fr,vec3(.075,.112,.026),tall*.6);vC=mix(fr,mix(vec3(.27,.215,.095),vec3(.40,.33,.175),h2),dry);if(h3>.9)vC=mix(vC,vec3(.36,.29,.15),.75);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const GRASS_FS=COMMON+`in vec3 vP;in vec3 vC;in float vH;in vec3 vN;flat in float vA;layout(location=0) out vec4 o;void main(){if(vA<1.&&vA<=ign(gl_FragCoord.xy+23.))discard;vec3 V=normalize(uCam-vP),N=normalize(vN);float vis=shadowTrees(vP+vec3(0.,.1,0.),gl_FragCoord.xy);if(vis>0.)vis*=shadowRock(vP,uSunDir,1.,9);vis*=cloudShade(vP);float ao=mix(.40,1.08,sqrt(vH));vec3 al=vC*mix(vec3(.62,.60,.72),vec3(1.12,1.08,.95),vH);float nl=sat(dot(N,uSunDir));vec3 c=al/PI*(uSunCol*vis*(nl*.72+.2*sat(uSunDir.y)+vec3(1.25,1.2,.5)*.85*pow(sat(dot(-V,uSunDir)),3.)*vH)+irr(vec3(0,1,0))*.85*uAmb)*ao;vec3 H=normalize(uSunDir+V);c+=uSunCol*vis*min(ggx(sat(dot(N,H)),mix(.5,.3,uWet)),2.)*.012*vH;c+=sky(vec3(0,1,0))*.018*vH*(1.+3.*uWet);o=vec4(c,.5);}`;

export const BIT_VS=COMMON+BASEH+`uniform mat4 viewMatrix,projectionMatrix;uniform float uGR;in vec3 position;in vec4 iG;out vec3 vP;out vec3 vN;flat out vec4 vC;flat out float vA;
void main(){vA=1.;vec2 b=(floor(uLod.xz/uGR+.5-iG.xy)+iG.xy)*uGR;vec2 gu=(b-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});vec4 G=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))?textureLod(tGround,gu,0.):vec4(0.);vec4 mi=micAt(b);float y=baseH(b)+mi.r,d=distance(b,uLod.xz),h1=fract(iG.z*57.31),h2=fract(iG.w*91.7);float e=.25;vec3 gN=normalize(vec3(baseH(b-vec2(e,0.))-baseH(b+vec2(e,0.)),2.*e,baseH(b-vec2(0.,e))-baseH(b+vec2(0.,e))));bool cap=uMic.w>.5;if(cap)G=vec4(1.,0.,0.,0.);
 float bare=(1.-G.g*.85)*(1.-G.a*2.)*(cap?step(length(b-RC)+2.,rockR(b-RC,169.)):step(rockR(b-RC,60.)+2.,length(b-RC)))*step(.8,gN.y)*(1.-.7*mi.b);float an=iG.z*63.;mat2 r=mat2(cos(an),-sin(an),sin(an),cos(an));vec3 p=position,n;float k;
#ifdef LEAF
 float s=mix(.035,.085,h1);k=step(iG.w,bare*(.12+.95*G.b));vA=1.-smoothstep(uGR*.27,uGR*.49,d);p.y+=(p.x*p.x*.5+p.z*p.z*1.1)*(h2*1.3-.25);n=normalize(vec3(-p.x*(h2-.2),1.,-p.z*2.*(h2-.2)));p.xz=r*p.xz;n.xz=r*n.xz;p*=s;p.y+=.006+.012*h2;vC=vec4(mix(mix(vec3(.16,.075,.03),vec3(.30,.16,.055),h1),mix(vec3(.10,.06,.035),vec3(.34,.25,.06),h2),step(.72,h2)),1.);
#else
 float s=mix(.0018,.0125,pow(iG.w,12.));s*=1.+1.7*step(.993,h1);k=step(h2,bare*mix(.55,1.,G.r));vA=1.-smoothstep(uGR*.24,uGR*.49,d);p*=vec3(1.+.5*h1,.62+.3*h2,1.);p+=.22*sin(p.zxy*5.+iG.z*40.);n=normalize(position+.3*sin(position.zxy*5.+iG.z*40.));p.xz=r*p.xz;n.xz=r*n.xz;p*=s;p.y+=s*.18;vC=vec4(mix(mix(vec3(.27,.145,.08),vec3(.38,.25,.155),h1),mix(vec3(.15,.075,.045),vec3(.42,.34,.26),h1*h1),step(.6,h2)),0.);
#endif
 vec3 w=vec3(b.x,y,b.y)+p;w.y-=dot(p.xz,gN.xz/gN.y);if(k<.5||vA<=0.)w=vec3(0.,-9e3,0.);vP=w;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const BIT_FS=COMMON+`in vec3 vP;in vec3 vN;flat in vec4 vC;flat in float vA;layout(location=0) out vec4 o;void main(){if(vA<1.&&vA<=ign(gl_FragCoord.xy+11.))discard;vec3 N=normalize(vN),V=normalize(uCam-vP);if(vC.a>.5&&dot(N,V)<0.)N=-N;float vis=shadowTrees(vP+vec3(0.,.02,0.),gl_FragCoord.xy);if(vis>0.)vis*=shadowRock(vP+vec3(0.,.3,0.),uSunDir,1.,14);vis*=cloudShade(vP);vec3 al=vC.rgb*(.7+.6*n3(vP*21.).g)*mix(1.,.55,uWet);o=vec4(lit(vP,N,V,al,mix(.8,.3,uWet),.04,vis,irr(N)*.7*uAmb),1.);}`;

// elephants: every joint is a rotation in the vertex shader
export const ELE_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec3 normal;in vec2 uv;in vec4 aW;in vec2 aG;in vec4 iA;in vec4 iB;in vec4 iC;in vec4 iD;out vec3 vP;out vec3 vN;out vec2 vUv;out vec3 vM;flat out vec4 vI;out vec2 vK;
const vec2 J[8]=vec2[8](vec2(2.360,1.180),vec2(2.088,1.335),vec2(1.797,1.451),vec2(1.491,1.512),vec2(1.179,1.528),vec2(0.869,1.493),vec2(0.570,1.407),vec2(0.304,1.255));
void rx(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.yz-=c;p.yz=vec2(p.y*k-p.z*s,p.y*s+p.z*k)+c;n.yz=vec2(n.y*k-n.z*s,n.y*s+n.z*k);}
void ry(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.xz-=c;p.xz=vec2(p.x*k+p.z*s,-p.x*s+p.z*k)+c;n.xz=vec2(n.x*k+n.z*s,-n.x*s+n.z*k);}
void rz(inout vec3 p,inout vec3 n,vec2 c,float a){float s=sin(a),k=cos(a);p.xy-=c;p.xy=vec2(p.x*k-p.y*s,p.x*s+p.y*k)+c;n.xy=vec2(n.x*k-n.y*s,n.x*s+n.y*k);}
void main(){vec3 p=position,n=normal;float t=uTime,sd=iC.x,walk=iB.z,calf=iD.z;vM=position;vI=vec4(iA.w,iD.y,sd,calf);vK=aW.yz;
 // calves: big head, short trunk
 p.yz=mix(p.yz,vec2(2.0,.45)+(p.yz-vec2(2.0,.45))*1.12,calf*aW.x*(1.-aW.y));p.x*=1.+.10*calf*aW.x;
 // trunk
 if(aW.y>.002){float u=fract(t*.085+sd*.37),gr=iC.w,cu=smoothstep(.36,.54,u)*(1.-smoothstep(.76,.97,u))*gr,up=iD.w,sw=sin(t*.7+sd);
  for(int k=7;k>=0;k--){float f=clamp(aW.y*8.-float(k),0.,1.);if(f<=0.)continue;float x=float(k);float a=.035*sin(t*.9+sd*3.-x*.6)*(1.+walk),l=.045*sin(t*.63+sd*5.-x*.45)*(1.+gr*.8);
   a+=cu*(k<3?-.05:k<6?.50:.78)+gr*(1.-cu)*(k<3?-.05-.05*sw:k>5?-.18*sin(t*2.1+sd):0.);a+=up*(k<3?-.42:k<5?-.30:.15);a+=calf*.10*(k>4?1.:0.);
   rx(p,n,J[k],a*f);rz(p,n,vec2(0.,J[k].x),l*f);}}
 // ears
 if(aW.z>.01){float s=position.x>0.?-1.:1.,b=.5+.5*sin(t*.33+sd*2.),fl=sin(t*(1.7+b)+sd*4.)*(.10+.20*b);ry(p,n,vec2(-s*.42,.60),s*aW.z*(max(.0,.10+fl)+iC.y*(.62+.08*sin(t*3.+sd))));}
 // head
 rx(p,n,vec2(2.10,.30),iD.x*aW.x);ry(p,n,vec2(0.,.28),iC.z*aW.x);
 // tail
 if(aW.w>.01){float q=aW.w;rz(p,n,vec2(0.,2.32),q*(.22*sin(t*1.9+sd*6.)+.12*sin(t*4.3+sd)));rx(p,n,vec2(2.32,-2.2),q*(.10+.08*sin(t*1.3+sd)));}
 // legs, in the order hind left, fore left, hind right, fore right
 if(aG.x>.002){float id=floor(aG.y+.5);bool fr=id<1.5;float of=id<.5?.25:id<1.5?.75:id<2.5?0.:.5,ph=fract(iB.y+of),A=.26,a,b=0.;const float du=.68;if(ph<du)a=mix(-A,A,ph/du);else{float q=(ph-du)/(1.-du);a=mix(A,-A,q*q*(3.-2.*q));b=sin(q*PI);}
  float kn=smoothstep(1.10,.80,position.y);rx(p,n,fr?vec2(.93,.04):vec2(.98,-1.80),b*walk*(fr?.85:.60)*kn);rx(p,n,fr?vec2(.32,.02):vec2(.32,-1.86),-b*walk*.35*smoothstep(.40,.25,position.y));rx(p,n,fr?vec2(1.95,.05):vec2(1.95,-1.72),(a-(fr?.10:.16)*b)*walk*aG.x);}
 p.y+=walk*(.018*sin(iB.y*25.13)-.02);rz(p,n,vec2(0.,1.2),walk*.018*sin(iB.y*6.283)*(1.-aG.x));
 p*=iA.w;rx(p,n,vec2(0.),-iB.w);ry(p,n,vec2(0.),iB.x);vP=p+iA.xyz;vN=n;vUv=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const ELE_FS=COMMON+`uniform sampler2D tEc,tEn;in vec3 vP;in vec3 vN;in vec2 vUv;in vec3 vM;flat in vec4 vI;in vec2 vK;layout(location=0) out vec4 o;void main(){vec4 t=texture(tEc,vUv,-.4);if(t.a<.45)discard;
#ifdef SHADOW
 o=vec4(1.);
#else
 vec2 px=gl_FragCoord.xy;vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<-.05)N=-N;vec3 G=N,dx=dFdx(vP),dy=dFdy(vP);vec2 ux=dFdx(vUv),uy=dFdy(vUv);float sg=ux.x*uy.y-ux.y*uy.x<0.?-1.:1.;vec3 T=normalize((dx*uy.y-dy*ux.y)*sg+vec3(1e-9,0.,0.)),B=normalize((dy*ux.x-dx*uy.x)*sg+vec3(0.,1e-9,0.)),nm=texture(tEn,vUv,-.3).rgb*2.-1.;float di=distance(vP,uCam);N=normalize(N*max(nm.z,.3)+(T*nm.x-B*nm.y)*mix(.85,1.15,smoothstep(2.,9.,di)));
 vec3 q=vM+vI.z;float a=n3(q*.31).g*.55+n3(q*1.3).r*.3+n3(q*4.7).g*.15;float l=dot(t.rgb,vec3(.33));vec3 al=mix(vec3(l),t.rgb,.55)*mix(vec3(3.0,2.75,2.5),vec3(3.7,3.2,2.75),vI.y);al*=mix(.72,1.2,a);
 // red dust thrown over the back, dried mud on the legs
 float du=smoothstep(.22,.80,a*.6+n3(q*.12+.4).g*.4)*(smoothstep(-.1,.75,G.y)*.75+smoothstep(.9,.2,vM.y)*.55)*(1.-uWet*.7);al=mix(al,vec3(.27,.172,.108)*(.7+.6*a),du*.60);
 // skin that has lost its colour, on ears, trunk and brow
 float pk=smoothstep(.40,.80,n3(q*3.7).g*.45+n3(q*11.3).r*.30+n3(q*27.).g*.25)*sat(vK.x*1.6+vK.y*.9+smoothstep(.9,1.2,vM.z)*.5)*(1.-vI.w*.8);al=mix(al,al*vec3(2.0,1.45,1.22)+vec3(.035,.012,.006),pk*.75);
 if(vM.y>2.6&&t.a<.98)al=vec3(.035,.022,.016);
 float wl=smoothstep(1.35,.95,vP.y)*step(vP.z,420.)*step(355.,vP.z),wt=max(uWet,wl);al*=mix(1.,.42,wt);
 float cr=mix(1.,.55+.45*nm.z*nm.z,.9),ao=mix(.30,1.,smoothstep(-1.,.35,G.y+vM.y*.32-.35))*cr;ao*=mix(1.,.55,smoothstep(1.55,1.1,vM.y)*(1.-smoothstep(.10,.34,abs(vM.x))));
 float vis=shadowTrees(vP+G*.05+uSunDir*.06,px);if(vis>0.)vis*=shadowRock(vP,uSunDir,1.,12);vis*=cloudShade(vP);vec3 E=irr(N)*.55+irr(G)*.45;E=mix(E,vec3(dot(E,vec3(.33)))*vec3(1.05,1.,.86),.4);E+=vec3(.13,.12,.05)*uSunCol*sat(uSunDir.y)*.25*sat(.4-G.y)*cloudShade(vP);
 vec3 c=lit(vP,N,V,al,mix(.74,.30,wt),.04,vis*mix(1.,cr,.6),E*ao*uAmb);c+=al*uSunCol*vis*.10*pow(1.-sat(dot(G,V)),3.);o=vec4(c,.5);
#endif
}`;
// fireflies over the grass on dry nights
export const FLY_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;uniform float uGR,uFly;in vec3 position;in vec4 iG;out vec2 vQ;flat out float vI;
void main(){float t=uTime*.21;vec2 b=(floor(uCam.xz/uGR+.5-iG.xy)+iG.xy)*uGR;vec2 gu=(b-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});float fo=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))?textureLod(tGround,gu,2.).b:0.;
 vec3 w=vec3(b.x,hfAt(b)+.35+2.4*iG.z*iG.z,b.y)+vec3(sin(t*2.1+iG.w*40.)+.4*sin(t*5.3+iG.z*30.),.35*sin(t*3.7+iG.x*50.),cos(t*1.7+iG.y*40.)+.4*cos(t*4.9+iG.w*60.))*vec3(.8,1.,.8);float d=distance(w,uCam);
 vI=uFly*pow(sat(sin(uTime*(.9+1.1*iG.w)+iG.z*63.)),5.)*step(iG.w,.30+.70*fo)*(1.-smoothstep(uGR*.36,uGR*.5,d))*smoothstep(.6,1.6,d);float s=max(.034,d*.0052);vQ=position.xy;vec4 v=viewMatrix*vec4(w,1.);v.xy+=position.xy*s;gl_Position=vI<.01?vec4(0.,0.,2.,1.):projectionMatrix*v;vI*=mix(1.,.45,smoothstep(4.,18.,d));}`;
export const FLY_FS=COMMON+`in vec2 vQ;flat in float vI;layout(location=0) out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;o=vec4(vec3(.62,1.,.16)*vI*(exp(-r*9.)*1.1+.10*(1.-r)),0.);}`;
// butterflies over the grass by day
export const BUT_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;uniform float uGR,uFly;in vec3 position;in vec4 iG;out vec3 vP;out vec3 vN;out vec2 vQ;flat out vec2 vI;
vec3 way(float t){return vec3(sin(t*.37+iG.w*40.)*2.1+sin(t*1.13+iG.z*30.)*.7,.32*sin(t*1.9+iG.x*50.)+.14*sin(t*4.3+iG.y*20.),cos(t*.31+iG.y*40.)*2.1+cos(t*1.27+iG.w*60.)*.7);}
void main(){vec2 b=(floor(uCam.xz/uGR+.5-iG.xy)+iG.xy)*uGR;vec2 gu=(b-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});vec4 G=all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))?textureLod(tGround,gu,2.):vec4(0.);
 float t=uTime*(.8+.5*iG.w)+iG.z*90.;vec3 a=way(t),d3=way(t+.06)-a;vec3 c=vec3(b.x,0.,b.y)+a;c.y=hfAt(c.xz)+.75+.75*iG.w+a.y;float d=distance(c,uCam);float k=uFly*step(iG.w,.25+.75*max(G.g,G.b*.6))*step(d,uGR*.5)*step(.5,d);
 vec2 h=normalize(d3.xz+1e-5);vec3 F=vec3(h.x,0.,h.y),S=vec3(-h.y,0.,h.x);float gl=smoothstep(.2,.7,sin(t*.9)),th=mix(sin(uTime*(15.+7.*iG.w)+iG.x*60.)*1.15+.3,.35+.1*sin(t*3.),gl*.6),s=(.030+.016*iG.w)*(1.+d*.022);float x=position.x;
 vec3 w=c+s*(S*x*cos(th)+vec3(0.,1.,0.)*abs(x)*sin(th)+F*position.z*.9);vN=normalize(vec3(0.,1.,0.)*cos(th)-S*sign(x)*sin(th));vP=w;vQ=vec2(abs(x),position.z);vI=vec2(iG.w,iG.z);gl_Position=k<.5?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`;
export const BUT_FS=COMMON+`in vec3 vP;in vec3 vN;in vec2 vQ;flat in vec2 vI;layout(location=0) out vec4 o;void main(){vec2 q=vQ;vec2 a=q-vec2(.50,.36);a=mat2(.86,-.5,.5,.86)*a;float f=length(a/vec2(.52,.34)),g=length((q-vec2(.40,-.36))/vec2(.38,.40)),e=min(f,g),bd=q.x-.055*sqrt(max(0.,1.-q.y*q.y));if(e>1.&&bd>0.)discard;
 vec3 c=vI.y<.42?vec3(.40,.35,.10):vI.y<.78?vec3(.42,.41,.35):vI.y<.94?vec3(.30,.125,.035):vec3(.05,.085,.17);vec3 al=mix(c,vec3(.015,.012,.012),max(smoothstep(.62,1.02,e)*.9,smoothstep(.16,.10,length(q-vec2(.62,.42)))*.8));if(bd<0.)al=vec3(.03,.024,.02);vec3 N=normalize(vN);float vis=shadowTrees(vP,gl_FragCoord.xy)*cloudShade(vP),nl=abs(dot(N,uSunDir));o=vec4(al/PI*(uSunCol*vis*(.25+.75*nl)+irr(vec3(0.,1.,0.))*uAmb),.15);}`;
// birds: swifts round the cliff, egrets over the lake, a pair of kites
export const BIRD_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec4 iA;in vec4 iB;out vec3 vN;out vec3 vP;flat out float vT;out float vX;
vec3 way(float t){float a=t*iB.x+iB.y*6.283;vec2 e=vec2(cos(a),sin(a));float r=iA.w*(1.+.13*sin(a*3.+iB.y*20.)+.06*sin(a*7.));return iA.xyz+vec3(e.x*r,sin(a*2.+iB.y*30.)*iA.w*.05+sin(t*.7+iB.y*50.)*.8,e.y*r);}
void main(){float t=uTime;vec3 c=way(t),n=way(t+.2),n2=way(t+.4);vec3 F=normalize(n-c),F2=normalize(n2-n);vec3 S0=normalize(cross(F,vec3(0.,1.,0.)));float bank=clamp(dot(F2-F,S0)*-9.,-.8,.8);vec3 U0=cross(S0,F),S=S0*cos(bank)+U0*sin(bank),U=cross(S,F);float d=distance(c,uCam),s=max(iB.z,min(d*.0036,iB.z*4.)),ch=1.+1.3*smoothstep(60.,260.,d);
 float w=iB.w>1.5?2.2:iB.w>.5?5.5:17.,gl=iB.w>1.5?.08:iB.w>.5?.9:smoothstep(-.1,.5,sin(t*1.3+iB.y*40.)),fl=sin(t*w+iB.y*60.-abs(position.x)*.9)*gl;float x=position.x,ax=abs(x);vec3 p=c+s*(S*x*(1.-.22*abs(fl)*ax)+U*(pow(ax,1.3)*(fl*.55+.10)+position.y)+F*position.z*ch);
 vN=normalize(U-S*sign(x)*fl*.7);vP=p;vT=iB.w;vX=ax;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const BIRD_FS=COMMON+`in vec3 vN;in vec3 vP;flat in float vT;in float vX;layout(location=0) out vec4 o;void main(){vec3 al=vT>1.5?mix(vec3(.11,.06,.03),vec3(.05,.035,.025),smoothstep(.6,.9,vX)):vT>.5?vec3(.62,.62,.58):vec3(.03,.028,.028);vec3 N=normalize(vN);if(dot(N,uCam-vP)<0.)N=-N;float nl=dot(N,uSunDir);vec3 c=al/PI*(uSunCol*cloudShade(vP)*(max(nl,0.)+.25*max(-nl,0.))+irr(N)*uAmb);o=vec4(c,.15);}`;
export const LOT_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec3 normal;in vec4 aC;in vec4 iA;in vec4 iB;out vec3 vP;out vec3 vN;out vec4 vC;out vec2 vR;flat out vec2 vI;
void main(){float d=distance(iA.xyz,uCam),k=1.-smoothstep(uGR2*.7,uGR2,d);if(k<=iB.w*.98){gl_Position=vec4(0.,0.,2.,1.);vP=vec3(0.);vN=vec3(0.,1.,0.);vC=vec4(0.);vR=vec2(0.);vI=vec2(0.);return;}
 float c=cos(iB.x),s=sin(iB.x);vec3 p=position*iA.w;p.xz=mat2(c,-s,s,c)*p.xz;vec3 n=normal;n.xz=mat2(c,-s,s,c)*n.xz;float g=gustAt(iA.xz),w=uWind.z*(.3+g);float hi=max(position.y,0.)*iB.y;p.y+=iB.y*(position.y>-.5?1.:0.);
 float b=iB.y+position.y*.3;p.xz+=uWind.xy*w*b*b*.35*(1.+.5*sin(uTime*1.9+iB.z*30.));p.y+=(1.-step(.05,iB.y))*(.004+.006*iB.w+.006*w*sin(uTime*1.6+iA.x*1.3+iA.z*1.7+position.x*1.2));vP=iA.xyz+p;vN=n;vC=aC;vR=position.xz;vI=iB.zw;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`.replaceAll('uGR2','190.');
export const LOT_FS=COMMON+LEAFC+`in vec3 vP;in vec3 vN;in vec4 vC;in vec2 vR;flat in vec2 vI;layout(location=0) out vec4 o;
void main(){vec3 V=normalize(uCam-vP),N=normalize(vN),al;float leaf=1.,r=length(vR),an=atan(vR.y,vR.x);if(dot(N,V)<0.)N=-N;
 if(vC.a<.5){float ve=pow(abs(sin(an*9.+sin(r*7.)*.12)),22.)*smoothstep(1.,.2,r);al=mix(vec3(.050,.100,.024),vec3(.115,.175,.040),vI.x);al=mix(al,vec3(.20,.165,.035),smoothstep(.86,.97,vI.y));al=mix(al,vec3(.13,.065,.03),smoothstep(.70,1.,r+(n3(vP*2.1).g-.5)*.4)*(.25+.55*vI.y));al*=.82+.4*n3(vP*3.3).g;al=mix(al,al*1.5+.01,ve*.45);float hole=n3(vP*4.1+vI.x).r;if(vI.y>.6&&hole>.76)al=vec3(.10,.065,.035);N=normalize(N+(vec3(n3(vP*2.7).g,.5,n3(vP*2.7+.3).r)-.5)*.35);}
 else{al=vC.rgb*(.9+.2*n3(vP*9.).g);leaf=.9;}
 float vis=shadowTrees(vP+vec3(0.,.04,0.),gl_FragCoord.xy);if(vis>0.)vis*=shadowRock(vP,uSunDir,1.,14);vis*=cloudShade(vP);vec3 c=leafLit(vP,N,V,al,vis,1.,leaf);if(vC.a<.5){vec3 H=normalize(V+uSunDir);c+=uSunCol*vis*min(ggx(sat(dot(N,H)),.32),4.)*.02+neu(sky(reflect(-V,vec3(0.,1.,0.))))*(.012+.10*pow(1.-sat(dot(N,V)),4.));}o=vec4(c,1.);}`;

// ---------- water ----------
export const WAT_VS=COMMON+`uniform mat4 viewMatrix,projectionMatrix;in vec3 position;in vec2 aK;out vec3 vP;out vec2 vK;void main(){vP=position;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const WAT_FS=COMMON+`in vec3 vP;in vec2 vK;layout(location=0) out vec4 o;
vec2 rip(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 u=p*(k==0?1.7:2.9)+float(k)*7.3;vec2 i=floor(u);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(x,y);float ti=t*1.3+h21(g)*9.;vec2 c=g+h22(g+floor(ti)*3.1);float a=fract(ti);vec2 d=u-c;float l=length(d);float w=sin((l-a*1.1)*24.)*smoothstep(.16,0.,abs(l-a*1.1))*(1.-a);s+=d/max(l,.01)*w;}}return s;}
// tree line seen in reflections that leave the screen: a canopy height field over the forest mask
vec4 canopy(vec3 P,vec3 R){float t=3.;for(int i=0;i<30;i++){vec3 p=P+R*t;vec2 u=(p.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});float f=all(greaterThan(u,vec2(.001)))&&all(lessThan(u,vec2(.999)))?textureLod(tGround,u,0.).b:0.;if(f>.25){float n=n3(vec3(p.xz*.045,.3)).r,H=(8.5+7.*n)*f,h=(p.y-hfAt(p.xz))/H;if(h<1.){float v=n3(vec3(p.xz*.11,p.y*.09)).g;vec3 al=mix(vec3(.03,.055,.014),vec3(.075,.115,.028),v)*mix(.12,1.,smoothstep(.12,.6,h));float vis=shadowRock(p+vec3(0.,6.,0.),uSunDir,1.,10)*cloudShade(p);return vec4(al/PI*(uSunCol*vis*(.2+.6*sat(dot(-R,uSunDir)*-.5+.5))+irr(vec3(0,1,0))*.7),1.);}}t*=1.13;t+=.6;if(t>420.||p.y>60.)break;}return vec4(0.);}
void main(){vec3 P=vP,V=normalize(uCam-P);float di=distance(P,uCam);float g=gustAt(P.xz),wv=(.12+uWind.z*(.35+.9*g))*mix(.35,1.,vK.y);vec2 q=P.xz-uWind.xy*uTime*.6;
 vec2 s=(vec2(n3(vec3(q*.21,uTime*.05)).g,n3(vec3(q*.21+.37,uTime*.05)).g)-.5)*.10+(vec2(n3(vec3(q*.71,uTime*.11)).r,n3(vec3(q*.71+.61,uTime*.11)).r)-.5)*.12+(vec2(n3(vec3(q*2.3,uTime*.2)).g,n3(vec3(q*2.3+.23,uTime*.2)).g)-.5)*.08;s*=wv*(1./(1.+di*.004));if(uRain>.02&&di<70.)s+=rip(P.xz,uTime)*.16*uRain*(1.-smoothstep(35.,70.,di));
 vec3 N=normalize(vec3(s.x,1.,s.y));vec3 R=reflect(-V,N);R.y=max(R.y,.004);float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);
 vec3 rc=sky(R);float hitA=0.;
 // ray traced reflection: the scene first on screen, then the height field and the rock
 {vec4 h=ssr(P,vec3(0.,1.,0.),R,.3+.5*ign(gl_FragCoord.xy),34,1.17);rc=h.rgb;hitA=h.a;}
 if(hitA<.99){vec3 alt=sky(R);float h=traceAll(P+vec3(0.,.3,0.),R,.6,500.,48);if(h>0.){vec3 q2=P+R*h;bool rk=gHit>.5;vec3 al=rk?vec3(.17,.12,.08):vec3(.035,.065,.018);vec3 n2=rk?normalize(vec3(q2.x-RC.x,0.,q2.z-RC.y)):vec3(0.,1.,0.);float vis=shadowRock(q2+n2*2.,uSunDir,1.,12);alt=al/PI*(uSunCol*vis*sat(dot(n2,uSunDir)*.85+.08)*cloudShade(q2)+irr(vec3(0,1,0))*.6);}vec4 cn=canopy(P,R);if(cn.a>.5)alt=cn.rgb;rc=mix(alt,rc,hitA);}
 float green=vK.x;vec3 body=mix(vec3(.016,.026,.022),vec3(.05,.068,.014),green);float alg=smoothstep(.52,.66,n3(vec3(P.xz*.05,.7)).r*.6+n3(vec3(P.xz*.4,.2)).g*.4)*green;
 float vis=shadowTrees(P+vec3(0,.05,0),gl_FragCoord.xy);if(vis>0.)vis*=traceAll(P+vec3(0.,.1,0.),uSunDir,.2,160.,24)>0.?0.:shadowRock(P,uSunDir,150.,18);vis*=cloudShade(P);vec3 E=uSunCol*vis*sat(uSunDir.y)+irr(vec3(0,1,0));vec3 c=body*E/PI*2.2;c=mix(c,vec3(.075,.12,.022)*E/PI,alg*.8);F*=1.-alg*.85;
 c=mix(c,rc,F);vec3 H=normalize(V+uSunDir);c+=uSunCol*vis*min(ggx(max(dot(N,H),0.),.045+.05*wv),220.)*F*.25*(1.-alg);o=vec4(c,1.);}`;

// ---------- volumetrics, composite, post ----------
export const VOL_FS=COMMON+`in vec2 vUv;out vec4 o;uniform sampler2D tD;uniform float uNightK;
float cloudD(vec3 p,bool hi){float h=(p.y-uCB)/(uCT-uCB);if(h<0.||h>1.)return 0.;float c=cloudCov(p.xz);c=smoothstep(.16,1.,c)*(.30+.70*c);if(c<.01)return 0.;vec3 q=p;q.xz-=uWind.xy*uCloudT;float g=smoothstep(0.,.09,h)*(1.-smoothstep(.16+.42*c,.42+.58*c,h));q+=(n30(q*7.3e-4+.21).rgb-.5)*vec3(240.,120.,240.);float b=n30(q*vec3(1.9e-4,2.6e-4,1.9e-4)).r*.46+n30(q*4.9e-4).b*.38+n30(q*1.25e-3).b*.16;b=sat((b-.5)*1.9+.56);float t=1.-c*.93;float d=(b*g-t)/max(1.-t,.42);if(hi&&d>0.){float e=(1.-n30(q*3.1e-3+vec3(0.,uTime*.002,0.)).b)*.58+(1.-n30(q*8.3e-3).a)*.42;d=(d-e*.44*(1.-.40*c))/(1.-e*.44);}d=sat(d*1.5);return d*d*(2.2-1.2*d);}
float hg(float m,float g){return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
void main(){ivec2 ip=ivec2(vUv*uRes);float dz=texelFetch(tD,ip,0).r;vec4 w=uInvVP*vec4(vUv*2.-1.,dz*2.-1.,1.);w.xyz/=w.w;vec3 V=w.xyz-uCam;float T=length(V);vec3 d=V/T;bool sk=dz>=1.;if(sk)T=1e6;vec2 px=gl_FragCoord.xy;float j=ign(px*1.0);vec3 L=uSunDir;float mu=dot(d,L);vec3 S=vec3(0.);float Tr=1.;
 // low mist and shafts of light
 {float tm=min(T,mix(1500.,4200.,uMist));const int N=30;float t0=0.,tn=min(tm,78.);vec3 amb=irr(vec3(0,1,0))/(4.*PI)*1.6;float ph=mix(hg(mu,.72),hg(mu,.1),.45);for(int i=0;i<N;i++){float t1=i<18?tn*pow((float(i)+1.)/18.,1.55):tn+(tm-tn)*pow((float(i)-17.)/12.,2.2);if(t1<=t0+1e-3)break;float ds=t1-t0,t=t0+ds*j;t0=t1;vec3 p=uCam+d*t;float gy=p.y;float n=1.;float de=.42e-4*(uHaze*.6+uRain*7.)*exp(-max(gy,0.)/160.);if(uMist>.01){vec3 q=p;q.xz-=uWind.xy*uGust*.45;n=n30(q*vec3(.0021,.005,.0021)).r*.6+n30(q*vec3(.0075,.012,.0075)).b*.4;float lay=exp(-max(gy-14.,0.)/mix(12.,34.,uMist))+.07*exp(-max(gy-20.,0.)/150.);de+=uMist*.0062*lay*smoothstep(.4,.78,n);}
   if(t<170.&&uCam.y<120.){vec2 gu=(p.xz-vec2(${f(HF.x0)},${f(HF.z0)}))/vec2(${f(HF.W)},${f(HF.H)});if(all(greaterThan(gu,vec2(0.)))&&all(lessThan(gu,vec2(1.)))){float fo=textureLod(tGround,gu,2.).b,h=p.y-textureLod(tHF,gu,0.).r;float sm=n30(p*vec3(.02,.04,.02)-vec3(uTime*.004,0.,0.)).r*.65+n30(p*vec3(.075,.13,.075)-vec3(uTime*.011,uTime*.003,0.)).g*.35,low=smoothstep(.42,.04,L.y)*(1.-uRain);de+=fo*smoothstep(17.,5.,h)*smoothstep(170.,90.,t)*(.0022+.0042*smoothstep(.95,.15,L.y)+.0022*uWet)*(.35+1.3*sm)+low*exp(-max(h,0.)/5.5)*(.0010+.0034*smoothstep(.40,.72,sm))*(1.-fo*.6);}}
   if(de>1e-6){float vis=shadowRock(p,L,2.,8);if(t<700.)vis*=shadowTrees(p,px);vis*=cloudShade(p);vec3 s=(uSunCol*vis*ph*(t<170.?1.5:1.)+amb*(t<170.?mix(.10,.30,sat(uMist*1.5+uRain))*vec3(1.04,1.02,.88):vec3(1.)))*de;float st=exp(-de*ds);S+=Tr*s*(1.-st)/de;Tr*=st;}}}
 if(sk&&d.y>.004){float a=(uCB-uCam.y)/d.y,b=(uCT-uCam.y)/d.y;if(a<52000.){int N=uQual>1.5?56:32;float len=min(b-a,7000.);float ds=len/float(N),t=a+ds*j;float od=0.;vec3 C=vec3(0.);float tc=1.;float zero=0.;vec3 au=irr(vec3(0,1,0))/PI,ad=irr(vec3(0,-1,0))/PI;float dn=mix(.016,.022,uRain);float wd=0.;
   float fl=0.;if(uFlash>.01){float q=atan(d.x,-d.z)-uBolt.x;q=mod(q+PI,2.*PI)-PI;fl=.16+4.6*exp(-q*q*16.-d.y*3.);}
   for(int i=0;i<N;i++){vec3 p=uCam+d*t;float c=cloudD(p,true);if(c>.001){if(wd==0.)wd=t;float e=c*dn;float ol=0.,st=55.;vec3 q=p;for(int k=0;k<5;k++){q+=L*st;ol+=cloudD(q,k<2)*st;st*=1.75;}ol*=dn;float h=(p.y-uCB)/(uCT-uCB);float be=max(exp(-ol),.32*exp(-ol*.22));be*=1.-.55*exp(-c*14.);float phs=mix(hg(mu,.72),hg(mu,-.15),.42)+.03;vec3 s=uSunCol*be*phs*(uSunCol.b>uSunCol.r*1.2?.9:3.1)+mix(ad*.6+au*.28,au*.95,h)*.8+uFlash*vec3(.8,.85,1.)*c*fl;float tr=exp(-e*ds);C+=tc*s*(1.-tr);tc*=tr;if(tc<.02)break;}t+=ds;}
   float f=exp(-a*mix(3.2e-5,6e-5,uRain));vec3 hz=sky(normalize(vec3(d.x,max(d.y,.015),d.z)));C=mix(hz*(1.-tc),C,f);S+=Tr*C;Tr*=tc;}}
 o=vec4(S,Tr);}`;
export const COMP_FS=COMMON+`in vec2 vUv;out vec4 o;uniform sampler2D tC,tD,tV;uniform vec2 uVRes;uniform vec4 uMoon;uniform float uNightK;
vec3 wpos(ivec2 q){float z=texelFetch(tD,q,0).r;vec4 w=uInvVP*vec4((vec2(q)+.5)/uRes*2.-1.,z*2.-1.,1.);return w.xyz/w.w;}
vec3 gN=vec3(0.,1.,0.);float ssao(ivec2 ip,vec3 P,float T){vec3 a=wpos(ip+ivec2(1,0))-P,b=P-wpos(ip-ivec2(1,0)),c=wpos(ip+ivec2(0,1))-P,d=P-wpos(ip-ivec2(0,1));vec3 dx=dot(a,a)<dot(b,b)?a:b,dy=dot(c,c)<dot(d,d)?c:d;vec3 N=normalize(cross(dx,dy));if(dot(N,uCam-P)<0.)N=-N;gN=N;float r=clamp(T*.03,.5,7.),px=min(r/T*uRes.y*1.1,110.);if(px<2.)return 1.;float s=0.,a0=ign(gl_FragCoord.xy)*6.283,j=ig2(gl_FragCoord.xy);for(int i=0;i<9;i++){float q=(float(i)+j)/9.,an=a0+float(i)*2.39996;ivec2 k=ip+ivec2(vec2(cos(an),sin(an))*(q*px+1.));if(any(lessThan(k,ivec2(0)))||any(greaterThanEqual(k,ivec2(uRes))))continue;vec3 v=wpos(k)-P;float l=length(v);s+=max(0.,dot(v,N)/max(l,1e-3)-.12)*sat(1.6-l/r*1.1);}return sat(1.-s/9.*2.1);}
float contact(ivec2 ip,vec3 P,float T){if(uSunCol.x+uSunCol.z<1e-3)return 0.;float L=min(.16+T*.034,2.2),j=ign(gl_FragCoord.xy+17.),h=0.;vec3 Q=P+(uCam-P)*.0015;for(int i=0;i<10;i++){float f=(float(i)+j)/10.;f*=f*.6+.4;vec4 q=uVP*vec4(Q+uSunDir*(L*f+.004*T),1.);if(q.w<=.05)break;vec2 k=q.xy/q.w*.5+.5;if(any(lessThan(k,vec2(0.)))||any(greaterThan(k,vec2(1.))))break;float z=texelFetch(tD,ivec2(k*uRes),0).r;if(z>=1.)continue;vec4 s=uInvVP*vec4(k*2.-1.,z*2.-1.,1.);float a=length(s.xyz/s.w-uCam),b=length(Q+uSunDir*(L*f+.004*T)-uCam);if(b>a+.0025*T&&b<a+L*.55+.05){h=max(h,1.-f*.75);}}return h;}
float lin(float z){vec4 w=uInvVP*vec4(0.,0.,z*2.-1.,1.);return z>=1.?1e6:length(w.xyz/w.w-uCam);}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float dz=texelFetch(tD,ip,0).r;vec4 w=uInvVP*vec4(vUv*2.-1.,dz*2.-1.,1.);w.xyz/=w.w;vec3 V=w.xyz-uCam;float T=length(V);vec3 d=V/T;bool sk=dz>=1.;vec3 c;
 // depth aware upsample
 vec2 vp=vUv*uVRes-.5;ivec2 v0=ivec2(floor(vp));vec2 vf=fract(vp);vec4 v=vec4(0.);float ws=0.;float me=sk?1e6:T;for(int y=0;y<2;y++)for(int x=0;x<2;x++){ivec2 q=clamp(v0+ivec2(x,y),ivec2(0),ivec2(uVRes)-1);vec2 uq=(vec2(q)+.5)/uVRes;float zq=lin(texelFetch(tD,ivec2(uq*uRes),0).r);float b=(x==0?1.-vf.x:vf.x)*(y==0?1.-vf.y:vf.y)+1e-3;float k=b/(1e-3+abs(zq-me)/me);v+=texelFetch(tV,q,0)*k;ws+=k;}v/=ws;
 if(sk){c=sky(d);float cu=1.;if(d.y>0.){vec2 q=d.xz/(d.y+.09);vec2 m=q*.9-uWind.xy*uCloudT*2e-5;float ci=n30(vec3(m*vec2(.55,.17),.13)).r*.6+n30(vec3(m*vec2(1.7,.5)+.3,.4)).g*.4;ci=smoothstep(.5,.92,ci+.08*n30(vec3(m*4.,.2)).b)*smoothstep(.02,.3,d.y)*.55*(1.-uCloud*.8);float mu=dot(d,uSunReal);c=mix(c,uSunCol*(.055+.12*pow(sat(mu),12.))+irr(vec3(0,1,0))/PI*.55,ci);cu=1.-ci*.6;}
  float mu=dot(d,uSunReal);float disc=smoothstep(.99998,.999993,mu);c+=uSunCol*disc*900.*cu*(1.-smoothstep(.75,.98,uCloud))*step(-.01,d.y)*step(-.02,uSunReal.y);
  if(uNightK>.01&&d.y>0.){vec3 q=d*210.;vec3 id=floor(q);float h=h21(id.xy+id.z*17.3);vec3 r=fract(q)-.5;if(h>.985)c+=uNightK*vec3(.8,.9,1.)*.05*smoothstep(.22,0.,length(r-(vec3(h21(id.yz),h21(id.zx),h21(id.xy))-.5)*.5))*(.4+2.*fract(h*977.))*(.75+.25*sin(uTime*3.+h*900.));float mm=dot(d,uMoon.xyz);float md=smoothstep(.99990,.99994,mm);vec3 mt=normalize(cross(uMoon.xyz,vec3(0,1,0)));float cr=n30(vec3(dot(d,mt)*60.,d.y*60.,.5)).r;c+=uMoon.w*vec3(1.,.96,.88)*(md*(.55+.6*cr)*1.6+.02*pow(sat(mm),900.));}
}
 else{c=texelFetch(tC,ip,0).rgb;float ve=step(texelFetch(tC,ip,0).a,.75);if(uQual>.5&&T<700.)c*=mix(vec3(1.),pow(vec3(ssao(ip,w.xyz,T)),vec3(1.12,1.06,1.)),mix(.95,.62,ve)*smoothstep(700.,350.,T));float sk_=smoothstep(1.2,4.,uSunCol.r)*mix(smoothstep(.02,.30,dot(gN,uSunDir)),1.,ve);if(uQual>1.5&&T<140.&&sk_>.01){c*=1.-contact(ip,w.xyz,T)*sk_*mix(.55,.24,ve)*smoothstep(140.,70.,T);}float H=mix(1100.,420.,sat(uRain+uMist*.5)),y0=max(uCam.y,0.),y1=max(w.y,0.),dy=y1-y0;float m=abs(dy)<1.?exp(-y0/H):(exp(-y0/H)-exp(-y1/H))*H/dy;vec3 be=vec3(.62,.9,1.45)*uHaze*3.6e-5+uRain*vec3(2.6e-4)+uMist*4e-5;vec3 Tr=exp(-be*m*T);vec3 hz=sky(normalize(vec3(d.x,max(d.y,.02)+.01,d.z)));c=c*Tr+hz*(1.-Tr);}
 c=c*v.a+v.rgb;
 // lightning hangs below the cloud base: a jagged main channel, one fork, a glow round it
 if(sk&&uFlash>.02){float az=atan(d.x,-d.z)-uBolt.x;az=mod(az+PI,2.*PI)-PI;float y=d.y,am=.085,fr=1.1,n=0.,n2=0.;for(int i=0;i<6;i++){n+=(n30(vec3(y*fr,uBolt.y+float(i)*.17,.5)).g-.5)*am;n2+=(n30(vec3(y*fr,uBolt.y+float(i)*.23,.9)).g-.5)*am;am*=.56;fr*=2.1;}
  float y0=.10+.05*uBolt.y,f=max(y0-y,0.),b=abs(az-n),b2=abs(az-n-(f*(uBolt.y>.5?.9:-.9)+(n2)*smoothstep(0.,.03,f)));float top=smoothstep(.23,.13,y);
  c+=uFlash*vec3(.72,.80,1.)*((.00009/(b*b+.0000011)*.030+.0030/(b+.02))*top+.00003/(b2*b2+.0000008)*.022*step(y,y0)*smoothstep(.0,.03,y+.02));}
 if(sk){float gl=pow(sat(dot(d,uSunReal)),700.)*.6+pow(sat(dot(d,uSunReal)),60.)*.035;c+=uSunCol*gl*v.a*(1.-uCloud*.8)*step(-.02,uSunReal.y);}
 o=vec4(min(max(c,0.),vec3(900.)),sk?1.:texelFetch(tC,ip,0).a);}`;
// temporal upscaling: the scene is drawn with fewer pixels, each frame a little shifted, and the frames are laid together at full size
export const TAA_FS=COMMON+`in vec2 vUv;out vec4 o;uniform sampler2D tC,tD,tH;uniform float uBlend,uAcc,uStill;uniform vec2 uJit;
vec3 Y(vec3 c){c=c/(1.+max(c.r,max(c.g,c.b)));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 iY(vec3 y){vec3 c=vec3(y.x+y.y-y.z,y.x+y.z,y.x-y.y-y.z);c=max(c,0.);return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
vec3 cr(sampler2D t,vec2 u){vec2 p=u*uORes,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(c-1.)/uORes,t3=(c+2.)/uORes,t12=(c+w2/w12)/uORes;vec4 r=vec4(textureLod(t,vec2(t12.x,t0.y),0.).rgb,1.)*w12.x*w0.y+vec4(textureLod(t,vec2(t0.x,t12.y),0.).rgb,1.)*w0.x*w12.y+vec4(textureLod(t,t12,0.).rgb,1.)*w12.x*w12.y+vec4(textureLod(t,vec2(t3.x,t12.y),0.).rgb,1.)*w3.x*w12.y+vec4(textureLod(t,vec2(t12.x,t3.y),0.).rgb,1.)*w12.x*w3.y;return max(r.rgb/r.a,0.);}
float dist(vec2 c,float z){vec4 w=uInvVP*vec4(c*2.-1.,z*2.-1.,1.);return z>=1.?6e4:min(distance(w.xyz/w.w,uCam),6e4);}
void main(){if(uAcc>.5){ivec2 p=ivec2(gl_FragCoord.xy);vec3 c=texelFetch(tC,p,0).rgb,h=texelFetch(tH,p,0).rgb;o=vec4(mix(h,min(c,vec3(60.)),uBlend),dist(vUv,texelFetch(tD,p,0).r));return;}
 // where this output pixel falls between the pixels that were drawn
 vec2 cu=vUv-uJit,s=cu*uRes;ivec2 p=ivec2(floor(s)),mx=ivec2(uRes)-1;p=clamp(p,ivec2(0),mx);vec2 d0=(vec2(p)+.5)-s;float sc=uORes.x/uRes.x;
 vec4 c4=texelFetch(tC,p,0);float veg=step(c4.a,.75),de=dist(cu,texelFetch(tD,p,0).r);
 vec3 m1=vec3(0.),m2=vec3(0.),cs=vec3(0.);float zm=1.,ws=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),mx);vec3 k=Y(texelFetch(tC,q,0).rgb);m1+=k;m2+=k*k;vec2 e=d0+vec2(x,y);float w=exp(-2.3*dot(e,e));cs+=k*w;ws+=w;zm=min(zm,texelFetch(tD,q,0).r);}
 m1/=9.;cs/=ws;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));float cf=mix(1.,exp(-1.15*dot(d0,d0)*sc*sc),.92);
 vec4 w=uInvVP*vec4(cu*2.-1.,zm*2.-1.,1.);w.xyz/=w.w;if(zm>=1.)w.xyz=uCam+normalize(w.xyz-uCam)*6e4;vec4 q=uPrevVP*vec4(w.xyz,1.);vec2 u=q.xy/q.w*.5+.5;if(q.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))||uBlend>=1.){o=vec4(iY(cs),de);return;}
 float mv=length((u-vUv)*uORes);if(mv<.02)u=vUv;vec3 h=Y(cr(tH,u));
 bool gr=c4.a>.58&&c4.a<.7;float gk=mix(1.25,2.2,uStill);if(gr)gk=mix(1.,1.35,smoothstep(5.,20.,de));vec3 lo=min(m1-sd*gk,cs),hi=max(m1+sd*gk,cs);vec3 cl=clamp(h,lo,hi);
 // how much of this frame goes in: more for pixels that were really drawn here, more for things that move by themselves
 float k=mix(uBlend,.15,sat(mv*.02))*mix(cf,1.,.12),k2=veg*mix(.1,.3,sat(uWind.z*1.2))*mix(1.3,1.,smoothstep(5.,22.,de));if(gr)k2=max(k2,mix(.34,.10,smoothstep(5.,20.,de)));k=max(k*1.25,k2*mix(cf,1.,.30));
 if(c4.a<.3)k=.85;else if(c4.a>.75&&uBlend>.03){float hd=textureLod(tH,u,0.).a,ex=distance(w.xyz,uPrevCam);if(hd<ex*.86)k=max(k,.55);}o=vec4(iY(mix(cl,cs,sat(k))),de);}`;
export const DOWN_FS=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tC;uniform vec2 uPx;uniform float uFirst;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=min(textureLod(tC,vUv+vec2(x,y)*uPx,0.).rgb,vec3(400.));float k=(x==0?2.:1.)*(y==0?2.:1.);if(uFirst>.5)k/=1.+dot(c,vec3(.3))*.35;s+=c*k;w+=k;}o=vec4(s/w,1.);}`;
export const UP_FS=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tC,tB;uniform vec2 uPx;uniform float uK;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=textureLod(tC,vUv+vec2(x,y)*uPx,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.);o=vec4(textureLod(tB,vUv,0.).rgb+s/16.*uK,1.);}`;
export const EXP_FS=`precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D tC,tP,tH;uniform float uSnap,uFoc;void main(){float s=0.,w=0.,m=0.,fo=0.,fw=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){float z=textureLod(tH,vec2(.5+float(x)*.022,.47+float(y)*.034),0.).a,k=(3.2-length(vec2(x,y)))/(1.+z*.004);fo+=log(clamp(z,.5,4e3))*k;fw+=k;}fo=uFoc>0.?log(uFoc):fo/fw;for(int y=0;y<12;y++)for(int x=0;x<16;x++){vec2 u=(vec2(x,y)+.5)/vec2(16.,12.);vec3 c=textureLod(tC,u,0.).rgb;float k=(1.-.55*length(u-.5))*(y<6?1.25:.60);float l=dot(c,vec3(.2126,.7152,.0722));s+=log(max(l,1e-5))*k;m+=min(l,3.)*k;w+=k;}float L=exp(s/w);L*=pow(clamp(m/w/L,1.,4.),.30);float key=.325*pow(clamp(L/1.1,.0004,1.),.155);float e=key/L;e=clamp(e,.03,26.);float p=texelFetch(tP,ivec2(0),0).r;float pf=texelFetch(tP,ivec2(0),0).g;o=vec4(uSnap>.5||!(p>0.)?e:exp(mix(log(p),log(e),.045)),uSnap>.5||!(pf>0.)?exp(fo):exp(mix(log(pf),fo,.075)),0.,1.);}`;
// lens: circle of confusion in half-size pixels, gathered along a spiral
const COC=`uniform float uDof;float coc(float d,float f){return clamp(uDof*uRes.y/2160.*(1./f-1./max(d,.35)),-9.,9.);}`;
export const DOF_FS=COMMON+COC+`in vec2 vUv;out vec4 o;uniform sampler2D tC,tE;void main(){float f=texelFetch(tE,ivec2(0),0).g;vec4 c=textureLod(tC,vUv,0.);float cc=coc(c.a,f);vec2 px=2./uRes;float mx=abs(cc);for(int i=0;i<8;i++){float a=float(i)*.7854+.3;mx=max(mx,abs(coc(textureLod(tC,vUv+vec2(cos(a),sin(a))*px*((i&1)==0?8.:4.),0.).a,f)));}if(mx<.45){o=vec4(c.rgb,0.);return;}
 vec3 s=min(c.rgb,vec3(60.));float n=1.,nb=0.,R=.7,a=ign(gl_FragCoord.xy)*6.283;for(int i=0;i<64;i++){if(R>9.)break;vec4 q=textureLod(tC,vUv+vec2(cos(a),sin(a))*px*R,0.);float k=coc(q.a,f),z=abs(k);if(q.a>c.a)z=min(z,abs(cc)*2.);float m=smoothstep(R-.6,R+.6,z);s+=mix(s/n,min(q.rgb,vec3(60.)),m);n+=1.;if(q.a<c.a&&k<-.5)nb+=m;R+=.72/R;a+=2.39996;}o=vec4(s/n,max(smoothstep(.35,1.15,abs(cc)),sat(nb/n*2.4)));}`;
// shutter: blur along the way each point moved since the last frame, then the lens blur on top
export const CINE_FS=COMMON+`in vec2 vUv;out vec4 o;uniform sampler2D tC,tF;uniform float uShut;void main(){vec4 h=texelFetch(tC,ivec2(gl_FragCoord.xy),0);vec4 w=uInvVP*vec4(vUv*2.-1.,.5,1.);vec3 P=uCam+normalize(w.xyz/w.w-uCam)*h.a;vec4 q=uPrevVP*vec4(P,1.);vec2 v=q.w>0.?(vUv-(q.xy/q.w*.5+.5))*uShut:vec2(0.);float l=length(v*vec2(1.,uRes.y/uRes.x));v*=min(1.,.020/max(l,1e-6));vec3 c=h.rgb;float lp=length(v*uRes);if(lp>1.2){float n=1.,j=ign(gl_FragCoord.xy)-.5;for(int i=0;i<10;i++){float t=(float(i)+.5+j)/10.-.5;vec4 s=textureLod(tC,vUv+v*t,0.);float k=s.a>h.a*.8?1.:.35;c+=s.rgb*k;n+=k;}c/=n;}
 vec4 b=textureLod(tF,vUv,0.);o=vec4(mix(c,b.rgb,b.a),1.);}`;
export const FINAL_FS=COMMON+`in vec2 vUv;out vec4 o;uniform sampler2D tC,tB,tE,tD,tG;uniform float uFilm;uniform vec2 uOut;uniform float uAspect,uTan,uEV;uniform vec3 uWB;uniform mat4 uCamW;
vec3 agx(vec3 c){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);const mat3 M=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),I=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);c=A*(M*c);c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x=c,x2=x*x,x4=x2*x2;c=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(1.5));l=pow(l,1.5);c=l+(c-l)*1.2;c=B*c;c=pow(max(c,0.),vec3(2.2));return clamp(I*c,0.,1.);}
float streaks(vec3 d,float T){float s=0.;float az=atan(d.x,-d.z);float tl=dot(d.xz,uWind.xy)*uWind.z*.55;float cw=(d.x*uWind.y-d.z*uWind.x);float sl=cw*uWind.z*.38;float el=d.y/max(length(d.xz),.08);for(int i=0;i<5;i++){float R=2.6*pow(1.8,float(i));if(R>T)break;float n=floor(230.*pow(1.4,float(i)));float y=el*R+(uTime+float(i)*3.7)*(8.5+float(i)*.4);float x=(az+el*sl)/6.28318*n;float c=floor(x);float r=h21(vec2(c,float(i)*7.+3.));float yy=y/(3.4)+r*17.;float cy=floor(yy);float k=h21(vec2(c*1.7+cy*3.1,float(i)));float fx=abs(fract(x)-.5-(k-.5)*.6),fy=fract(yy);if(k<uRain*.85)s+=smoothstep(.055,.0,fx)*smoothstep(0.,.05,fy)*smoothstep(.13+.07*uWind.z,.04,fy)*(.34-.03*float(i));}return s;}
vec3 cr(sampler2D t,vec2 u){vec2 p=u*uRes,c=floor(p-.5)+.5,f=p-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(c-1.)/uRes,t3=(c+2.)/uRes,t12=(c+w2/w12)/uRes;vec4 r=vec4(textureLod(t,vec2(t12.x,t0.y),0.).rgb,1.)*w12.x*w0.y+vec4(textureLod(t,vec2(t0.x,t12.y),0.).rgb,1.)*w0.x*w12.y+vec4(textureLod(t,t12,0.).rgb,1.)*w12.x*w12.y+vec4(textureLod(t,vec2(t3.x,t12.y),0.).rgb,1.)*w3.x*w12.y+vec4(textureLod(t,vec2(t12.x,t3.y),0.).rgb,1.)*w12.x*w3.y;return max(r.rgb/r.a,0.);}
// contrast adaptive sharpening on a display-like curve: soft texture gets the most, hard edges almost none
float eX;vec3 tm(vec3 c){c*=eX;return c/(1.+max(c.r,max(c.g,c.b)));}vec3 smp(vec2 u){return tm(textureLod(tC,u,0.).rgb);}
vec3 sharp(vec2 u){vec2 px=1./uRes;vec3 c=uOut.x>uRes.x+1.?tm(cr(tC,u)):smp(u),a=smp(u+vec2(px.x,0.)),b=smp(u-vec2(px.x,0.)),e=smp(u+vec2(0.,px.y)),g=smp(u-vec2(0.,px.y)),p=smp(u+px),q=smp(u-px),r=smp(u+vec2(px.x,-px.y)),s=smp(u-vec2(px.x,-px.y));
 vec3 mn=min(c,min(min(a,b),min(e,g))),mx=max(c,max(max(a,b),max(e,g)));mn+=min(mn,min(min(p,q),min(r,s)));mx+=max(mx,max(max(p,q),max(r,s)));float k=sqrt(sat(min(mn.g,2.-mx.g)/max(mx.g,1e-4)));float w=-k*.135;vec3 o=(c+(a+b+e+g)*w)/(1.+4.*w);
 // a little local contrast from a wider ring
 vec3 wd=smp(u+px*vec2(2.5,1.))+smp(u-px*vec2(2.5,1.))+smp(u+px*vec2(-1.,2.5))+smp(u-px*vec2(-1.,2.5));float d=dot(c-wd*.25,vec3(.25,.6,.15));o+=o*clamp(d*.30,-.05,.05);
 o=clamp(o,min(mn*.5*.96,c),max(mx*.5*1.02,c));o=min(o,.9985);return o/max(1.-max(o.r,max(o.g,o.b)),1.5e-3)/eX;}
void main(){vec2 u=vUv;eX=texelFetch(tE,ivec2(0),0).r*uEV;vec3 c=sharp(u);
 vec3 bl=textureLod(tB,u,0.).rgb;c=mix(c,bl,.040+.03*uRain+.02*uMist);
 // light that scatters in the film base comes back red, and strong light draws a thin line across an anamorphic lens
 {vec3 hb=max(bl*eX-.55,0.)/eX;c+=hb*vec3(1.,.30,.09)*.050;vec3 st=vec3(0.);float sw=0.;for(int i=-7;i<=7;i++){float x=float(i)*.036;float k=exp(-abs(x)*7.);st+=max(textureLod(tG,u+vec2(x,0.),0.).rgb*eX-9.,0.)*k;sw+=k;}c+=st/sw/eX*vec3(.62,.80,1.)*.020;}
 if(uRain>.02){vec2 n=u*2.-1.;vec3 d=normalize((uCamW*vec4(n.x*uTan*uAspect,n.y*uTan,-1.,0.)).xyz);float dz=textureLod(tD,u,0.).r;vec4 w=uInvVP*vec4(n,dz*2.-1.,1.);float T=dz>=1.?1e5:distance(w.xyz/w.w,uCam);float s=streaks(d,T);c+=(bl*.55+irr(vec3(0,1,0))/PI*.35)*s*.6*sat(uRain*1.4);}
 float ex=eX;c*=ex*uWB;vec2 q=u-.5;c*=1.-dot(q,q)*.46;float nd=smoothstep(5.,24.,ex)*.72*(1.-smoothstep(.12,.6,c.g-c.b));c=mix(c,dot(c,vec3(.12,.6,.28))*vec3(.74,.92,1.22),nd);
 // film dyes are not pure: leaves turn from neon to olive, skies lose their plastic blue
 {float l0=dot(c,vec3(.25,.65,.10));vec3 p=vec3(.945*c.r+.075*c.g-.020*c.b,.070*c.r+.850*c.g+.080*c.b,.010*c.r+.125*c.g+.865*c.b);float gr=sat((c.g-max(c.r,c.b))/max(c.g,1e-4)*1.6),yg=sat((c.g-c.b)/max(c.g,1e-4)*1.25-.25)*step(c.r*.72,c.g);p=mix(p,l0*vec3(.93,1.,.68),.24*yg);p*=mix(1.,.86,yg*.7);c=mix(c,max(p,0.),uFilm);}
 c=agx(c*1.20);c=pow(c,vec3(1./2.2));{vec3 k=c*c*(3.-2.*c);c=mix(c,k,.50*(1.-nd*1.1));float l=dot(c,vec3(.25,.6,.15));c=max(l+(c-l)*1.04,0.);
  // cool shadows, warm lights, blacks that never quite close
  vec3 sh=vec3(-.012,.004,.020),hi=vec3(.012,.004,-.012);c+=(sh*smoothstep(.55,.0,l)*smoothstep(0.,.10,l)+hi*smoothstep(.35,.95,l))*uFilm*(1.-nd);c=c*(1.-.022*uFilm)+vec3(.010,.012,.016)*uFilm;
  vec2 gs=gl_FragCoord.xy+vec2(h21(vec2(uFrame,1.7)),h21(vec2(uFrame,9.1)))*517.;float gn=h21(floor(gs))+h21(floor(gs)+31.7)-1.;c+=gn*(.020-.014*l)*uFilm;}
 c+=(ign(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;
