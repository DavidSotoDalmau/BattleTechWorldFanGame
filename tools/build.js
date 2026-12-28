#!/usr/bin/env node
// Une src/ en un único index.html (sin dependencias). Uso: node tools/build.js [salida]
const fs=require('fs'),path=require('path');
const SRC=path.join(__dirname,'..','src');
const rd=p=>fs.readFileSync(path.join(SRC,p),'utf8');
const man=JSON.parse(rd('manifest.json'));
const join=l=>l.map(rd).join('');
const jsonTag=(id,f)=>`<script type="application/json" id="${id}">${rd(f)}</script>\n`;
// modelos 3D: mapa unidad->archivo y versión ligera incrustada (models/light/*.glb en base64). Sin carpeta models/ no se incrusta nada.
const MD=path.join(__dirname,'..','models');
const models=()=>{
  if(!fs.existsSync(path.join(MD,'map.json')))return '';
  const map=fs.readFileSync(path.join(MD,'map.json'),'utf8');let js='const MODEL_MAP='+map.trim()+';const MODELS_LIGHT={';
  const ld=path.join(MD,'light');
  if(fs.existsSync(ld))for(const f of fs.readdirSync(ld).filter(x=>x.endsWith('.glb')&&!x.startsWith('npc_')&&!x.startsWith('prop_')&&!x.startsWith('set_')&&!x.startsWith('bld_')).sort())js+=JSON.stringify(f)+':"'+fs.readFileSync(path.join(ld,f)).toString('base64')+'",';
  return js+'};';
};
/* personajes animados (npc_*.glb) en un segundo fichero: cada archivo del artefacto admite como mucho 32 MiB */
const NPC2=['npc_granjero.glb','npc_ejecutiva.glb','npc_granjera.glb','npc_oficinista.glb','npc_tactico.glb','npc_resuelto.glb','npc_camisa.glb','npc_polo.glb'];   /* personajes nuevos en models-npc2.js: models-npc.js ya roza el límite de 32 MiB */
const modelsNpc=(part)=>{const ld=path.join(MD,'light');if(!fs.existsSync(ld))return '';let js='Object.assign(MODELS_LIGHT,{';for(const f of fs.readdirSync(ld).filter(x=>(x.startsWith('npc_')||x.startsWith('prop_'))&&x.endsWith('.glb')&&(NPC2.includes(x)?part===1:part!==1)).sort())js+=JSON.stringify(f)+':"'+fs.readFileSync(path.join(ld,f)).toString('base64')+'",';return js+'});';};
/* Por defecto los modelos ligeros van en un fichero aparte (models-light.js, junto al HTML) para que index.html quede pequeño;
   con --embed se incrustan en el HTML (un solo archivo). */
const setFiles=()=>{const ld=path.join(MD,'light');return fs.existsSync(ld)?fs.readdirSync(ld).filter(x=>x.startsWith('set_')&&x.endsWith('.glb')).sort():[];};
/* los set_* se reparten en dos ficheros (models-set.js y models-set2.js) para no pasar del límite de tamaño por archivo al publicar */
const modelsSet=(part)=>{const ld=path.join(MD,'light'),fl=setFiles();if(!fl.length)return '';const tot=fl.reduce((a,f)=>a+fs.statSync(path.join(ld,f)).size,0);const bk=[0,0,0],asg={};for(const f of fl.slice().sort((a,b)=>fs.statSync(path.join(ld,b)).size-fs.statSync(path.join(ld,a)).size)){const k=bk.indexOf(Math.min(...bk));bk[k]+=fs.statSync(path.join(ld,f)).size;asg[f]=k;}let pick=[];for(const f of fl){if(part==null||asg[f]===part)pick.push(f);}
  let js='Object.assign(MODELS_LIGHT,{';for(const f of pick)js+=JSON.stringify(f)+':"'+fs.readFileSync(path.join(ld,f)).toString('base64')+'",';return js+'});';};
/* edificios realistas de la ciudad (bld_*.glb) en models-bld.js */
const modelsBld=(part)=>{const ld=path.join(MD,'light');if(!fs.existsSync(ld))return '';let js='Object.assign(MODELS_LIGHT,{';for(const f of fs.readdirSync(ld).filter(x=>x.startsWith('bld_')&&x.endsWith('.glb')).sort().filter((x,i)=>part===undefined||i%2===part))js+=JSON.stringify(f)+':"'+fs.readFileSync(path.join(ld,f)).toString('base64')+'",';return js+'});';};
const EMBED=process.argv.includes('--embed'),OUTARG=process.argv.slice(2).find(a=>!a.startsWith('--'));
const outPath=OUTARG||path.join(__dirname,'..','index.html');
const modelsTag=()=>{const js=models();if(!js)return '';
  if(EMBED)return '<script>\n'+js+modelsNpc(0)+modelsNpc(1)+modelsBld()+modelsSet(null)+'</script>\n';
  const f=path.join(path.dirname(outPath),'models-light.js');fs.writeFileSync(f,js);console.log('OK',f,(js.length/1024).toFixed(0)+' KB');
  const g=path.join(path.dirname(outPath),'models-npc.js'),jn=modelsNpc(0);fs.writeFileSync(g,jn);console.log('OK',g,(jn.length/1024).toFixed(0)+' KB');
  const g2=path.join(path.dirname(outPath),'models-npc2.js'),jn2=modelsNpc(1);fs.writeFileSync(g2,jn2);console.log('OK',g2,(jn2.length/1024).toFixed(0)+' KB');
  const gb=path.join(path.dirname(outPath),'models-bld.js'),jb=modelsBld(0);fs.writeFileSync(gb,jb);console.log('OK',gb,(jb.length/1024).toFixed(0)+' KB');
  const gb2=path.join(path.dirname(outPath),'models-bld2.js'),jb2=modelsBld(1);fs.writeFileSync(gb2,jb2);console.log('OK',gb2,(jb2.length/1024).toFixed(0)+' KB');
  const h=path.join(path.dirname(outPath),'models-set.js'),js3=modelsSet(0);fs.writeFileSync(h,js3);console.log('OK',h,(js3.length/1024).toFixed(0)+' KB');
  const h2=path.join(path.dirname(outPath),'models-set2.js'),js4=modelsSet(1);fs.writeFileSync(h2,js4);console.log('OK',h2,(js4.length/1024).toFixed(0)+' KB');
  const h3=path.join(path.dirname(outPath),'models-set3.js'),js5=modelsSet(2);fs.writeFileSync(h3,js5);console.log('OK',h3,(js5.length/1024).toFixed(0)+' KB');
  return '<script src="models-light.js"></script>\n<script src="models-npc.js"></script>\n<script src="models-npc2.js"></script>\n<script src="models-bld.js"></script>\n<script src="models-bld2.js"></script>\n<script src="models-set.js"></script>\n<script src="models-set2.js"></script>\n<script src="models-set3.js"></script>\n';};
/* ciudad de BattleTech WorldGen (Pulido 74): worldgen/indexcity.html (npm run build en worldgen/) se incrusta como cadena BT_CITY_HTML y se abre en un iframe.
   Por defecto va en un fichero aparte (city-embed.js, como los modelos); con --embed, dentro del HTML. Sin ese fichero el juego usa solo su ciudad clásica. */
const cityTag=()=>{const f=path.join(__dirname,'..','worldgen','indexcity.html');if(!fs.existsSync(f))return '';const js='const BT_CITY_HTML='+JSON.stringify(fs.readFileSync(f,'utf8')).replace(/<\/(script)/gi,'<\\/$1')+';';
  if(EMBED)return '<script>\n'+js+'\n</script>\n';const g=path.join(path.dirname(outPath),'city-embed.js');fs.writeFileSync(g,js);console.log('OK',g,(js.length/1024).toFixed(0)+' KB');return '<script src="city-embed.js"></script>\n';};
/* órbita del juego (Pulido 94): worldgen/indexorbit.html -> BT_ORBIT_HTML (orbit-embed.js); salto al hiperespacio y elección del sitio de aterrizaje */
const orbitTag=()=>{const f=path.join(__dirname,'..','worldgen','indexorbit.html');if(!fs.existsSync(f))return '';const js='const BT_ORBIT_HTML='+JSON.stringify(fs.readFileSync(f,'utf8')).replace(/<\/(script)/gi,'<\\/$1')+';';
  if(EMBED)return '<script>\n'+js+'\n</script>\n';const g=path.join(path.dirname(outPath),'orbit-embed.js');fs.writeFileSync(g,js);console.log('OK',g,(js.length/1024).toFixed(0)+' KB');return '<script src="orbit-embed.js"></script>\n';};
const html=rd('index.template.html')
  .replace('{{CSS}}',()=>rd('css/main.css')+rd('css/cockpit.css'))
  .replace('{{I18N}}',()=>jsonTag('i18n','data/i18n.json'))
  .replace('{{SYSDATA}}',()=>jsonTag('sysdata','data/sysdata.json'))
  .replace('{{THREE}}',()=>rd('vendor/three.min.js'))
  .replace('{{MODELS}}',()=>modelsTag()+cityTag()+orbitTag())
  .replace('{{JS_CORE}}',()=>join(man.core))
  .replace('{{JS_UI}}',()=>join(man.ui));
const out=outPath;
fs.writeFileSync(out,html);
console.log('OK',out,(html.length/1024).toFixed(0)+' KB');
if(html.length>15*1024*1024)console.warn('AVISO: el HTML supera 15 MB (límite de un artefacto: 16 MiB)');
