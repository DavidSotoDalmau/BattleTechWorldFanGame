/* Exporta las tablas de reglas de combate del juego web (constantes que no estaban en export-data.js) a godot/data/rules_*.json.
   Uso: node godot/tools/export-rules.js   (requiere index.html construido: npm run build)
   rules_tables.json  -> constantes (LOCS, XFER, IS_TAB, LT_*, CL, COST, VT, FORM, BIOFIX, BIOFORCE, CLANPREF, MTYPES, DIFF, CRITC...)
   rules_golden.json  -> valores de referencia de funciones puras (rating, armorOf, layout...) para las pruebas de paridad */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const {E}=boot(path.join(__dirname,'..','..','index.html'));
const out=path.join(__dirname,'..','data');
const J=expr=>JSON.parse(E(`JSON.stringify(${expr})`));
const T=J(`({LOCS,LOCN,XFER,IS_TAB,LT_F,LT_L,LT_R,PUNCH,CL,WT,COST,LV,VT,LOCV,FORM,BIOFIX,BIOFORCE,CLANPREF,CLANCODES,MTYPES,DIFF,CRITC,DIRS})`);
fs.writeFileSync(path.join(out,'rules_tables.json'),JSON.stringify(T,null,1));
const G=J(`(()=>{const g={rating:{},armor:{},is:{},layout:{},fresh:{},krat:{},cond:{}};
 for(const k of Object.keys(MECHS)){g.rating[k]=rating(k);const d=MECHS[k];g.armor[k]=armorOf(d.t,d.af);g.is[k]=isOf(d.t);g.layout[k]=layout(k);g.fresh[k]=freshState(k);}
 for(const k of Object.keys(VEHS))g.krat['v'+k]=kRating(VEHS[k],'veh');
 for(const k of Object.keys(INFS))g.krat['i'+k]=kRating(INFS[k],'inf');
 g.tmm=[...Array(30).keys()].map(tmm);g.heatMod=[...Array(41).keys()].map(heatMod);g.shutNeed=[...Array(41).keys()].map(shutNeed);g.ammoNeed=[...Array(41).keys()].map(ammoNeed);
 g.p2=[...Array(15).keys()].map(P2);
 g.arc=[-180,-170,-120,-119,-60,-59,0,59,60,61,119,121,179].map(a=>arcOf(a));
 g.lines=[[0,0,5,3],[2,-3,-4,7],[0,0,6,-6],[3,3,3,9]].map(([a,b,c,d])=>hexLine({q:a,r:b},{q:c,r:d}));
 g.off=[[0,0],[1,3],[2,5],[3,4],[14,16]].map(([x,y])=>fromOff(x,y));
 g.ang=[[0,0,3,1],[0,0,-2,5],[1,1,1,4]].map(([a,b,c,d])=>angTo({q:a,r:b},{q:c,r:d}));
 g.expDmg={};for(const k of Object.keys(WPN))g.expDmg[k]=expDmg(k,.58);
 return g;})()`);
fs.writeFileSync(path.join(out,'rules_golden.json'),JSON.stringify(G));
console.log('rules_tables',Object.keys(T).length,'claves; golden',Object.keys(G).length);
process.exit(0);
