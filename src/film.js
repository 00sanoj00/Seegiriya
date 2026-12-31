// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// A short film of the place. Every shot has its own hour, weather, lens and move, like a day of location shooting.
// a, b: camera and target at the first and last frame. f: vertical field of view. z: focus distance in metres (0 = autofocus), two values pull the focus.
// wx: changes to the weather, x: exposure, bl: lightning [second, direction, shape].
// o: how fast the lens is. s: how much the hand shakes.
import {POOLS} from './world.js';
export function filmShots(W,herd){
 const G=(e,n,h)=>[e,W.hf(e,-n)+h,-n],A=(e,n,y)=>[e,y,-n];
 return[
 {t:'උදෑසන',c:'ජල උද්‍යානයේ බටහිර කෙළවර',h:6.72,w:'fair',v:.25,d:9,f:[28,26],o:14,s:.25,m:()=>({a:[G(-650,62,2.2),A(-14,-26,82)],b:[G(-632,59.5,4.4),A(-14,-26,80)]})},
 {t:'කැලේ',c:'වැවට යන අඩිපාර',h:8.15,w:'fair',v:.3,d:8,f:[37,37],o:26,z:[5,11],s:1,m:()=>({a:[G(69.2,-236,1.35),G(78,-268,1.2)],b:[G(71.6,-243.5,1.5),G(78,-270,1.1)]})},
 {t:'ගල් උයන',c:'පර්වත අතරින්',h:7.6,w:'mist',v:.2,d:8,f:[37,35],o:12,s:.8,m:()=>({a:[G(-242,-44.5,1.0),G(-200,-34,6.6)],b:[G(-237.5,-39,1.7),G(-200,-34.5,7.6)]})},
 {t:'සීගිරි ළඳුන්',c:'5 වන සියවස',h:16.4,w:'clear',v:.2,d:8,f:[31,29],o:18,s:.5,m:()=>{const p=W.mural.p,t=W.mural.t,x=t[2]-p[2],z=p[0]-t[0],l=Math.hypot(x,z)||1,q=(v,k,y=0)=>[v[0]+x/l*k,v[1]+y,v[2]+z/l*k];return{a:[q(p,-.9),q(t,-1.3,.22)],b:[q(p,.7),q(t,.6,.24)]};}},
 {t:'සිංහ පාද',c:'මුදුනට යන දොරටුව',h:15.9,w:'fair',v:.4,d:8,f:[38,40],o:22,s:.6,m:()=>({a:[A(28,89,104.2),A(20.5,70,106.6)],b:[A(21,93,105.2),A(18.6,62,110.2)]})},
 {t:'වැස්ස',c:'වැසි කාලයේ කැලේ',h:14.5,w:'rain',v:.8,d:7,f:[38,37],o:26,z:[5,12],s:1,m:()=>({a:[G(-283.6,-136,1.45),G(-289.5,-175,1.5)],b:[G(-284.8,-143,1.35),G(-289.5,-175,1.4)]})},
 {t:'දිය මල්',c:'අවුරුදු 1500ක් පැරණි පොකුණු',h:16.7,w:'fair',v:.18,d:8,f:[32,30],o:34,z:[3,90],s:.35,m:()=>{const q=POOLS.filter(p=>p.name==='water').sort((x,y)=>x.p[0][0]-y.p[0][0])[0]||POOLS[0];let e0=1e9,n=0;for(const[e,k]of q.p){e0=Math.min(e0,e);n+=k/q.p.length;}return{a:[A(e0+1.5,n+3,q.y+.55),A(-20,-26,72)],b:[A(e0+3.2,n+1.2,q.y+.75),A(-20,-26,70)]};}},
 {t:'වල් අලි',c:'සීගිරි වැව අද්දර',h:17.15,w:'fair',v:.35,d:9,f:[21,20],o:44,s:.7,m:()=>{const c=herd.center(),e=c[0],n=-c[1];return{a:[G(e-31,n+13,1.25),G(e,n,1.6)],b:[G(e-31,n+8,1.4),G(e,n,1.6)]};}},
 {t:'බටහිර මුහුණත',c:'මීටර් 180ක බිත්තියක්',h:17.3,w:'fair',v:.4,d:8,f:[34,34],o:8,s:.3,m:()=>({a:[A(-118,-58,84),A(-48,-6,108)],b:[A(-112,-30,112),A(-44,8,122)]})},
 {t:'රජ මාලිගාව',c:'ගල මුදුනේ හවස',h:17.62,w:'fair',v:.5,d:9,f:[36,34],o:10,s:.4,m:()=>({a:[A(48,-104,160),A(-40,-10,146)],b:[A(40,-112,163),A(-46,-24,147)]})},
 {t:'කුණාටුව',c:'පිදුරංගල සිට',h:17.72,w:'storm',wx:{cloud:.745,haze:.8,rain:.5,mist:.01},x:.6,bl:[[1.70,-.13,.31],[4.3,.17,.77],[6.80,.075,.12]],v:1.3,d:9,f:[27,25],o:5,s:.6,m:()=>({a:[A(150,600,128),A(-6,-10,122)],b:[A(143,590,130),A(-6,-10,124)]})},
 {t:'',c:'',end:1,h:17.97,w:'fair',v:.3,d:13,f:[30,27],o:3,s:.15,m:()=>({a:[A(430,-250,122),A(-5,-34,128)],b:[A(452,-180,132),A(-5,-34,140)]})}];
}
