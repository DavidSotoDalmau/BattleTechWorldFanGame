/* Exporta los datos de reglas del juego web (MECHS, WPN, VEHS, INFS, BIOMES, DROPS...) a JSON para Godot.
   Uso: npm run build && node godot/tools/export-data.js */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const {E,w}=boot(path.join(__dirname,'..','..','index.html'));
const out=path.join(__dirname,'..','data');
const dump=(name,expr)=>{const v=E(`JSON.stringify(${expr})`);fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(JSON.parse(v),null,1));console.log(name,v.length);};
dump('mechs','MECHS');dump('weapons','WPN');dump('vehicles','typeof VEHS!=="undefined"?VEHS:{}');dump('infantry','typeof INFS!=="undefined"?INFS:{}');
dump('dropships','DROPS');dump('biomes','BIOMES');dump('buildings','BLD');
process.exit(0);
