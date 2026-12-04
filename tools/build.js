#!/usr/bin/env node
// Une src/ en un único index.html (sin dependencias). Uso: node tools/build.js [salida]
const fs=require('fs'),path=require('path');
const SRC=path.join(__dirname,'..','src');
const rd=p=>fs.readFileSync(path.join(SRC,p),'utf8');
const man=JSON.parse(rd('manifest.json'));
const join=l=>l.map(rd).join('');
const jsonTag=(id,f)=>`<script type="application/json" id="${id}">${rd(f)}</script>\n`;
const html=rd('index.template.html')
  .replace('{{CSS}}',()=>rd('css/main.css'))
  .replace('{{I18N}}',()=>jsonTag('i18n','data/i18n.json'))
  .replace('{{SYSDATA}}',()=>jsonTag('sysdata','data/sysdata.json'))
  .replace('{{THREE}}',()=>rd('vendor/three.min.js'))
  .replace('{{JS_CORE}}',()=>join(man.core))
  .replace('{{JS_UI}}',()=>join(man.ui));
const out=process.argv[2]||path.join(__dirname,'..','index.html');
fs.writeFileSync(out,html);
console.log('OK',out,(html.length/1024).toFixed(0)+' KB');
