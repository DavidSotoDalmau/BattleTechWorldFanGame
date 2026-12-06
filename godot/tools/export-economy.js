/* Exporta las tablas del módulo economy (AFT, SPACE, WSH, SKL, PATHS, CRITC, ...) a godot/data/economy_*.json.
   Uso: npm run build && node godot/tools/export-economy.js */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const {E}=boot(path.join(__dirname,'..','..','index.html'));
const out=path.join(__dirname,'..','data');
const dump=(name,map)=>{const o={};for(const [k,expr] of Object.entries(map))o[k]=JSON.parse(E(`JSON.stringify(${expr})`));
  fs.writeFileSync(path.join(out,'economy_'+name+'.json'),JSON.stringify(o,null,1));console.log('economy_'+name,JSON.stringify(o).length);};
dump('rpg',{ATTR:'ATTR',SKL:'SKL',TRAITS:'TRAITS',STAGES:'STAGES',PATHS:'PATHS',EVT:'EVT',ROLES:'ROLES',
  /* req: funciones del original; se exportan como nombre ('heavy_lance' / 'never') */
  MTYPES:'MTYPES.map(t=>{const o={...t};if(t.req){o.req=t.id==="pl"?"never":t.id==="dsa"?"heavy_lance":"never";}return o;})',
  DIFF:'DIFF',PACKS:'PACKS',XPC:'XPC',FIRST:'FIRST',LAST:'LAST',EMP:'EMP'});
dump('parts',{CRITC:'CRITC',CMPN:'CMPN',ENG:'ENG',FREE:'FREE',ARK:'ARK',CLANW:'CLANW',IS_TAB:'IS_TAB',JM:'JM',JDIFF:'JDIFF',CLIENTS:'CLIENTS'});
dump('aero',{AFT:'AFT',AK:'AK',AARC:'AARC'});
dump('space',{SPACE:'SPACE',ARCN:'ARCN',ARCMAP:'ARCMAP',WSH:'WSH',WK:'WK',WENEMY:'WENEMY',WNAMES:'WNAMES',SBW:'SBW',SBH:'SBH'});
dump('world',{FNAME:'FNAME',EMPN:'EMPN',CLANCODES:'CLANCODES',NATION:'NATION',JUMPS:'JUMPS',REQ:'REQ',BONDP:'BONDP'});
dump('raid',{RKN:'RKN',RKD:'RKD',RW:'RW',RH:'RH'});
process.exit(0);
