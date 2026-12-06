/* Juega unos meses en el juego web (jsdom) y vuelca su estado S (JSON.stringify(S), igual que el guardado de localStorage) más un
   «probe»: valores derivados que calcula la web (rating, fianzas, rutas, propietarios...) para comprobar que Godot los interpreta igual.
   Uso: node godot/tools/export-websave.js [--era 3025|3050] [--seed N] [--days 150] [--pack bal] [--out godot/tests/game/fixtures]
   Salida: <out>/websave-<era>-<seed>.json y <out>/websave-<era>-<seed>.probe.json
   También: --roundtrip <fichero.json>  carga un guardado de Godot en la web (S=JSON.parse), migra, avanza días y comprueba que no hay errores. */
const boot=require('../../tests/harness.js'),fs=require('fs'),path=require('path');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>=0?process.argv[i+1]:d;};
const era=arg('era','3025'),seed=+arg('seed','1'),days=+arg('days','150'),pack=arg('pack','bal');
const out=path.resolve(arg('out',path.join(__dirname,'..','tests','game','fixtures')));
const rt=arg('roundtrip',null);
const {E,w,errs}=boot(path.join(__dirname,'..','..','index.html'));
// azar reproducible (mulberry32) en la página
let a=seed>>>0;w.Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const J=x=>JSON.parse(E(`JSON.stringify(${x})`));
function playBattle(){
  // todas las unidades del jugador en automático; turnos hasta el final (o 40)
  E("B.units.forEach(u=>{if(u.side==='p'){u.ai=true;u.ord='agg';}});");
  for(let t=0;t<40&&!E("B.over");t++){E("endMove();if(!B.over){resolveFire();afterFire();if(B.phase==='phys'){resolvePhys();afterPhys();}}");}
  if(!E("B.over"))E("B.units.filter(u=>u.side==='p').forEach(u=>{u.retired=true;});endBattle('timeout')");
  E("if(B&&!B.reported){B.reported=true;showResult(B.over);}closeModal();ACT.home();closeModal();");
}
function step(){
  const S=J("({loc:S.loc,cb:S.cb,act:S.active,day:S.day,mechs:S.mechs.length})");
  if(!S.mechs){return false;}
  if(S.act==null){
    const pick=E(`(()=>{const c=S.contracts.filter(c=>!c.pl&&!c.conq&&!c.plc&&!reqOk(c)&&bondFor(c)<S.cb-100000&&(c.sys===S.loc||planTrip(S.loc,c.sys))).sort((a,b)=>b.est-a.est)[0];return c?c.id:null;})()`);
    if(pick==null){E("genContracts();addDays(3)");return true;}
    E(`ACT.acceptc({id:${pick}});closeModal()`);return true;
  }
  if(E("S.loc!==S.contracts.find(x=>x.id===S.active).sys")){E("(()=>{const c=S.contracts.find(x=>x.id===S.active);doTravel(c.sys,S.mechs.map(m=>m.id));})()");return true;}
  // reparar y combatir
  E("try{doRepair(S.mechs.map(m=>m.id));closeModal();}catch(e){}");
  const ok=E("(()=>{ensurePc();const pm=pcMech();const ready=S.mechs.filter(m=>m.pilot&&m.sys===S.loc);if(!pm||!ready.includes(pm))return false;window.DEP=new Set([pm.id,...ready.filter(m=>m!==pm).map(m=>m.id)].slice(0,4));supInit();return true;})()");
  if(!ok){E("(()=>{const c=S.contracts.find(x=>x.id===S.active);S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);if(!S.market.length)genMarket();const m=S.market.sort((a,b)=>a.price-b.price)[0];if(m&&m.price<=S.cb){S.cb-=m.price;S.mechs.push(m.m);S.market.splice(S.market.indexOf(m),1);}ensurePc();})()");return true;}
  E("startBattle([...DEP],true);closeModal();");
  if(!E("!!B"))return true;
  playBattle();return true;
}
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(300);
  if(rt){
    E(`S=JSON.parse(${JSON.stringify(fs.readFileSync(rt,'utf8'))});B=null;migrate();`);
    const d0=E("S.day");
    for(let i=0;i<6;i++){E("genContracts();addDays(5);");}
    E("hubView();");
    const r={ok:errs.length===0,errs,day0:d0,day1:E("S.day"),name:E("S.name"),mechs:E("S.mechs.length"),contracts:E("S.contracts.length")};
    console.log(JSON.stringify(r));process.exit(errs.length?1:0);
  }
  E(`startCampaign(${JSON.stringify(pack)},'Prueba Web ${era}',null,'${era}')`);E("closeModal()");
  const start=E("S.day");let n=0;
  while(E("S.day")-start<days&&n++<400){if(!step()){break;}}
  E("save()");
  const S=E("JSON.stringify(S)");
  const probe=J(`(()=>{const o={day:S.day,dkey:dkey(),era:S.era,compRating:compRating(),repMul:repMul(),expLevel:expLevel(),shipMonthly:shipMonthly(),hub:HUB(),
    mech:S.mechs.map(m=>({id:m.id,key:m.key,rating:rating(m.key),hp:+stHp(m.st,m.key).toFixed(6),sys:m.sys})),
    contracts:S.contracts.map(c=>({id:c.id,sys:c.sys,est:c.est,bond:bondFor(c),req:reqOk(c)||'',trip:c.sys===S.loc?null:(t=>t?{days:t.days,cost:t.cost,fee:t.fee,jumps:t.jumps}:null)(planTrip(S.loc,c.sys)),foe:c.foe,df:c.df})),
    owners:SYSK.filter((k,i)=>i%9===0).map(k=>({k,own:OWN(k)||'',pop:POP(k),war:(w=>w?{prev:w.prev,nw:w.nw,clan:w.clan||''}:null)(warOf(k,dkey()))})),
    nid:S.nid,cb:S.cb,rep:S.rep,mrb:S.mrb};return o;})()`);
  fs.mkdirSync(out,{recursive:true});
  const base=path.join(out,`websave-${era}-${seed}`);
  fs.writeFileSync(base+'.json',S);fs.writeFileSync(base+'.probe.json',JSON.stringify(probe));
  console.log('guardado',base+'.json',S.length,'bytes · día',probe.day,'· cb',probe.cb,'· mechs',probe.mech.length,'· errores',errs.length);
  if(errs.length)console.log(errs.slice(0,5));
  process.exit(0);
})();
