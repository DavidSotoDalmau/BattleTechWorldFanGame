/* Exporta los datos del módulo world (universo, cronología, política, misiones...) del juego web a godot/data/world_*.json.
   Además genera world_golden.json: resultados de referencia del juego web (dueños por fecha, frentes, rutas de viaje) para las pruebas de paridad.
   Uso: npm run build && node godot/tools/export-world.js */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const {E}=boot(path.join(__dirname,'..','..','index.html'));
const out=path.join(__dirname,'..','data');
const dump=(name,expr,ind)=>{const v=E(`JSON.stringify(${expr})`);fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(JSON.parse(v),null,ind===undefined?1:ind));console.log(name,v.length);};
E("localStorage.clear();S=null;ACT.new({k:'bal'});ACT.ccgo();closeModal();");
/* constantes del módulo */
dump('world_const',`({
 FNAME,EMPN,CLANCODES,NATION,CLANPREF,TL,END_KEY,SPL,TRPT,RCPT,EXPN,REQ,BONDP,JUMPS,DROPS,ALIAS,FLEETMAX,
 POLRIV,POLALLY,REPF,POLTIER,MEDT,TITT,REGM,REGN,BALLOCK,SLH,SLMIN,SLCOST,SLTRIB,
 MTYPES:MTYPES.map(t=>Object.assign({},t,{req:t.req?(/heavyLance/.test(String(t.req))?'heavyLance':'never'):undefined})),
 DIFF,LNAME,LMAX,LORD,PTY,PGL,GQ,GA,BRIEF,MESES,IS_TAB,LOCS})`);
dump('world_fac','FAC');
/* referencia (golden) del juego web para pruebas de paridad */
const G=JSON.parse(E(`JSON.stringify((()=>{
  const g={};const keys=[300001,302501,302808,302809,303001,303203,304001,304908,305003,305206,305905,306101];
  g.keys=keys;g.sample=SYSK.filter((k,i)=>i%53===0);
  g.owner=g.sample.map(id=>keys.map(K=>ownerAt(id,K)));
  g.war=keys.map(K=>g.sample.concat(SYSK.filter((k,i)=>SYS[k].ev.length&&i%11===0)).map(id=>{const w=warOf(id,K);return w?{id,prev:w.prev,nw:w.nw,ym:w.ym,dm:w.dm,clan:w.clan}:null;}).filter(Boolean));
  g.fronts=keys.map(K=>{let n=0,c=0;for(const id of SYSK){const q=SYS[id];if(!q.ev.length)continue;const w=warOf(id,K);if(w&&POP(id)>0){n++;if(w.clan)c++;}}return [n,c];});
  g.adj=SYSK.length;g.nadj=getAdj().reduce((a,x)=>a+x.length,0);
  const pairs=[['galatea','terra'],['galatea','outreach'],['terra','luthien'],['outreach','tukayyid'],['solaris','newavalon'],['galatea','sian'],['tharkad','luthien']].filter(p=>SYS[p[0]]&&SYS[p[1]]);
  g.trips=[];
  [[null,[]],['MER',['UNI']]].forEach(([js,fl])=>{S.js=js;S.fleet=fl;pairs.forEach(([a,b])=>{const P=planTrip(a,b);g.trips.push({js,fl,a,b,P:P&&{D:P.D,straight:P.straight,jumps:P.jumps,hops:P.hops,days:P.days,fee:P.fee,fuel:P.fuel,cost:P.cost,out:P.out,inn:P.inn,stops:P.stops}});});});
  S.js=null;S.fleet=[];
  g.pop=g.sample.map(id=>[POP(id),inhab(id),hasStation(id),stBits(id),rcOf(id),trOf(id)]);
  g.plgen=[7,123,4096,99991].map(sd=>plGen(sd));
  g.misc={hub:[HUB()],ei:EI(),dk:dkey(),warName:keys.map(warName),eraName:keys.map(eraName)};
  return g;})())`));
fs.writeFileSync(path.join(out,'world_golden.json'),JSON.stringify(G));
console.log('world_golden',JSON.stringify(G).length);
process.exit(0);
