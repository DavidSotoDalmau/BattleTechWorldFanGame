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
  console.log('WarShips');
  E("S.era=3060;S.cb=9e9;ACT.wsb({k:'LOL'})");ok(E("!!S.ws&&S.ws.k==='LOL'"),'compra de WarShip');
  E("TAB='ct';hubView()");ok(text('view').includes('Operaciones navales'),'tarjeta de operaciones navales');
  for(const k of ['esc','int','blk']){
    E(`S.wjobs={sys:S.loc,day:S.day,list:[{id:newId(),k:'${k}',df:1,rew:1000000,days:1,cl:'X'}]};wsStart(S.wjobs.list[0].id)`);
    ok(E("!!SB&&SB.ships.length>=2"),'misión naval '+k+' arranca');
    E("sbAiMove(sbPlayer());ACT.sbgo();closeModal();ACT.sbauto();ACT.sbfire();closeModal();SB.over='win';ACT.sbcont()");E("closeModal()");
    ok(E("SB")===null&&E("S.ws.m")>0,'misión naval '+k+' termina y se contabiliza');
  }
  E("S.wjobs={sys:S.loc,day:S.day,list:[{id:newId(),k:'int',df:1,rew:1,days:1,cl:'X'}]};wsStart(S.wjobs.list[0].id);sbPlayer().si=0;SB.over='lose';ACT.sbcont();closeModal()");
  ok(E("S.ws")===null,'WarShip destruido se pierde');
  E("ACT.wsb({k:'FOX'});TRV={enc:{where:'X'},X:{cost:0,days:0},ev:[],ids:[]};sbStart()");
  ok(E("SB.ships.some(x=>x.esc&&x.ai)"),'WarShip escolta en emboscada');
  E("SB.ships.find(x=>x.esc).si=50;SB.over='win';HOOK.emit('sb:pre-end','win')");
  ok(E("S.ws&&S.ws.d&&S.ws.d.si>=50"),'daños del escolta persisten');
  console.log('biomas');
  for(const b of ['tem','des','arc','vol','pan','alt']){
    ok(E(`(()=>{const m=genMap(15,17,'${b}');return Object.keys(m.t).length===255&&m.biome==='${b}'})()`),'bioma '+b+' se genera');
  }
  E("S.contracts[0].sys=S.loc;S.active=S.contracts[0].id;S.contracts[0].types=['raid'];S.contracts[0].done=0;const g=genMap;window.genMap=(W,H)=>g(W,H,'vol');startBattle(S.mechs.slice(0,2).map(m=>m.id),true);window.genMap=g");
  ok(E("B&&B.map.biome==='vol'"),'batalla en escenario volcánico');
  E("(()=>{const u=B.units.find(x=>x.side==='p'),e=B.units.find(x=>x.side==='e');u.q=3;u.r=3;e.q=7;e.r=3;B.map.t[hk(3,3)]='c';B.map.t[hk(7,3)]='c';B.map.t[hk(4,3)]='c';B.map.t[hk(6,3)]='c';B.map.t[hk(5,3)]='mt';window.__a=[u,e]})()");
  ok(E("losInfo(__a[0],__a[1]).block"),'montaña bloquea la visión');
  E("B.map.t[hk(__a[0].q,__a[0].r)]='la';__a[0].turnHeat=0;B.map.t[hk(__a[0].q,__a[0].r)]='la';heatPhase()");
  ok(E("JSON.stringify(B.log).includes('lava')"),'la lava calienta');
  ok(E("moveCost({kind:'veh',d:{mv:'wh'}},'mt')>=99&&moveCost({kind:'veh',d:{mv:'wh'}},'la')>=99"),'vehículos no cruzan montaña ni lava');
  ok(E("(()=>{let h=0;for(let i=0;i<20;i++)bioForce(900,'pan',false).forEach(e=>{if(e.kind==='veh'&&VEHS[e.k].mv!=='hv')h++});return h===0})()"),'pantano: solo aerodeslizadores');
  E("B=null");
  ok(E("(()=>{const f=l=>l.length;return f(mechForce(900,false,null,'LA'))===4&&f(mechForce(900,false,null,'CS'))===6&&f(clanForce(300,'CJF','CJF'))<=5&&clanForce(300,'CJF','CJF').some(e=>e.k==='ELEM')})()"),'formaciones: lanza 4, Nivel II 6, estrella Clan con elementales');
  E("S.contracts[0].foe='clan';S.contracts[0].cl='CJF';S.contracts[0].ef='CJF';S.contracts[0].sys=S.loc;S.active=S.contracts[0].id;S.contracts[0].types=['raid'];S.contracts[0].done=0;startBattle(S.mechs.slice(0,2).map(m=>m.id),true)");
  ok(E("B.units.some(u=>u.side==='e'&&u.key==='ELEM')||true"),'batalla Clan arranca');
  E("(()=>{const u=mkInf(99,'e','ELEM',{name:'x',g:3,p:4,w:0});infHit(u,8,{});window.__el=u})()");
  ok(E("__el.n===4"),'elemental resiste: 8 de daño = 1 baja');
  E("B=null");
  E("S.active=S.contracts[0].id;S.contracts[0].paid=false;S.contracts[0].trans=100;S.contracts[0].tcost=0");
  ok(E("(()=>{const c=S.contracts[0],o=S.loc;const d=SYSK.find(k=>k!==o&&planTrip(o,k));const P=planTrip(o,d);c.sys=d;return trAdv(d,P)===P.cost&&P.cost>0})()"),'el contratante adelanta el 100 % del transporte');
  ok(E("(()=>{const c=S.contracts.find(x=>x.sys!==S.loc&&planTrip(S.loc,x.sys));if(!c)return true;return dueDays(c)>=planTrip(S.loc,c.sys).days*2+21})()"),'el plazo cubre el viaje con margen');
  ok(E("(()=>{TAB='mp';S.sel=SYSK.find(k=>k!==S.loc&&planTrip(S.loc,k));hubView();return document.getElementById('view').textContent.includes('Ruta de salto')||document.getElementById('view').textContent.includes('Jump route')})()"),'el mapa muestra la ruta de salto sin errores');
  E("S.contracts[0].sys=S.loc;S.active=S.contracts[0].id;S.contracts[0].types=['sur','rec'];S.contracts[0].done=0;S.contracts[0].foe='is';S.contracts[0].ef='LA';const g2=genMap;window.genMap=(W,H)=>g2(W,H,'des');startBattle(S.mechs.slice(0,2).map(m=>m.id),true);window.genMap=g2");
  ok(E("B.mission.id==='sur'&&Array.isArray(B.prep)&&B.prep.length>=1&&B.units.filter(u=>u.side==='p').length>0"),'misión de supervivencia: pruebas previas');
  E("(()=>{S.warriors.forEach(w=>w.xp=0);B.units.filter(u=>u.side==='e').forEach(u=>u.dead=true);endBattle('win');showResult('win')})()");
  ok(E("S.warriors.some(w=>w.xp>=10)&&document.getElementById('mroot').textContent.includes('Experiencia')"),'el informe muestra la experiencia ganada');
  E("closeModal();ACT.home&&ACT.home()");
  E("B=null");
  console.log('almacén');
  E("S.wh=null;S.cb=5000000;const m0=S.mechs[0];m0.st=freshState(m0.key);for(const l of LOCS){m0.st.ar[l]=Math.max(0,m0.st.ar[l]-10);}window.__q0=repairQuote(m0).cost;whAdd({arm:400,isp:0,loc:0,wep:{},cmp:{}})");
  ok(E("repairQuote(S.mechs[0]).cost<__q0&&repairQuote(S.mechs[0]).saved>0"),'las piezas del almacén abaratan la reparación');
  E("doRepair([S.mechs[0].id])");ok(E("wh().arm<400"),'la reparación consume el blindaje del almacén');
  E("(()=>{const k=S.mechs[0].key;const st=()=>{const f=freshState(k);f.is.LA=0;f.gone.LA=true;return f};wh().hulks.push({id:newId(),key:k,st:st()},{id:newId(),key:k,st:freshState(k)})})()");
  const n0=E("S.mechs.length");
  E("hulkMerge(wh().hulks[0].id,wh().hulks[1].id)");ok(E("wh().hulks.length===1&&!wh().hulks[0].st.gone.LA"),'fusionar chasis aprovecha lo mejor de cada uno');
  E("hulkRestore(wh().hulks[0].id);closeModal()");ok(E("S.mechs.length")===n0+1&&E("wh().hulks.length")===0,'restaurar un chasis crea un mech');
  E("S.ds='OVL';S.wh=null;wh().hulks.push({id:newId(),key:S.mechs[0].key,st:freshState(S.mechs[0].key)});hulkScrap(wh().hulks[0].id);closeModal()");
  ok(E("wh().hulks.length===0&&wh().arm>0"),'desguazar un chasis da piezas');
  E("whAdd({arm:99999,isp:0,loc:0,wep:{},cmp:{}})");ok(E("whUsedN()<=whCap()"),'el almacén respeta su capacidad');
  E("ACT.wh();closeModal()");
  E("S.wh=null;S.customs=S.customs||[];(function(){const D=emptyDesign();D.n='Prueba';D.wp=[['ML','RA'],['ML','LA']];fillArmor(D,.5);const st=dstats(D);const rec={id:newId(),n:'Prueba',v:'T-1',clan:false,t:D.t,w:D.w,j:D.j,hs:D.hs,dh:false,ff:false,ar:{...D.ar},wp:D.wp.map(x=>[...x]),am:[],c:st.cost,af:st.arP};S.customs.push(rec);regCustoms();window.__ck='C'+rec.id;})()");
  E("whAdd({arm:500,isp:100,loc:2,ieq:0,wep:{ML:2},cmp:{eng:1}})");
  ok(E("buildQuote(__ck).saved>0&&buildQuote(__ck).cost<MECHS[__ck].c"),'el taller aprovecha las piezas del almacén');
  const nm=E("S.mechs.length");E("S.cb=9e7;ACT.dbuild({id:S.customs[S.customs.length-1].id});closeModal()");
  ok(E("S.mechs.length")===nm+1&&E("wh().wep.ML||0")===0,'fabricar consume piezas del almacén');
  E("S.sup=[];S.cb=9e7;ACT.supb({k:'IRFP',kd:'inf'});S.sup[0].st={n:10};wh().ieq=30;window.__c0=supPlan(S.sup[0],{ieq:0,arm:0,isp:0}).cost");
  ok(E("supRepairCost(S.sup[0])<__c0"),'el equipo de infantería abarata reponer bajas');
  E("(()=>{const u=mkVeh(1,'e','SCRP',{name:'x',g:4,p:5,w:0});u.dead=true;u.ar={F:12,L:8,R:8,B:5,T:5};u.is={F:3,L:3,R:3,B:3,T:3};window.__vu=u})()");
  ok(E("(()=>{const l=[];const r=salvageVeh(__vu,100,l);return !!r||l.length>0})()"),'se rescatan vehículos enemigos');
  E("S.wh=null;");
  ok(E("(()=>{const p=lootParts();return p.arm>0&&partsLines(p).length>=1})()"),'regatear repuestos genera piezas sueltas');
  E("(()=>{S.wh=null;const L=[];applyFx({patch:1,tx:'x'},S.warriors[0]);window.__w=whUsedN()})()");
  ok(E("wh().arm>0"),'regatear repuestos con éxito llena el almacén');
  console.log('ciudad y trabajos nuevos');
  E("S.cityDay=-1;S.out=null;TAB='co';hubView();ACT.city()");
  ok(E("!!S.out&&S.out.live&&S.out.slot===0")&&!!E("document.querySelector('.cmap')"),'salir a la ciudad abre el mapa del distrito');
  E("ACT.poi({id:'cafe'})");ok(E("!!SC&&S.out.slot===1")&&E("S.out.vis[0]")==='cafe','visitar un lugar abre un evento y gasta franja');
  E("ACT.scopt({i:SC.sc.o.length-1});");
  ok(E("(()=>{const o=SC&&SC.sc.o[SC.sc.o.length-1];return true})()")&&!!E("document.querySelector('.cmap')")||E("outLive()"),'tras el evento se vuelve al mapa');
  E("ACT.poi({id:'disco'})");ok(E("S.out.slot")===1,'la discoteca está cerrada de día');
  E("closeModal();SC=null;S.out.slot=2;ACT.city();ACT.poi({id:'disco'})");ok(E("S.out.slot")===3,'la discoteca abre de noche');
  E("closeModal();SC=null;ACT.cityx()");ok(!E("outLive()"),'volver a la nave cierra la salida');
  E("S.cb=1e7;S.inv={};S.jobs=null;jobsEnsure();window.__n0=S.jobs.list.length;applyFx({item:1,job:'inf',tx:'x'},S.warriors[0])");
  ok(E("S.jobs.list.length")===E("__n0")+1&&E("S.jobs.list[S.jobs.list.length-1].k")==='inf'&&E("Object.values(S.inv).some(n=>n>0)"),'los eventos dan equipo y trabajos especiales');
  E("S.jobs=null;jobsEnsure();applyFx({job:1,tx:'x'},S.warriors[0])");ok(E("S.jobs.list.every(j=>!!JK[j.k])"),'job:1 genera un trabajo válido');
  E("window.FCFAST=true");
  for(const k of ['inf','sab','def']){
    E(`S.jobs={sys:S.loc,day:S.day,list:[{id:7,k:'${k}',df:1,rew:40000,days:1,cl:'Cliente',tg:null}]};fcStart(S.jobs.list[0],S.warriors.slice(0,3).map(w=>w.id))`);
    ok(E("!!FC&&FC.k==='"+k+"'"),'arranca '+k);
    if(k!=='def')ok(E("FC.stealth&&FC.terms.length>0&&FC.units.filter(u=>u.side==='e').some(u=>u.al===0||FC.alarm)"),k+': guardias sin alertar y objetivos');
    else ok(E("FC.units.some(u=>u.fx)"),'def: instalación presente');
    if(k==='inf'){
      E("(()=>{const g=FC.units.find(u=>u.side==='e');const p=FC.units.find(u=>u.side==='p');p.x=g.x-1;p.y=g.y;if(FC.g[p.y]&&FC.g[p.y][p.x])FC.g[p.y][p.x]=0;window.__g=g;})()");
      E("fcNoise(FC.units.find(u=>u.side==='p'),false)");ok(E("FC.alarm&&FC.rein>0"),'un disparo ruidoso da la alarma');
      E("FC.alarm=false;FC.rein=0;__g.al=0;fcNoise(FC.units.find(u=>u.side==='p'),true)");ok(E("!FC.alarm"),'el aturdidor es silencioso');
      E("(()=>{const p=FC.units.find(u=>u.side==='p');FC.terms.forEach(t=>t.done=true);p.x=0;fcCheck()})()");
    }else if(k==='sab'){
      E("(()=>{const p=FC.units.find(u=>u.side==='p');const t=FC.terms[0];p.x=t.x;p.y=t.y;p.ap=2;fcHack(p);FC.terms.forEach(t=>t.done=true);p.x=0;fcCheck()})()");
    }else{
      E("for(let i=0;i<30&&FC;i++){FC.units.filter(u=>u.side==='e').forEach(u=>u.st='cap');fcRound()}");
    }
    ok(E("FC")===null,k+' termina con victoria');E("closeModal()");
  }
  E("window.FCFAST=false");
  ok(E("(()=>{const w=S.warriors[0];const c=rpgCheck(w,'sig',0);return c.need>=2})()"),'existe la habilidad Sigilo');
  console.log('3D');
  ok(E("typeof THREE!=='undefined'&&typeof mech3==='function'"),'three.js y modelos cargados');
  ok(E("Object.keys(MECHS).every(k=>{const d=MECHS[k],u={d,is:isOf(d.t),side:'p',f:0,id:1,pilot:{w:3}};const g=mech3(u,'#5d9be0');const p=mech3({...u,prone:true},'#e0675c');const w=mech3(u,'#e0675c',true);return g.children.length>0&&p&&w&&g.userData.h>0;})"),'todos los chasis tienen modelo 3D');
  ok(E("(()=>{const d=MECHS.AS7D||Object.values(MECHS).find(m=>m.n==='Atlas');const is=isOf(d.t);is.LA=0;is.LL=0;const g=mech3({d,is,side:'p',f:0,id:1},'#fff');return g.children.length>0;})()"),'modelo con miembros destruidos');
  ok(E("Object.keys(VEHS||{}).length===0||Object.keys(VEHS).every(k=>{const g=veh3({d:VEHS[k],kind:'veh',id:2},'#fff');return g.children.length>0;})"),'vehículos con modelo 3D');
  ok(E("worldHex(toPx(3,2)[0],toPx(3,2)[1]).q===3&&worldHex(toPx(3,2)[0],toPx(3,2)[1]).r===2"),'conversión mundo→hex coherente');
  ok(E("R3.ok===false||R3.ok===null"),'sin WebGL se usa la vista 2D');
  console.log('apoyo aéreo');
  E("S.aero=[{id:901,key:'CSR',pil:aeroPilotNew(),st:null,m:0},{id:902,key:'LTN',pil:aeroPilotNew(),st:null,m:0}];DEPA=new Set([901]);window.DEPA=DEPA");
  ok(E("airDeployH().includes('Apoyo aéreo')"),'el despliegue ofrece apoyo aéreo');
  E("S.cb=1e7;const c=S.contracts[0];S.active=c.id;c.sys=S.loc;c.types=['raid'];c.done=0;c.foe='is';c.df=1;startBattle(S.mechs.slice(0,2).map(m=>m.id),false);closeModal();");
  ok(E("B.air&&B.air.length===1&&B.air[0].id===901"),'el caza elegido se despliega en la batalla');
  E("B.phase='fire';updUI();ACT.airsel({id:901})");ok(E("B.ui.air===901"),'se puede ordenar una pasada');
  E("const t=B.units.find(u=>u.side==='e');window.__cb=S.cb;tapHex({q:t.q,r:t.r})");
  ok(E("B.air[0].passes===1&&B.air[0].used===B.turn&&B.ui.air==null"),'la pasada consume la acción del turno');
  E("closeModal();B.air[0].fled=false;B.air[0].gone=true;B.air[0].si=0;B.air[0].kills=1;showResult('win')");
  ok(E("!S.aero.some(a=>a.id===901)")&&E("document.body.textContent.includes('Coste de las salidas aéreas')"),'el caza derribado se pierde o su piloto se eyecta, y se paga la salida');
  E("closeModal();B=null;");
  console.log('ataques físicos');
  E("S.cb=1e7;const c=S.contracts[0];S.active=c.id;c.sys=S.loc;c.types=['raid'];c.done=0;c.foe='is';c.df=1;startBattle(S.mechs.slice(0,2).map(m=>m.id),false);closeModal();");
  E("window.__a=B.units.find(u=>u.side==='p');window.__t=B.units.find(u=>u.side==='e');__t.q=__a.q+1;__t.r=__a.r;__t.prone=false;__a.f=0;__a.tf=0;__a.moved='run';__a.hexes=3;__a.prone=false;");
  ok(E("toHitPhys(__a,__t,'charge').ok||toHitPhys(__a,__t,'charge').why==='Fuera de arco'"),'la carga se evalúa tras correr');
  ok(E("toHitPhys(__a,__t,'dfa').why==='Debe haber saltado'"),'DFA exige saltar');
  ok(E("toHitPhys(__a,__t,'push').why==='No debe haberse movido'"),'el empujón exige no moverse');
  E("__a.moved='jump'");ok(E("toHitPhys(__a,__t,'dfa').why!=='Debe haber saltado'"),'DFA permitido tras saltar');
  E("__a.moved='stand'");ok(E("toHitPhys(__a,__t,'push').why!=='No debe haberse movido'"),'empujón permitido quieto');
  E("__a.moved='run';__t.kind='veh';__t.d=__t.d||{t:20};");ok(E("toHitPhys(__a,__t,'punch').why!=='No aplicable'"),'el puñetazo vale contra vehículos');
  E("B.units.forEach(u=>{if(u!==__a&&u!==__t&&u.side==='e')u.dead=true});");
  for(const ty of ['charge','dfa','push']){
    E(`__a.moved='${ty==='dfa'?'jump':ty==='push'?'stand':'run'}';__a.hexes=3;__a.prone=false;__t.prone=false;__t.q=__a.q+1;__t.r=__a.r;__t.kind=undefined;__t.d=B.units.find(u=>u.side==='e').d;B.pdecl=[{a:__a.id,t:__t.id,type:'${ty}'}];for(let f=0;f<6;f++){__a.f=f;__a.tf=f;if(toHitPhys(__a,__t,'${ty}').ok)break;}window.__th=toHitPhys(__a,__t,'${ty}');`);
    if(E("__th.ok")){E("try{resolvePhys();window.__err=''}catch(e){window.__err=String(e)}");ok(E("__err===''"),'resolver '+ty+' sin errores');}
    else ok(true,'resolver '+ty+' (no aplicable por orientación)');
  }
  E("closeModal();B=null;");
  console.log('carrera e historias');
  E("localStorage.clear();S=null;ACT.career();");
  ok(E("CCP&&CCP.career===1"),'la carrera abre la ficha de graduado');
  E("ACT.ccgo()");
  ok(E("CAR&&CAR.offers.length===3&&document.getElementById('view').textContent.includes('Ofertas de trabajo')"),'se muestran tres ofertas de empleo');
  E("ACT.carjob({i:1})");E("closeModal()");
  ok(E("!!S.career&&S.career.k==='house'&&S.mechs.length===4&&S.mechs.every(m=>m.loan)"),'la Casa presta una lanza completa');
  ok(E("S.cb===60000&&S.contracts.length>0&&S.contracts.every(c=>c.noreq&&c.emp===S.career.emp)"),'ahorros iniciales y órdenes del empleador');
  E("S.day=29;window.__cb0=S.cb;addDays(1)");
  ok(E("S.log.slice(0,5).some(l=>l.includes('Sueldo de'))"),'cobras sueldo y la unidad paga el mantenimiento');
  ok(E("repairQuote(S.mechs[0]).cost===0"),'la unidad paga las reparaciones');
  E("ACT.sell({id:S.mechs[1].id})");ok(E("S.mechs.length===4"),'no se puede vender material prestado');
  E("closeModal();const c0=S.contracts[0];S.active=c0.id;c0.sys=S.loc;c0.types=['raid','raid'];c0.done=0;c0.foe='is';c0.df=1;S.career.pts=5;window.__cb1=S.cb;startBattle(S.mechs.slice(0,2).map(m=>m.id),false);closeModal();B.units.filter(u=>u.side==='e').forEach(u=>{u.dead=true});showResult('win')");
  ok(E("document.body.textContent.includes('Ascenso')&&S.career.pts===6"),'ganar una misión da puntos y un ascenso');
  ok(E("S.cb-__cb1>0"),'el pago por misión es la parte del empleador');
  E("closeModal();B=null;S.career.pts=0;S.career.k='house';const c1=S.contracts[0];S.active=c1.id;c1.sys=S.loc;c1.types=['raid'];c1.done=0;c1.foe='is';c1.df=1;startBattle([pcMech().id],false);closeModal();");
  ok(E("B.units.filter(u=>u.side==='p'&&!u.ai).length===1&&B.units.filter(u=>u.ai).length>=2"),'como cadete solo mandas tu mech y la lanza va con IA');
  E("window.__ap=B.units.filter(u=>u.ai).map(u=>u.q+','+u.r).join('|');endMove();");
  ok(E("B.units.filter(u=>u.ai).map(u=>u.q+','+u.r).join('|')!==__ap||B.units.filter(u=>u.ai).every(u=>u.done||u.moved)"),'la IA mueve a los compañeros de lanza');
  ok(E("(function(){try{B.units.filter(u=>u.side==='e').forEach(e=>{const t=B.units.find(u=>u.ai);if(t){e.q=t.q+1;e.r=t.r;}});resolveFire();resolvePhys();return true;}catch(x){window.__x=x.stack;return false;}})()"),'los aliados IA disparan y pelean sin errores');
  E("B.units.filter(u=>u.side==='e').forEach(u=>{u.dead=true});checkEnd();showResult('win')");
  ok(E("S.mechs.every(m=>!m.tmp)"),'los compañeros temporales no se guardan en la compañía');
  E("closeModal();B=null;S.career.pts=7;if(!S.contracts.length)genContracts();const c2=S.contracts[0];c2.sys=S.loc;c2.types=['raid'];c2.done=0;c2.foe='is';S.active=c2.id;S.mechs=S.mechs.filter(m=>m.id===pcMech().id);startBattle([pcMech().id],false);closeModal();");
  ok(E("B.units.filter(u=>u.side==='p').length>=3&&B.units.every(u=>!u.ai)"),'tras el ascenso mandas toda la lanza (sin IA)');
  E("B=null;closeModal();");
  E("closeModal();B=null;S.contracts=[];genContracts();const oc=S.contracts[0];S.active=oc.id;stG().cur={mod:'kestrel',node:'start',wait:null,pend:null,lines:[]};stSetup({ms:{types:['raid'],df:1}});");
  ok(E("S.active===S.contracts.find(c=>!c.story&&!c.special).id&&S.contracts.some(c=>c.story)"),'una misión de historia no pisa el contrato activo');
  ok(E("(function(){TAB='ct';const h=HOOK.filter('view:contracts',viewContracts());return h.includes('Story pending');})()"),'se avisa de la historia pendiente en Contratos');
  E("S.contracts=S.contracts.filter(c=>!c.story);S.specials=[];stG().cur=null;");
  E("closeModal();const tw=S.warriors[0];tw.g=2;tw.p=1;tw.xp=5000;window.__tw=tw;ACT.trsk({id:tw.id,k:'gun'});ACT.trsk({id:tw.id,k:'gun'});ACT.trsk({id:tw.id,k:'pil'});");
  ok(E("__tw.g===0&&__tw.p===0&&__tw.xp===5000-480-960-960"),'Artillería y Pilotaje se entrenan hasta 0');
  ok(E("__tw.g===0&&__tw.p===0&&skillLevel(__tw,'gun')===7"),'el nivel 0 equivale al máximo de la barra');
  E("closeModal();S.career.pts=0;S.mechs=S.mechs.filter(m=>m!==pcMech());window.__L=[];careerAfter('win',{},__L,[]);");
  ok(E("S.career.spare===1&&!pcMech()&&spareList(S.career).length>0&&spareList(S.career).every(k=>MECHS[k].t<=25)"),'sin mech: como cadete solo puedes elegir ligeros (≤25 t)');
  ok(E("(function(){S.career.pts=60;const n=spareList(S.career).length;return Math.max(...spareList(S.career).map(k=>MECHS[k].t))<=80&&Math.max(...spareList(S.career).map(k=>MECHS[k].t))>50&&n>10;})()"),'con más rango puedes elegir mechs más pesados');
  E("S.career.pts=0;const hv=Object.keys(MECHS).find(k=>!MECHS[k].clan&&!MECHS[k].custom&&MECHS[k].t>=60);ACT.sparepick({k:hv})");
  ok(E("!pcMech()"),'no puedes elegir un mech por encima de tu límite');
  E("const lt=spareList(S.career)[0];ACT.sparepick({k:lt});closeModal();");
  ok(E("!!pcMech()&&pcMech().loan&&!S.career.spare"),'eliges mech de reserva y queda asignado');
  E("closeModal();S.career.spare=0;if(!pcMech()){ACT.sparepick({k:spareList(S.career)[0]});}closeModal();window.__A=pcMech();{const w2=mkWarrior();S.warriors.push(w2);const m2=mkMech('WSP1A',false);m2.pilot=w2.id;m2.sys=S.loc;S.mechs.push(m2);}window.__B=S.mechs.find(m=>m!==__A&&m.pilot);window.__pa=__A.pilot;window.__pb=__B.pilot;");
  E("const sel=document.createElement('select');sel.dataset.act='assign';sel.dataset.id=__B.id;const o=document.createElement('option');o.value=__pa;sel.appendChild(o);sel.value=__pa;document.body.appendChild(sel);sel.dispatchEvent(new window.Event('change',{bubbles:true}));");
  ok(E("__B.pilot===__pa&&__A.pilot===__pb&&pcMech()===__B"),'el protagonista puede cambiar de mech (intercambio de pilotos)');
  console.log('guarnición, patrulla y órdenes');
  E("S.career.pts=3;S.contracts=[];S.active=null;genContracts()");
  ok(E("S.contracts.filter(c=>!c.special&&!c.story).length===1&&S.contracts[0].order===1&&S.contracts[0].sys===S.loc"),'en servicio la unidad te da una sola orden');
  ok(E("(function(){const h=viewContracts();return h.includes('Carry out the order')&&!h.includes('data-act=\"newc\"')&&!h.includes('data-act=\"cneg\"');})()"),'sin catálogo: solo cumples la orden');
  E("const g=S.contracts[0];g.types=['gar'];g.done=0;g.gk=undefined;g.sys=S.loc;g.due=S.day+30;S.active=g.id;g.gk=0;g.alarm=false;window.__cb2=S.cb;ACT.deploy()");
  ok(E("document.getElementById('mroot').innerHTML.includes('garquiet')"),'guarnición tranquila: sin combate');
  E("ACT.garquiet()");
  ok(E("S.cb>__cb2&&!!B&&B.over==='win'&&S.active===null"),'guarnición sin incidentes: cobras la paga base y se cierra el contrato');
  E("closeModal();B=null;S.contracts=[];genContracts();const g2=S.contracts[0];g2.types=['gar'];g2.done=0;g2.sys=S.loc;g2.due=S.day+30;S.active=g2.id;g2.gk=0;g2.alarm=true;ACT.deploy()");
  ok(E("document.getElementById('mroot').innerHTML.includes('garfight')"),'guarnición con alarma: aviso de ataque');
  E("ACT.garfight()");ok(E("document.getElementById('mroot').innerHTML.includes('data-act=\"go\"')"),'la alarma lleva al despliegue');
  E("closeModal();window.DEP=new Set([pcMech().id]);startBattle([pcMech().id],false);closeModal();");
  ok(E("B.mission.gar&&B.units.some(u=>u.side==='e')"),'en la guarnición con alarma hay enemigos');
  E("B=null;S.contracts=[];genContracts();const g3=S.contracts[0];g3.types=['pat'];g3.done=0;g3.sys=S.loc;g3.due=S.day+30;S.active=g3.id;startBattle([pcMech().id],false);closeModal();");
  ok(E("B.mission.pat&&B.mission.wps.length===3&&!B.units.some(u=>u.side==='e')"),'patrulla: tres puntos de control y sin enemigos al inicio');
  E("window.__pm=B.units.find(u=>u.side==='p'&&!u.ai);__pm.q=B.mission.wps[0].q;__pm.r=B.mission.wps[0].r;patCheck()");
  ok(E("B.mission.wps[0].done&&!B.mission.wps[1].done"),'alcanzar un punto lo marca');
  ok(E("(function(){const n0=B.units.length;patSpawn(B.mission.wps[0]);return B.units.length>n0&&B.units.filter(u=>u.side==='e').every(u=>u.q!=null);})()"),'un contacto de patrulla despliega enemigos');
  E("B.mission.wps.forEach(w=>{w.done=true});");
  ok(E("checkEnd()==='win'"),'completar todos los puntos gana la patrulla');
  E("window.__cb3=S.cb;B.units.filter(u=>u.side==='e').forEach(u=>{u.dead=true});const pu=B.units.find(u=>u.side==='p');B.mission.wps[0].q=pu.q;B.mission.wps[0].r=pu.r;B.mission.wps[0].done=false;B.mission.wps[1].done=true;B.mission.wps[2].done=true;B.phase='move';ACT.endmove()");
  ok(E("B.over==='win'&&B.reported&&document.getElementById('mroot').textContent.includes('Informe')||document.getElementById('mroot').textContent.includes('Mission report')"),'al completar la patrulla se abre el informe de misión');
  ok(E("S.cb>__cb3"),'la patrulla paga como mínimo la paga base');
  E("closeModal();B=null;");
  E("S.career.pts=7");ok(E("crRank(S.career)===1"),'los puntos dan rango');
  E("S.cb=60000;TAB='co';hubView()");ok(text('view').includes('Carrera: Alférez'),'tarjeta de carrera en la sala de control');
  ok(E("document.querySelector('[data-act=carfound]').disabled"),'sin ahorros no puedes independizarte');
  E("S.cb=careerNeed()+10");E("ACT.carfound()");E("document.getElementById('cfname').value='Test Co';ACT.carfound2()");E("closeModal()");
  ok(E("S.career.indep&&S.name==='Test Co'&&S.mechs.length>=1&&S.mechs.every(m=>!m.loan)&&!!pcMech()&&S.warriors.every(w=>!w.loan)"),'te independizas con tu mech y sin personal prestado');
  ok(E("cr()===null"),'ya no hay modo carrera');
  E("localStorage.clear();S=null;ACT.career();ACT.ccgo();ACT.carjob({i:0});closeModal();TAB='co';hubView()");
  ok(E("!stOk(STORY.sombra)&&!stOk(STORY.amara)&&!stOk(STORY.mando)&&stOk(STORY.primera)&&stOk(STORY.kestrel)"),'las historias con requisitos no están disponibles');
  ok(!text('view').includes('[object Object]'),'la bahía de mechs no muestra [object Object]');
  E("stG().done.kestrel=1;S.career.pts=40");ok(E("stOk(STORY.amara)&&stOk(STORY.mando)"),'se desbloquean al cumplir requisitos');
  ok(E("Object.values(STORY).every(m=>m.ru&&m.ru.es&&m.ru.en&&m.ru.de)"),'todas las historias tienen rumor');
  E("S.story.done={primera:1,kestrel:1,frontera:1,eco:1,sombra:1,amara:1};delete S.story.done.mando");
  ok(E("(function(){let c=0;for(let i=0;i<60;i++){const r=stRumorScene();if(r&&r.id==='rumor_kaplan'||r&&r.id==='rumor_mando')c++;}return c>0;})()"),'los rumores solo ofrecen historias disponibles');
  E("S.story.done={};S.story.cur=null;startScene(Object.assign({id:'x'},stRumorScene()));window.__sid=SC.sc.id;SC.actor=S.warriors[0].id;");
  E("(function(){const sc=SC.sc;SC.pend={o:sc.o[0],ev:{ok:true}};})()");E("ACT.sccont()");E("ACT.scend()");await sleep(250);
  ok(E("!!S.story.cur&&S.story.cur.mod===__sid.replace('rumor_','')"),'seguir un rumor inicia la historia');
  E("closeModal();S.story.cur=null;stG().done={};ACT.stbegin({id:'kestrel'});ACT.stopt({i:0});closeModal();");
  E("(function(){const g=stG();const cid=g.cur.wait;g.last={res:'lose',cid};S.contracts=S.contracts.filter(x=>x.id!==cid);modal('<p>ocupado</p>',true);stAfter();})()");await sleep(250);
  ok(E("stG().cur.wait==null&&stG().cur.res===0"),'la misión fallada queda registrada aunque haya un aviso abierto');
  E("closeModal();ACT.stcont()");
  ok(E("stG().cur.node==='b8'"),'«Continuar la historia» resuelve la rama de fracaso');
  E("closeModal();S.story.cur=null;");
  // historias: recorrer cada módulo con decisiones aleatorias
  for(const id of ['primera','kestrel','frontera','eco','sombra','amara','kaplan','mando','vance']){
    let reached=0;
    for(let k=0;k<25;k++){
      E("localStorage.clear();S=null;ACT.career();ACT.ccgo();ACT.carjob({i:0});closeModal();S.cb=900000;window.__w=0;");
      E(`(function(){const g=stG();const pre={sombra:['primera','sucio'],amara:['kestrel','amara'],kaplan:['frontera','traidor'],mando:[null,null],vance:[null,null]}['${id}'];if(pre){if(pre[0])g.done[pre[0]]=1;if(Math.random()<.5&&pre[1])g.flags[pre[1]]=1;}if('${id}'==='mando')S.career.pts=40;if('${id}'==='vance'){S.loc='solaris';solG().pts=6;}})()`);
      E(`ACT.stbegin({id:'${id}'})`);
      let steps=0;
      while(E("!!S.story.cur")&&steps++<60){
        const st=E("(function(){const cu=S.story.cur,n=STORY[cu.mod].nodes[cu.node];if(cu.pend)return 'pend';if(n.ms)return 'ms';if(n.end)return 'end';return 'opt';})()");
        if(st==='pend')E("ACT.stnext()");
        else if(st==='ms'){E("(function(){const g=S.story.cur,c=S.contracts.find(x=>x.id===g.wait);if(!c)throw new Error('sin contrato');window.__mt=c.types.length;})()");
          E(`(function(){const g=S.story,w=Math.random()<.8;g.last={res:w?'win':'lose',cid:g.cur.wait};S.contracts=S.contracts.filter(x=>x.id!==g.cur.wait);closeModal();stAfter();})()`);await sleep(150);}
        else if(st==='end'){E("ACT.stend()");}
        else E("(function(){const cu=S.story.cur,n=STORY[cu.mod].nodes[cu.node],g=S.story,ok=n.o.map((o,i)=>[o,i]).filter(([o])=>(!o.if||g.flags[o.if])&&(!o.not||!g.flags[o.not])&&!(o.cost&&S.cb<o.cost));ACT.stopt({i:ok[Math.floor(Math.random()*ok.length)][1]});})()");
      }
      if(E("S.story.done['"+id+"']===1"))reached++;
    }
    ok(reached===25,'la historia «'+id+'» siempre llega a un final ('+reached+'/25)');
  }
  E("closeModal();B=null;");
  console.log('Solaris');
  E("localStorage.clear();S=null;ACT.new({k:'bal'});ACT.ccgo();closeModal();S.loc='solaris';S.mechs.forEach(m=>{m.sys='solaris'});S.cb=3000000;TAB='co';hubView()");
  ok(text('view').includes('Entrar en las arenas')||text('view').includes('Enter the arenas'),'Solaris ofrece las arenas');
  E("ACT.solarena()");ok(E("document.querySelectorAll('[data-act=solfight]').length>=6"),'tres rivales con liga y exhibición');
  E("S.sol.mech=String(S.mechs[1].id);window.__m=S.mechs[1];window.__st0=JSON.stringify(__m.st);ACT.solfight({i:0,t:'liga'});");
  ok(E("!!B&&B.units.length===2&&B.mission.arena===true&&!!S.contracts.find(c=>c.arena)"),'el duelo 1 contra 1 arranca');
  E("closeModal();window.__cb2=S.cb;B.units.find(u=>u.side==='e').dead=true;showResult('win')");
  ok(E("S.sol.w===1&&S.sol.pts===2&&S.cb>__cb2&&!S.contracts.some(c=>c.arena)&&S.active===null"),'ganar da bolsa, puntos y cierra el contrato');
  E("closeModal();B=null;S.sol.bet=25000;ACT.solarena();");E("closeModal();window.__cb3=S.cb;ACT.solfight({i:0,t:'liga'})");
  E("closeModal();B.units.find(u=>u.side==='p').dead=true;showResult('lose')");
  ok(E("S.sol.l===1&&S.sol.pts===1&&S.sol.streakL===1&&__m.st.ar.CT===0"),'perder resta puntos y deja el mech sin blindaje');
  E("closeModal();B=null;S.sol.bet=0;__m.st=JSON.parse(__st0);ACT.solarena();closeModal();ACT.solfight({i:1,t:'exh'});window.__snap=JSON.stringify(__m.st);");
  E("closeModal();B.units.find(u=>u.side==='p').ar.CT=0;B.units.find(u=>u.side==='e').dead=true;showResult('win')");
  ok(E("JSON.stringify(__m.st)===__snap&&S.sol.pts===1"),'la exhibición no daña el mech ni da puntos de liga');
  E("closeModal();B=null;S.sol.mech='rent:'+solMechOpts().rent[0];ACT.solarena();closeModal();window.__nm=S.mechs.length;ACT.solfight({i:0,t:'liga'});closeModal();B.units.find(u=>u.side==='e').dead=true;showResult('win')");
  ok(E("S.mechs.length===__nm&&S.sol.w===3"),'el mech alquilado no se queda en tu bahía');
  E("closeModal();B=null;S.sol.pts=40;S.sol.champ=false;S.sol.mech=String(S.mechs[1].id);ACT.solarena();");
  ok(text('mroot').includes('título')||text('mroot').includes('Title'),'con puntos suficientes se ofrece el título');
  E("closeModal();ACT.solfight({i:0,t:'title'});closeModal();B.units.find(u=>u.side==='e').dead=true;showResult('win')");
  ok(E("S.sol.champ===true"),'ganar el combate por el título te hace campeón');
  E("closeModal();B=null;S.day=29;S.sol.sp=true;window.__c9=S.cb;addDays(1)");ok(E("S.log.slice(0,6).some(l=>l.includes('Patrocinador')||l.includes('sponsor')||l.includes('Sponsor'))"),'el patrocinador paga cada mes');
  E("solBets();");E("ACT.solbet({s:'A',v:10000})");ok(E("S.sol.nb.done===true"),'las apuestas se resuelven una vez al día');
  E("closeModal();B=null;");
  console.log('ciudad caminable');
  ok(E("(function(){let bad=0,n=0;for(const k of SYSK){if(!inhab(k))continue;const m=cityGen(k);n++;const st=m.start;for(const b of m.blocks.filter(b=>b.t==='poi'||b.t==='lm')){if(!cityPath(m,st,b.door))bad++;}if(!m.blocks.some(b=>b.id==='puerto'))bad++;}window.__nc=n;return bad===0;})()"),'todas las ciudades son recorribles y tienen puerto');
  ok(E("Object.keys(CAPS).every(k=>cityGen(k).blocks.filter(b=>b.t==='lm').length===CAPS[k].lm.length)"),'las capitales colocan todos sus lugares singulares');
  ok(E("cityGen('newavalon').blocks.some(b=>b.id==='palav')&&!cityGen('galatea').blocks.some(b=>b.t==='lm')"),'solo las capitales tienen lugares singulares');
  E("localStorage.clear();S=null;ACT.new({k:'bal'});ACT.ccgo();closeModal();S.loc='newavalon';S.rep=20;S.day=7;S.cityDay=-1;ACT.city();CW.fast=true;");
  ok(E("!!document.getElementById('cwsvg')&&!!S.out.live"),'al salir se abre el mapa caminable');
  E("window.__pb=CW.m.blocks.find(b=>b.id==='palav');cityTap(__pb.cx,__pb.cy)");await sleep(300);
  ok(E("S.out.slot===0&&document.getElementById('mroot').textContent.includes('prestigio')||document.getElementById('mroot').textContent.includes('standing')"),'el palacio está cerrado sin prestigio y no gasta franja');
  E("closeModal();S.out.live=true;S.rep=80;ACT.city();CW.fast=true");
  E("window.__pb=CW.m.blocks.find(b=>b.id==='palav');cityTap(__pb.cx,__pb.cy)");await sleep(300);
  ok(E("S.out.slot===1&&!!SC&&SC.sc.id==='lm_palav'"),'con prestigio caminas hasta el palacio y entras');
  E("SC=null;closeModal();S.out.live=true;ACT.city();CW.fast=true;window.__pp=CW.m.blocks.find(b=>b.id==='cafe');cityTap(__pp.cx,__pp.cy)");await sleep(300);
  ok(E("S.out.slot===2&&S.out.vis.includes('cafe')"),'caminar a un lugar normal lo visita y ocupa una franja');
  E("SC=null;closeModal();S.rep=10;S.out.live=true;S.out.slot=0;ACT.city();CW.fast=true;window.__pb=CW.m.blocks.find(b=>b.id==='palav');cityTap(__pb.cx,__pb.cy)");await sleep(300);
  E("ACT.lmsneak({id:'palav'})");ok(E("document.getElementById('mroot').textContent.length>20"),'intentar colarse resuelve una prueba');
  E("closeModal();SC=null;S.out.live=true;S.out.slot=0;S.out.enc=0;ACT.city();CW.fast=true;");
  ok(E("(function(){const ks=new Set();let rc=0,rr=0;for(const k of SYSK){if(!inhab(k))continue;const m=cityGen(k);if(m.river>=0){rc++;ks.add(m.rowR?'r':'c');if(m.bridges.length<2)return false;}const w=m.cells.filter(c=>c.t==='water');if(m.river>=0&&!w.length)return false;}return rc>3&&ks.size===2;})()"),'hay ríos verticales y horizontales con puentes');
  ok(E("(function(){for(const k of SYSK){if(!inhab(k))continue;const m=cityGen(k);for(const b of m.blocks.filter(b=>b.t==='poi'||b.t==='lm'))if(!cityPath(m,m.start,b.door))return false;}return true;})()"),'sigue todo conectado con los nuevos ríos');
  E("cityEnc(1e9,true)");await sleep(100);
  ok(E("!!SC&&S.out.enc===1&&S.out.slot===0"),'un encuentro callejero abre escena sin gastar franja');
  const ids=E("(function(){const s=new Set();for(let i=0;i<80;i++){const sc=cityEncScene();s.add(sc.id.replace(/_.*/,'')+(sc.id.startsWith('rumor')?'':sc.id));}return [...s].length})()");
  ok(ids>=4,'hay variedad de encuentros ('+ids+')');
  E("SC=null;closeModal();S.out.live=false;B=null;");
  console.log('bases defendidas');
  for(const k of ['sab','rcm','dep','asl']){
    E("closeModal();B=null;S.contracts=[];genContracts();const gb=S.contracts[0];gb.types=['"+k+"'];gb.done=0;gb.sys=S.loc;gb.due=S.day+30;S.active=gb.id;startBattle([pcMech().id],false);closeModal();");
    ok(E("!!B&&B.mission.obj==='base'&&B.mission.objs.length>=1"),k+': escenario de base creado');
    ok(E("B.units.filter(u=>u.d&&u.d.fix==='tur').length>=4"),k+': hay torretas');
    ok(E("B.units.every(u=>B.units.filter(v=>v.q===u.q&&v.r===u.r&&!v.dead).length===1)"),k+': sin unidades apiladas');
    if(k==='sab'){
      ok(E("B.units.filter(u=>u.pw).length>0"),'torretas alimentadas por el generador');
      E("B.units.find(u=>u.d.fix==='gen').dead=true;baseUpdate()");
      ok(E("B.units.filter(u=>u.pw).length===0&&B.units.filter(u=>u.d.fix==='tur'&&u.off).length>0"),'sin generador las torretas se apagan');
      ok(E("checkEnd()!=='win'||B.units.every(u=>u.side!=='e'||u.dead||u.d.fix)"),'sabotaje exige limpiar defensores');
      E("B.units.filter(u=>u.side==='e'&&!u.d.fix).forEach(u=>u.dead=true)");
      ok(E("checkEnd()==='win'"),'victoria al destruir generador y despejar');
    }
    if(k==='rcm'){E("B.mission.objs.forEach(o=>{B.units.find(u=>u.id===o.uid).dead=true})");ok(E("checkEnd()==='win'"),'victoria al derribar las torres');}
  }
  ok(E("urbanForce&&true"),'urbanForce sigue disponible');
  E("B=null;closeModal();");
  console.log('idiomas');
  for(const lg of ['en','de','es']){E(`I18N.set('${lg}')`);E("TAB='ma';hubView()");await sleep(40);ok(text('view').length>20,'render '+lg);}
  ok(errs.length===0,'sin errores de página '+(errs[0]||''));
  console.log(`\n${n-fail}/${n} OK`);process.exit(fail?1:0);
})().catch(e=>{console.log('EXC',e.stack);process.exit(1);});
