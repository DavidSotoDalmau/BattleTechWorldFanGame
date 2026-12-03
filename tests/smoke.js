// Pruebas de humo: node tests/smoke.js  (requiere `npm i` para jsdom)
const boot=require('./harness');
let fail=0,n=0;
const ok=(c,m)=>{n++;if(!c){fail++;console.log('  ✗',m);}else console.log('  ✓',m);};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const {E,errs,text}=boot();await sleep(300);
  console.log('arranque');
  ok(E("typeof show==='function'&&typeof ACT==='object'"),'globales cargados');
  E("ACT.new({k:'bal'})");E("ACT.ccgo()");E("closeModal()");
  ok(E("!!S&&S.cb>0"),'campaña nueva');
  console.log('guardado');
  E("save()");ok(!!E("localStorage.getItem('bt_fasa_campaign_v1')"),'localStorage escrito');
  console.log('hub');
  for(const t of ['co','mp','ct','pe','ma','mas']){E(`TAB='${t}';hubView()`);ok(text('view').length>20,'pestaña '+t);}
  console.log('AeroTech');
  E("S.cb=90000000;S.ds='OVL';ACT.aerb({k:'LTN'});ACT.aerb({k:'CSR'})");
  ok(E("S.aero.length")===2,'compra de cazas');
  for(const k of ['cap','esc','int','gnd']){
    E(`S.ajobs={sys:S.loc,day:S.day,list:[{id:newId(),k:'${k}',df:1,rew:60000,days:1,cl:'T'}]};atStart(S.ajobs.list[0].id,S.aero.map(a=>a.id))`);
    ok(E("!!AT"),'misión '+k+' arranca');
    E("closeModal();atEnd('win')");E("closeModal()");
    ok(E("AT")===null,'misión '+k+' termina');
  }
  console.log('incursiones');
  const start=()=>E("S.raid={id:1,kind:'house',foe:'DC',df:1,sys:S.loc,day:S.day,exp:S.day+3,seen:true};ACT.raidgo()");
  start();ok(E("!!RC&&RC.pats.length>0"),'mapa de ciudad generado');
  E("(function(){const p=RC.pats[0];p.x=RC.pl.x;p.y=RC.pl.y;rcFight(p)})()");
  ok(E("!!FC&&FC.job.raid==1"),'combate a pie por contacto');
  E("fcFinish('win')");E("ACT.rccont()");ok(E("!!RC"),'sigue en la ciudad tras ganar');
  E("RC.turn=RC.max;rcEnemyPhase()");ok(!E("!!RC"),'fin por tiempo cierra incursión');E("closeModal()");
  for(const rk of ['hg','ds']){start();E(`raidBattle('${rk}')`);ok(E("!!B&&B.units.length>1"),'batalla '+rk);
    E("B.units.filter(u=>u.side==='e').forEach(u=>u.dead=true);endBattle('win');showResult('win')");E("ACT.home()");ok(!E("!!S.raid"),'incursión '+rk+' resuelta');}
  console.log('idiomas');
  for(const lg of ['en','de','es']){E(`I18N.set('${lg}')`);E("TAB='ma';hubView()");await sleep(40);ok(text('view').length>20,'render '+lg);}
  ok(errs.length===0,'sin errores de página '+(errs[0]||''));
  console.log(`\n${n-fail}/${n} OK`);process.exit(fail?1:0);
})().catch(e=>{console.log('EXC',e.stack);process.exit(1);});
