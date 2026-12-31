// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 00sanoj00
// node src/build.mjs  -> writes ../index.html (npm install first; set NODE_PATH if node_modules is elsewhere)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),mods=process.env.NODE_PATH||path.join(here,'..','node_modules');const esbuild=createRequire(path.join(mods,'x.js'))('esbuild');
const read=f=>fs.readFileSync(path.join(here,f),'utf8');
const pack=async(f,charset)=>(await esbuild.build({entryPoints:[path.join(here,f)],bundle:true,minify:true,format:'iife',target:'es2022',write:false,charset,nodePaths:[mods],legalComments:'none'})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const [app,story,intro]=await Promise.all([pack('main.js','ascii'),pack('story.js','ascii'),pack('intro.js','utf8')]);
// The page stays one file, but the big part is cut into pieces of plain text. After each piece a line of script tells the loading screen how much has come and what is coming next; the last one joins the pieces and runs them.
const code=app+story,PIECE=131072;if(/<!--|[^\t\n\x20-\x7e]/.test(code))throw Error('text that a plain piece cannot carry');
const NAMES=[['assets.js','VEG','ගස් කොළ සහ මල්'],['assets.js','DET','ගල් සහ පස් මතුපිට'],['assets.js','DETN','මතුපිට රළුබව'],['assets.js','TREES','ගස් සහ පැලෑටි'],['assets.js','ROCKC','සීගිරි ගලේ පාට'],['assets.js','MURAL','සීගිරි ළඳුන්'],['data.js','NEAR','සීගිරියේ උස දත්ත'],['data.js','PHOTO','අහසින් ගත් ඡායාරූපය'],['ele_data.js','ELE','වල් අලි'],['story_data.js','FS','කතාවේ චිත්‍ර'],['voice_data.js','VO','කතාවේ කටහඬ']];
const marks=NAMES.map(([f,n,l])=>{const s=read(f),i=s.search(new RegExp('(const |,)'+n+'=')),m=i<0?null:/"(?:data:[\w/]+;base64,)?([\w+/=]{60,})/.exec(s.slice(i,i+4e5)),k=m?m[1].slice(0,400):'',at=k?code.indexOf(k):-1;if(at<0||code.indexOf(k,at+1)>=0)throw Error('no single place for '+f+' '+n);return[at,l];}).sort((a,b)=>a[0]-b[0]);
const label=o=>{let l='3D එන්ජිම';for(const[a,n]of marks)if(a<=o+2048)l=n;return l;};
const REPO=JSON.parse(read('../package.json')).repository.url.replace(/^git\+|\.git$/g,'');
const [head,tail]=read('page.html').replaceAll('/*REPO*/',()=>REPO).replace('/*INTRO*/',()=>intro).split('<!--PIECES-->'),at0=Buffer.byteLength(head),all=at0+code.length;
let html=head+`<script>INTRO.got(${at0},'${label(0)}',${all})</script>\n`,last=label(0);
for(let i=0;i<code.length;i+=PIECE){const n=Math.min(code.length,i+PIECE),l=label(n),say=l!==last&&n<code.length;last=l;html+=`<script type="text/plain" class="dl">${code.slice(i,n)}</script><script>INTRO.got(${at0+n}${say?`,'${l}'`:''})</script>\n`;}
html+=`<script>INTRO.run(${code.length},${app.length})</script>`+tail;
const out=process.argv[2]||path.join(here,'..','index.html');fs.writeFileSync(out,html);console.log('wrote',out,(Buffer.byteLength(html)/1048576).toFixed(2)+' MB',process.argv[3]?marks.map(([a,l])=>`${(a/1048576).toFixed(1)} ${l}`).join(' · '):'');
