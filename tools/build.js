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
  if(fs.existsSync(ld))for(const f of fs.readdirSync(ld).filter(x=>x.endsWith('.glb')).sort())js+=JSON.stringify(f)+':"'+fs.readFileSync(path.join(ld,f)).toString('base64')+'",';
  return js+'};';
};
const html=rd('index.template.html')
  .replace('{{CSS}}',()=>rd('css/main.css'))
  .replace('{{I18N}}',()=>jsonTag('i18n','data/i18n.json'))
  .replace('{{SYSDATA}}',()=>jsonTag('sysdata','data/sysdata.json'))
  .replace('{{THREE}}',()=>rd('vendor/three.min.js'))
  .replace('{{MODELS}}',()=>models())
  .replace('{{JS_CORE}}',()=>join(man.core))
  .replace('{{JS_UI}}',()=>join(man.ui));
const out=process.argv[2]||path.join(__dirname,'..','index.html');
fs.writeFileSync(out,html);
console.log('OK',out,(html.length/1024).toFixed(0)+' KB');
if(html.length>15*1024*1024)console.warn('AVISO: el HTML supera 15 MB (límite de un artefacto: 16 MiB)');
