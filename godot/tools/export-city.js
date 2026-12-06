/* Exporta los datos del módulo city (fichas MW, escenas, ciudad, carrera, historias, Solaris, trabajos locales) a godot/data/city_*.json.
   Textos trilingües (es/en/de) conservados: las cadenas que difieren entre idiomas se vuelcan como {es,en,de}.
   Uso: npm run build && node godot/tools/export-city.js */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const {E,w}=boot(path.join(__dirname,'..','..','index.html'));
const out=path.join(__dirname,'..','data');
const write=(name,obj)=>{const s=JSON.stringify(obj,null,1);fs.writeFileSync(path.join(out,'city_'+name+'.json'),s);console.log('city_'+name,s.length);};
const J=expr=>JSON.parse(E(`JSON.stringify(${expr})`));
/* --- fusión de tres pasadas (es,en,de) de una estructura que ya resuelve LT() --- */
function merge(a,b,c){
  if(typeof a==='string'){return (a===b&&a===c)?a:{es:a,en:b,de:c};}
  if(Array.isArray(a))return a.map((x,i)=>merge(x,b[i],c[i]));
  if(a&&typeof a==='object'){const o={};for(const k of Object.keys(a)){if(typeof a[k]==='function')continue;o[k]=merge(a[k],b[k],c[k]);}return o;}
  return a;
}
const tri=expr=>{const r=[];for(const l of ['es','en','de']){E(`LANG='${l}'`);r.push(J(expr));}E("LANG='es'");return merge(r[0],r[1],r[2]);};

/* ---------- fichas MechWarrior + trabajos locales ---------- */
write('fichas',J(`({ATTR,SKL,TRAITS,STAGES,PATHS,EVT,FIRST,LAST,XPC,DIFF,MTYPES:MTYPES.map(t=>({id:t.id,n:t.n,obj:t.obj,turns:t.turns||0,urban:!!t.urban}))})`));
write('jobs',J(`({FW,FA,KITC,BASEKIT,JK,JDIFF,JM,CLIENTS})`));

/* ---------- escenas ---------- */
const condOf={clinica:'wounded',academia:'hub',solaris:'solaris',refugiados:'refugees'};
const scenes=J(`SCENES.map(s=>({id:s.id,t:s.t,tx:s.tx,o:s.o,cond:s.ok.toString()}))`);
const KNOWN={'()=>true':null};
scenes.forEach(s=>{const src=s.cond;if(src==='()=>true')s.cond='';else{const c=condOf[s.id];if(!c)throw new Error('condición sin mapa: '+s.id+' '+src);s.cond=c;}});
const enc=(()=>{const src=E('cityEncScene.toString()'),re=/if\(Math\.random\(\)<\.35\)\{[^}]*\}\s*return pick\(pool\);/;
  if(!re.test(src))throw new Error('cityEncScene cambió');
  E('window.__encf='+src.replace(re,'return pool;'));E('S={rep:50}');
  const r=tri('__encf().map(s=>({id:s.id,t:s.t,tx:s.tx,o:s.o}))');E('S=null');return r;})();
const lms=(()=>{const o={};for(const k of J('Object.keys(CAPS)')){for(const l of J(`CAPS['${k}'].lm.map(x=>x.id)`)){
  o[l]=tri(`(()=>{const lm=CAPS['${k}'].lm.find(x=>x.id==='${l}');const s=lmScene(lm);return {id:s.id,t:s.t,tx:s.tx,o:s.o}})()`);}}return o;})();
const caps={};for(const k of J('Object.keys(CAPS)'))caps[k]=J(`({th:CAPS['${k}'].th,lm:CAPS['${k}'].lm.map(l=>({id:l.id,rep:l.rep,sol:l.sol||0,ic:l.ic,col:l.col,bp:l.bp,n:l.n,tx:l.tx}))})`);
write('scenes',{SCENES:scenes,CSC:J('CSC'),POIS:J('POIS'),SLOTN:J('SLOTN'),PRI:J('PRI'),THEMES:J('THEMES'),CAPS:caps,ENC:enc,LMS:lms,LMART:J('Object.keys(LMA)'),CVW:E('CVW'),CVH:E('CVH')});

/* ---------- carrera ---------- */
write('career',J(`({CRANK,CKIND,SPARECAP,CRTMP,CRNM})`));

/* ---------- historias (con requisitos simbólicos) ---------- */
const reqMap={};
const story=J(`STORY`);
for(const k of Object.keys(story)){
  const src=E(`STORY['${k}'].req?STORY['${k}'].req.toString():''`);
  if(!src)continue;let m;
  if((m=src.match(/^\(\)=>stDone\('(\w+)'\)$/)))story[k].req={done:m[1]};
  else if((m=src.match(/^\(\)=>stRank\(\)>=(\d+)$/)))story[k].req={rank:+m[1]};
  else if((m=src.match(/^\(\)=>S\.loc==='solaris'&&stSol\(\)\.pts>=(\d+)$/)))story[k].req={loc:'solaris',solpts:+m[1]};
  else throw new Error('req no reconocido '+k+': '+src);
}
write('stories',story);

/* ---------- Solaris ---------- */
write('solaris',J(`({SOLC,SOLP,SOLN,SOLF,ARENA_MT})`));

/* ---------- fixtures de paridad: generación del plano de ciudad y RNG ---------- */
const GK=['galatea','newavalon','solaris','luthien','tharkad','sian','atreusfwl','outreach','terra','hesperusii'];
const inh=J('SYSK.filter(k=>inhab(k))');const pickN=[];for(let i=0;i<inh.length;i+=Math.max(1,Math.floor(inh.length/40)))pickN.push(inh[i]);
const ids=[...new Set([...GK.filter(k=>inh.includes(k)||J(`!!CAPS['${k}']`)),...pickN])];
const fx={};
for(const id of ids){fx[id]=J(`(()=>{const m=cityGen('${id}');const r=v=>Math.round(v*1000)/1000;return {NC:m.NC,NR:m.NR,river:m.river,rowR:m.rowR,start:m.start,th:m.th,
 nodes:m.nodes.map(n=>[r(n.x),r(n.y),n.door?1:0]),
 cells:m.cells.map(c=>[c.i,c.j,c.t,c.id||'',c.door==null?-1:c.door,c.side==null?-1:c.side]),
 bridges:m.bridges.map(e=>e.k+e.i+','+e.j),
 alive:Object.keys(m.E).filter(k=>m.E[k].alive).length,
 path:(()=>{const b=m.cells.find(c=>c.t==='poi'||c.t==='lm');const p=b?cityPath(m,m.start,b.door):null;return p}) ()}})()`);}
const rngs={};for(const k of ['city2galatea','city2solaris','dr1'])rngs[k]=J(`(()=>{const r=GFX.rng(GFX.hashStr('${k}'));return [r(),r(),r(),r(),r()]})()`);
write('fixture',{maps:fx,rng:rngs,hash:J(`({a:GFX.hashStr('city2galatea'),b:GFX.hashStr('abc')})`)});
process.exit(0);
