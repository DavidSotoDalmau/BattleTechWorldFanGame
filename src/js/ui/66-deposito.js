/* ================= Depósitos perdidos de la Liga Estelar =================
   Un rumor abre una cadena de pistas de sistema en sistema. Al final, o el depósito es real (cañón con defensas automáticas,
   puerta blindada que se abre con una tirada de Técnico o a fuerza bruta, refuerzos mientras se fuerza) o el rumor era falso. */
(()=>{
  const F=n=>({F:n,L:n,R:n,B:n,T:n}),IS=n=>({F:n,L:n,R:n,B:n,T:n});
  Object.assign(VEHS,{
    TAC20:{n:'Torreta AC/20',v:'Emplazamiento fijo',t:30,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(40),is:IS(7),wp:[['AC20','T'],['MG','T']],am:[['AC20','T',3],['MG','T',2]],c:0},
    THVY:{n:'Cañón pesado SLDF',v:'Emplazamiento fijo',t:40,mv:'tu',fix:'tur',w:0,hs:0,j:0,ar:F(48),is:IS(8),wp:[['PPC','T'],['PPC','T'],['LL','T']],am:[],c:0},
    VDR:{n:'Puerta del depósito',v:'Compuerta blindada',t:100,mv:'tu',fix:'door',w:0,hs:0,j:0,ar:{F:1000,L:0,R:0,B:0},is:{F:200,L:0,R:0,B:0},wp:[],am:[],c:0},
    SDRN:{n:'Dron centinela SLDF',v:'Aerodeslizador autónomo',t:30,mv:'hv',fix:'auto',w:8,hs:0,j:0,ar:{F:20,L:14,R:14,B:10,T:12},is:{F:3,L:3,R:3,B:3,T:3},wp:[['ML','T'],['ML','T'],['MG','F']],am:[['MG','F',2]],c:0},
    STNK:{n:'Autómata de combate SLDF',v:'Tanque autónomo',t:60,mv:'tr',fix:'auto',w:4,hs:0,j:0,ar:{F:44,L:34,R:34,B:24,T:30},is:{F:6,L:6,R:6,B:6,T:6},wp:[['LL','T'],['SRM6','T'],['MG','F']],am:[['SRM6','T',3],['MG','F',2]],c:0},
    SHVY:{n:'Autómata pesado SLDF',v:'Tanque autónomo pesado',t:80,mv:'tr',fix:'auto',w:3,hs:0,j:0,ar:{F:60,L:46,R:46,B:32,T:40},is:{F:8,L:8,R:8,B:8,T:8},wp:[['PPC','T'],['AC10','T'],['SRM6','F']],am:[['AC10','T',3],['SRM6','F',3]],c:0}});
  MTYPES.push({id:'sld',n:'Depósito de la Liga Estelar',obj:'cache',big:1,turns:40,req:()=>false,d:'Cañón con defensas automáticas y una puerta blindada: ábrela con la pericia de tus pilotos o a fuerza bruta y llega hasta ella.'});
})();
/* --------- cadena de pistas --------- */
const cacheOn=()=>!!(S.cache&&!S.cache.done);
const cacheName=k=>SYS[k]?SYS[k].n:k;
const cacheLy=(a,b)=>Math.round(hyp(a,b));
const CHINT=[
  [L3('Un archivista borracho jura que los registros de la Liga Estelar mencionan un almacén sellado cerca de {s}.','A drunk archivist swears the Star League records mention a sealed depot near {s}.','Ein betrunkener Archivar schwört, Sternenbund-Akten erwähnten ein versiegeltes Depot nahe {s}.')],
  [L3('Un piloto veterano se acuerda de una balizas SLDF que apuntaban hacia {s}.','A veteran pilot recalls SLDF beacons pointing toward {s}.','Ein Veteran erinnert sich an SLDF-Baken, die Richtung {s} zeigten.')],
  [L3('En un manifiesto de carga carcomido aparece {s} como destino de convoyes que nunca regresaron.','A decayed cargo manifest lists {s} as the destination of convoys that never returned.','Auf einem vergilbten Frachtmanifest steht {s} als Ziel von Konvois, die nie zurückkehrten.')],
  [L3('Un chatarrero te vende unas coordenadas a medio borrar: llevan a {s}.','A scrapper sells you half-erased coordinates: they lead to {s}.','Ein Schrotthändler verkauft dir halb gelöschte Koordinaten: sie führen nach {s}.')]];
function cacheStart(lines){
  if(cacheOn())return false;
  const n=2+rnd(3),used=new Set([S.loc]),chain=[];let cur=S.loc;
  for(let i=0;i<n;i++){
    const mx=i?170:260,c=SYSK.filter(k=>inhab(k)&&!used.has(k)&&hyp(cur,k)>=25&&hyp(cur,k)<=mx);
    if(!c.length)break;const k=pick(c);chain.push(k);used.add(k);cur=k;}
  if(chain.length<2)return false;
  S.cache={id:newId(),chain,step:0,real:Math.random()<.65,site:false,done:false,tries:0,df:Math.min(3,rnd(3)+(chain.length>=4?1:0))};
  const t=LT(pick(CHINT)[0]).replace('{s}',`<b>${esc(cacheName(chain[0]))}</b>`);
  const msg=`<b>${TX('Rumores sobre un depósito de la Liga Estelar','Rumours of a Star League cache','Gerüchte über ein Sternenbund-Depot')}.</b> ${t}`;
  if(lines)lines.push(msg);jlog(TX('Rumor: depósito de la Liga Estelar. Primera pista: ','Rumour: Star League cache. First lead: ','Gerücht: Sternenbund-Depot. Erste Spur: ')+cacheName(chain[0])+'.');
  return true;
}
const cacheRumor=lines=>cacheStart(lines);
function cacheInvestigate(){
  const k=S.cache;if(!cacheOn()||S.loc!==k.chain[k.step]||k.site)return;
  const t=skillTest('cal',1);if(!t){toast(TX('Necesitas a alguien sano que haga las preguntas.','You need someone fit to ask around.','Du brauchst jemanden, der nachfragt.'));return;}
  S.cb=Math.max(0,S.cb-5000);addDays(1);const lines=[testLine(t)];
  if(t.ok){
    k.tries=0;
    if(k.step===k.chain.length-1){
      if(k.real){k.site=true;lines.push(`<span class="ok">${TX('Lo encuentras: un cañón sellado a unas horas de aquí. Las defensas automáticas siguen activas tras siglos de abandono.','You find it: a sealed canyon a few hours away. The automatic defences are still running after centuries.','Du findest es: eine versiegelte Schlucht in einigen Stunden Entfernung. Die automatischen Verteidigungen laufen noch.')}</span>`);jlog(TX('Localizas un depósito de la Liga Estelar en ','You locate a Star League cache on ','Du ortest ein Sternenbund-Depot auf ')+cacheName(S.loc)+'.');}
      else{k.done=true;const c=20000+rnd(60000);S.cb+=c;lines.push(`<span class="bad">${TX('Tras días recorriendo cañones y archivos, la conclusión es clara: no hay nada. El rumor era falso. Un coleccionista te paga '+fmt(c)+' C por los mapas que dibujaste.','After days combing canyons and archives the conclusion is clear: there is nothing. The rumour was false. A collector pays '+fmt(c)+' C for the maps you drew.','Nach Tagen ist klar: da ist nichts. Das Gerücht war falsch. Ein Sammler zahlt '+fmt(c)+' C für deine Karten.')}</span>`);jlog(TX('El rumor del depósito resultó falso.','The cache rumour was false.','Das Depotgerücht war falsch.'));}
    }else{k.step++;lines.push(`<span class="ok">${LT(pick(CHINT)[0]).replace('{s}','<b>'+esc(cacheName(k.chain[k.step]))+'</b>')}</span> (${cacheLy(S.loc,k.chain[k.step])} ${TX('años luz','light-years','Lichtjahre')})`);}
  }else{
    k.tries++;lines.push(TX('Nadie sabe nada o prefieren no hablar. Pagas 5.000 C en sobornos.','Nobody knows anything, or they would rather not talk. You pay 5,000 C in bribes.','Niemand weiß etwas. Du zahlst 5.000 C Bestechung.'));
    if(k.tries>=4){k.done=true;lines.push(`<span class="bad">${TX('La pista se enfría: ya nadie quiere hablar de ello.','The lead goes cold: nobody will talk about it any more.','Die Spur erkaltet.')}</span>`);}}
  save();topBar();modal(`<h3>${TX('Rumores del depósito','Cache rumours','Depotgerüchte')}</h3><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">${TX('Seguir','Continue','Weiter')}</button></div>`,true);
}
function cacheCard(){
  if(!S.cache||S.cache.done)return '';
  const k=S.cache,here=S.loc===k.chain[k.step],cur=k.chain[k.step];
  const list=k.chain.slice(0,k.step+1).map((s,i)=>`<span class="chip ${i===k.step?'warn':''}">${esc(cacheName(s))}</span>`).join(' → ');
  let act='';
  if(k.site&&here)act=`<button class="btn pri" data-act="cchexp">${TX('Explorar el depósito','Explore the cache','Das Depot erkunden')}</button>`;
  else if(here)act=`<button class="btn pri" data-act="cchinv">${TX('Hacer preguntas aquí (1 día, 5.000 C)','Ask around here (1 day, 5,000 C)','Hier nachfragen (1 Tag, 5.000 C)')}</button>`;
  return `<div class="card"><div class="rowh"><h3>★ ${TX('Rumores sobre un depósito de la Liga Estelar','Rumours of a Star League cache','Gerüchte über ein Sternenbund-Depot')}</h3><span class="chip">${TX('Pista','Lead','Spur')} ${k.step+1}/${k.chain.length}</span></div>
  <div class="sub">${list}</div><div class="sub">${k.site?TX('El depósito está en','The cache is on','Das Depot liegt auf')+' <b>'+esc(cacheName(cur))+'</b>.':TX('Siguiente sistema','Next system','Nächstes System')+': <b>'+esc(cacheName(cur))+'</b> · '+cacheLy(S.loc,cur)+' '+TX('años luz','light-years','Lichtjahre')+(here?' · '+TX('estás aquí','you are here','du bist hier'):'')}</div>${act?`<div class="btns">${act}</div>`:''}</div>`;
}
HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+cacheCard()));
/* --------- mapa: cañón con una puerta blindada al fondo --------- */
function genCanyon(W=17,H=33){
  const M={W,H,t:{},bd:{},biome:'alt',cor:{}};
  for(let x=0;x<W;x++)for(let y=0;y<H;y++){const h=fromOff(x,y);M.t[hk(h.q,h.r)]='mt';}
  let cx=Math.floor(W/2),spawn=[];
  for(let y=H-1;y>=1;y--){
    const wide=y>=H-5||y<=7||Math.abs(y-12)<=2||Math.abs(y-21)<=2,hw=wide?3:2;
    if(y<H-5&&y>8&&Math.random()<.55)cx+=Math.random()<.5?-1:1;cx=clamp(cx,hw+1,W-hw-2);
    for(let dx=-hw;dx<=hw;dx++){const h=fromOff(cx+dx,y),k=hk(h.q,h.r),r=Math.random(),safe=y>=H-4||y<=4;
      M.t[k]=!safe&&r<.07?'ro':!safe&&r<.12?'hl':!safe&&r<.16?'lw':'c';M.cor[k]=1;if(y>=H-4&&Math.abs(dx)<=2)spawn.push({q:h.q,r:h.r,x:cx+dx,y});}}
  const dh=fromOff(cx,1);M.t[hk(dh.q,dh.r)]='c';M.door={q:dh.q,r:dh.r};
  M.spawn=spawn.sort((a,b)=>b.y-a.y||Math.abs(a.x-Math.floor(W/2))-Math.abs(b.x-Math.floor(W/2)));
  return M;
}
{const _gm=genMap;genMap=function(W,H,bio){return window.CANY?genCanyon():_gm(W,H,bio);};}
/* --------- batalla --------- */
/* termina la batalla y muestra el resultado (sin informe de dados pendiente nadie más lo abriría) */
function cacheEnd(res){endBattle(res);if(B&&!B.reported&&B.over){B.reported=true;showResult(B.over);}}
const cdoor=()=>B.units.find(u=>u.d&&u.d.fix==='door');
const cdoorHp=d=>d?d.ar.F+d.is.F:0;
function cacheSetup(){
  const M=B.map,mt=B.mission,c=S.contracts.find(x=>x.id===mt.contract),df=c.df;let uid=B.uid;
  B.units=B.units.filter(u=>u.side==='p');
  B.units.forEach((u,i)=>{const s=M.spawn[i%M.spawn.length];u.q=s.q;u.r=s.r;u.f=0;});
  const crew=()=>({name:TX('Sistema autónomo','Automatic system','Autosystem'),g:clamp(4-Math.floor(df/2)+rnd(2),2,6),p:5,w:0});
  const mechs=B.units.filter(u=>u.side==='p'&&!u.kind);
  const dpt=mechs.reduce((a,u)=>a+u.d.wp.reduce((s,[k])=>s+expDmg(k,.5,u),0),0),hp=clamp(Math.round(dpt*10),500,2800);
  const dr=mkVeh(++uid,'e','VDR',crew());dr.q=M.door.q;dr.r=M.door.r;dr.f=3;dr.ar={F:Math.round(hp*.8),L:0,R:0,B:0};dr.is={F:Math.round(hp*.2),L:0,R:0,B:0};dr.fresh={ar:{...dr.ar},is:{...dr.is}};dr.obj=true;B.units.push(dr);
  const nT=8+2*df,pool=['TMG','TAC5','TSRM','TLL','TLRM','TPPC','TAC20','THVY'].slice(0,df>=2?8:df>=1?7:6),heavy=['TPPC','TAC20','THVY'];
  const cand=[];for(let x=0;x<M.W;x++)for(let y=3;y<M.H-13;y++){const h=fromOff(x,y),k=hk(h.q,h.r);if(M.t[k]==='mt'&&!M.cor[k]&&DIRS.some(d=>M.cor[hk(h.q+d[0],h.r+d[1])]))cand.push(h);}
  cand.sort(()=>Math.random()-.5);const got=[];
  for(const sp of [3,2,1]){for(const h of cand){if(got.length>=nT)break;if(got.includes(h)||got.some(g=>hdist(g,h)<sp)||hdist(h,M.door)<2)continue;got.push(h);}}
  got.forEach((h,i)=>{const key=i<3?pick(heavy):pick(pool),u=mkVeh(++uid,'e',key,crew());u.q=h.q;u.r=h.r;u.f=3;u.off=false;B.units.push(u);});
  B.uid=uid;mt.cch=1;mt.door={q:M.door.q,r:M.door.r};mt.cs={alarm:false,cd:1,spawned:0,hp0:cdoorHp(dr),df,hpMax:cdoorHp(dr)};mt.open=false;
  B.log=[];B.ev=[];
  blog(`<b>${TX('Depósito de la Liga Estelar','Star League cache','Sternenbund-Depot')}:</b> ${TX('un cañón estrecho de paredes inaccesibles conduce a una compuerta blindada (★). '+got.length+' emplazamientos automáticos baten el desfiladero: una lanza pequeña no sobrevivirá si se queda a campo abierto.','a narrow canyon with sheer walls leads to an armoured vault door (★). '+got.length+' automatic emplacements cover the gorge: a small lance will not survive in the open.','Eine enge Schlucht mit Steilwänden führt zu einem gepanzerten Tor (★). '+got.length+' automatische Stellungen decken die Schlucht.')}`);
  blog(TX('Puedes abrir la puerta con una tirada de Técnico del piloto de un mech pegado a ella (si falla, salta la alarma) o a fuerza bruta: su blindaje aguanta unos 10 turnos de fuego de tu lanza y, mientras la fuerzas, llegarán defensas automáticas. Con la puerta abierta, lleva un mech junto a ella para entrar.','Open the door with a Technician roll from the pilot of a mech standing next to it (failure sets off the alarm) or by brute force: its armour withstands about 10 turns of your lance\'s fire, and automatic defenders arrive while you work. With the door open, move a mech next to it to get in.','Öffne das Tor mit einer Technikerprobe oder mit roher Gewalt: seine Panzerung hält etwa 10 Runden Feuer aus, währenddessen treffen automatische Verteidiger ein.'));
  updUI&&updUI();
}
{const _sb=startBattle;startBattle=function(ids,quick){const r=_sb(ids,quick);if(B&&B.mission&&B.mission.obj==='cache'&&!B.mission.cs){cacheSetup();if(typeof fitView==='function'&&B.cw)try{fitView();}catch(e){}}return r;};}
function cacheAlarm(why){const s=B.mission.cs;if(s.alarm)return;s.alarm=true;s.cd=1;blog(`<b class="bad">${TX('¡ALARMA! '+why+' Los sistemas de defensa envían refuerzos automáticos.','ALARM! '+why+' The defence systems send automatic reinforcements.','ALARM! '+why+' Die Verteidigung schickt automatische Verstärkung.')}</b>`);}
function cacheTick(){
  const m=B.mission,s=m.cs,d=cdoor();if(!s||m.open)return;
  if(d&&!d.dead&&!s.alarm&&cdoorHp(d)<s.hp0)cacheAlarm(TX('Alguien fuerza la compuerta.','Someone is forcing the door.','Jemand bricht das Tor auf.'));
  if(!s.alarm||!d||d.dead)return;
  if(--s.cd>0)return;s.cd=2;
  const alive=B.units.filter(u=>u.side==='e'&&isAlive(u)&&u.d.fix==='auto').length,cap=5+s.df*2,tot=8+s.df*4;
  if(alive>=cap||s.spawned>=tot)return;
  const n=Math.min(cap-alive,tot-s.spawned,1+rnd(2)+(s.df>=2?1:0)),keys=['SDRN','SDRN','STNK'].concat(s.df>=1?['STNK']:[]).concat(s.df>=2?['SHVY']:[]).concat(s.df>=3?['SHVY']:[]);
  const cells=[];for(const k in B.map.cor){const [q,r]=k.split(',').map(Number),dd=hdist({q,r},m.door);if(dd>=3&&dd<=7&&!B.units.some(u=>!u.dead&&u.q===q&&u.r===r))cells.push({q,r});}
  cells.sort(()=>Math.random()-.5);let uid=B.uid,made=0;
  for(let i=0;i<n&&cells.length;i++){const h=cells.pop(),u=mkVeh(++uid,'e',pick(keys),{name:TX('Sistema autónomo','Automatic system','Autosystem'),g:clamp(4-Math.floor(s.df/2)+rnd(2),2,6),p:5,w:0});u.q=h.q;u.r=h.r;u.f=3;B.units.push(u);made++;s.spawned++;}
  B.uid=uid;if(made)blog(`<b class="bad">${TX('Llegan '+made+' unidad(es) de defensa automática junto a la puerta.',made+' automatic defence unit(s) arrive near the door.',made+' automatische Verteidiger erreichen das Tor.')}</b>`);
}
{const _nt=newTurn;newTurn=function(){const m=B&&B.mission;if(m&&m.cs&&!B.over)cacheTick();_nt();if(m&&m.cs&&!m.open){const d=cdoor();if(d&&!d.dead&&B.turn>1)blog(`<i>${TX('Puerta','Door','Tor')}: ${Math.round(100*cdoorHp(d)/m.cs.hpMax)} %${m.cs.alarm?' · ⚠':''}</i>`);}};}
/* la puerta recibe todo el daño en una sola reserva (blindaje + estructura) */
{const _vh=vehHit;vehHit=function(t,side,dmg){
  if(!(t.d&&t.d.fix==='door'))return _vh(t,side,dmg);
  const roll=r2(),dice=LD.slice(),a0=t.ar.F;t.dmgPhase+=dmg;
  const ab=Math.min(a0,dmg);t.ar.F-=ab;const rem=dmg-ab;if(rem>0)t.is.F=Math.max(0,t.is.F-rem);
  evt({k:'vloc',side,dice,roll,loc:'F',star:false,dmg,u:t.d.n,us:t.side,note:`blindaje ${a0}→${t.ar.F}`+(rem>0?` · estructura → ${t.is.F}`:''),crit:null,mot:null});
  if(t.is.F<=0){t.dead=true;blog(`<b class="ok">${TX('¡La compuerta del depósito cede!','The vault door gives way!','Das Tor gibt nach!')}</b> ${TX('Lleva un mech junto a ella para entrar.','Move a mech next to it to go in.','Bringe einen Mech daneben, um einzutreten.')}`);if(B&&B.mission)B.mission.open=true;return 'F';}
  return 'F';};}
{const _ce=checkEnd;checkEnd=function(){
  const m=B&&B.mission;if(!m||!m.cs)return _ce();
  const d=cdoor();if(d&&d.dead&&!m.open){m.open=true;}
  if(m.open&&B.units.some(u=>u.side==='p'&&!u.kind&&isAlive(u)&&hdist(u,m.door)<=1))return 'win';
  const r=_ce();return r==='win'?null:r;};}
{const _u=updUI;updUI=function(){_u();
  const m=B&&B.mission;if(!m||!m.cs)return;
  /* la victoria se comprueba también al mover o al romper la puerta, no solo al final de la fase: si la puerta está abierta y hay un mech junto a ella, termina la misión */
  if(B.phase!=='over'&&!m.winning){let r=null;try{r=checkEnd();}catch(e){}if(r==='win'){m.winning=true;setTimeout(()=>{if(B&&B.mission===m&&B.phase!=='over')cacheEnd('win');},60);}}
  const d=cdoor(),e=$('#h2');if(e&&B.phase!=='over')e.textContent+=m.open?' · 🚪 '+TX('abierta','open','offen'):d?` · 🚪 ${Math.round(100*cdoorHp(d)/m.cs.hpMax)} %`:'';
  const ui=B.ui,sel=ui.sel?U(ui.sel):null,sh=$('#sheet');
  if(sh&&B.phase==='move'&&!m.open&&d&&!d.dead&&sel&&!sel.kind&&isAlive(sel)&&canAct(sel)&&hdist(sel,m.door)<=1&&sel.pilot){
    const c=rpgCheck(sel.pilot,'tec',1);
    sh.insertAdjacentHTML('afterbegin',`<div class="card"><button class="btn pri" data-act="cchpick" ${sel.done?'disabled':''}>🔧 ${TX('Forzar la cerradura (Técnico)','Pick the lock (Technician)','Schloss knacken (Techniker)')}</button><div class="sub">${esc(sel.pilot.name)}: ${TX('necesita','needs','braucht')} ${c.need}+ (${Math.round(c.p*100)} %). ${TX('Si falla, salta la alarma.','On a failure the alarm goes off.','Bei Misserfolg wird Alarm ausgelöst.')}</div></div>`);}
};}
Object.assign(ACT,{
  cchinv(){closeModal();cacheInvestigate();},
  cchpick(){
    const m=B&&B.mission,sel=B&&B.ui.sel?U(B.ui.sel):null;if(!m||!m.cs||m.open||!sel||sel.kind||!sel.pilot||sel.done||hdist(sel,m.door)>1)return;
    const c=rpgCheck(sel.pilot,'tec',1),r=rpgRoll(sel.pilot,c);sel.done=true;sel.mpLeft=0;
    blog(testLine({w:sel.pilot,sk:'tec',r,ok:r.ok}));
    if(r.ok){sel.pilot.xp=(sel.pilot.xp||0)+3;m.open=true;const d=cdoor();if(d){B.units=B.units.filter(x=>x!==d);}blog(`<b class="ok">${TX('¡Clic! La cerradura cede y la compuerta se abre.','Click! The lock gives and the door opens.','Klick! Das Schloss gibt nach, das Tor öffnet sich.')}</b>`);}
    else{blog(`<b class="bad">${TX('La cerradura se bloquea.','The lock jams.','Das Schloss klemmt.')}</b>`);cacheAlarm(TX('El intento de apertura dispara la seguridad.','The attempt trips the security system.','Der Versuch löst die Sicherung aus.'));}
    const res=checkEnd();if(res){cacheEnd(res);return;}
    updUI();draw();},
  cchexp(){
    const k=S.cache;if(!cacheOn()||!k.site||S.loc!==k.chain[k.step])return;
    if(S.active)return toast(TX('Termina o rescinde antes tu contrato activo.','Finish or cancel your active contract first.','Beende oder kündige zuerst deinen aktiven Vertrag.'));
    const ready=S.mechs.filter(m=>m.pilot&&m.sys===S.loc&&!m.wreck);if(!ready.length)return toast(TX('Necesitas mechs con piloto en este sistema.','You need piloted mechs in this system.','Du brauchst Mechs mit Piloten hier.'));
    const pm=pcMech();if(!pm||!ready.includes(pm))return toast(TX('Tu mech de comandante debe estar aquí y listo.','Your commander mech must be here and ready.','Dein Kommandanten-Mech muss hier bereit sein.'));
    const o=[pm,...ready.filter(m=>m!==pm)];window.DEP=new Set(o.slice(0,4).map(m=>m.id));window.CCH=true;deployModal();},
  cchno(){window.CCH=false;closeModal();},
  cchgo(){
    const k=S.cache;if(!DEP.size||!cacheOn())return;
    const c={id:newId(),sys:S.loc,emp:TX('Depósito de la Liga Estelar','Star League cache','Sternenbund-Depot'),df:k.df,types:['sld'],done:0,salv:60,foe:'is',cl:null,ef:'PIR',ctx:'',trans:0,tcost:0,est:0,due:S.day+99,cch:1,tv2:1};
    S.contracts.push(c);S.active=c.id;window.CCH=false;closeModal();
    const _bf=bioForce;bioForce=function(){return [];};window.CANY=true;
    try{startBattle([...DEP]);}finally{bioForce=_bf;window.CANY=false;}}
});
{const _dm=deployModal;deployModal=function(){
  if(!window.CCH)return _dm();
  const mine=S.mechs.filter(m=>m.pilot&&m.sys===S.loc);
  modal(`<h3>${TX('Explorar el depósito','Explore the cache','Das Depot erkunden')}</h3><div class="sub">${TX('Un cañón con defensas automáticas y una puerta blindada. Elige hasta 6 mechs: una lanza pequeña corre peligro de ser destruida. Si pierdes, el depósito sigue ahí.','A canyon with automatic defences and an armoured door. Pick up to 6 mechs: a small lance risks being destroyed. If you lose, the cache is still there.','Eine Schlucht mit automatischen Verteidigungen. Wähle bis zu 6 Mechs. Bei Niederlage bleibt das Depot bestehen.')}</div>
  ${mine.map(m=>{const w=S.warriors.find(x=>x.id===m.pilot),on=DEP.has(m.id);return `<div class="card rowh"><div><b>${mechName(m)}</b><div class="sub">${esc(w.name)} · ${pct(stHp(m.st,m.key))}${w.w?' · '+w.w+' her.':''}</div></div><button class="btn sm ${on?'pri':''}" data-act="dep" data-id="${m.id}">${on?TX('Desplegado','Deployed','Eingesetzt'):TX('Reserva','Reserve','Reserve')}</button></div>`;}).join('')}
  <div class="btns"><button class="btn pri" data-act="cchgo">${TX('Entrar en el cañón','Enter the canyon','In die Schlucht')}</button><button class="btn" data-act="cchno">${TX('Cancelar','Cancel','Abbrechen')}</button></div>`);
};}
/* --------- botín --------- */
function cacheLoot(lines){
  const k=S.cache,df=k.df,cats=['mech','air','gnd','ds'].sort(()=>Math.random()-.5),pick2=cats.slice(0,2).concat(cats.slice(2).filter(()=>Math.random()<.35));
  const cash=Math.round((1500000+rnd(2000000))*(1+df*.35)/10000)*10000;S.cb+=cash;lines.push(`${TX('Cuentas de la Liga Estelar y repuestos vendibles','Star League accounts and saleable spares','Sternenbund-Konten und Ersatzteile')}: <b>${fmt(cash)} C</b>.`);
  if(pick2.includes('mech')){const pool=Object.keys(MECHS).filter(m=>{const d=MECHS[m];return !d.custom&&!d.clan&&d.t>=50&&mechAvail(m);}).sort((a,b)=>MECHS[b].c-MECHS[a].c),top=pool.slice(0,Math.max(6,Math.floor(pool.length*.3))),n=1+rnd(2)+(df>=2?1:0);
    for(let i=0;i<n;i++){const key=pick(top),m=mkMech(key,false);S.mechs.push(m);lines.push(`<span class="ok">${TX('BattleMech intacto','Intact BattleMech','Intakter BattleMech')}:</span> ${esc(MECHS[key].n+' '+MECHS[key].v)} (${MECHS[key].t} t).`);}}
  if(pick2.includes('air')&&typeof AFT==='object'){const yr=typeof aeroYear==='function'?aeroYear():9999,pool=Object.keys(AFT).filter(a=>AFT[a].y<=yr),n=2+rnd(2);S.aero=S.aero||[];S.apool=S.apool||[];
    for(let i=0;i<n&&pool.length;i++){const key=pick(pool);if(S.aero.length<aeroCap()){S.aero.push({id:newId(),key,pil:S.apool.length?S.apool.shift():aeroPilotNew(),st:null,m:0});lines.push(`<span class="ok">${TX('Caza aeroespacial','Aerospace fighter','Jagdflugzeug')}:</span> ${esc(AFT[key].n)}.`);}else{const v=Math.round(AFT[key].c*.6);S.cb+=v;lines.push(`${TX('Sin hangar libre: vendes un','No free bay: you sell a','Kein Platz: verkauft')} ${esc(AFT[key].n)} ${TX('por','for','für')} ${fmt(v)} C.`);}}}
  if(pick2.includes('gnd')){const pool=Object.keys(VEHS).filter(v=>!VEHS[v].fix&&VEHS[v].c>=1500000),n=3+rnd(3);S.sup=S.sup||[];
    for(let i=0;i<n&&pool.length;i++){const key=pick(pool);if(S.sup.length<supCap()){S.sup.push({id:newId(),key,kind:'veh',sys:S.loc,st:null,m:0});lines.push(`<span class="ok">${TX('Fuerza de tierra','Ground unit','Bodeneinheit')}:</span> ${esc(VEHS[key].n)}.`);}else{const v=Math.round(VEHS[key].c*.6);S.cb+=v;lines.push(`${TX('Sin cabida: vendes un','No room: you sell a','Kein Platz: verkauft')} ${esc(VEHS[key].n)} ${TX('por','for','für')} ${fmt(v)} C.`);}}}
  if(pick2.includes('ds')){const key=pick(Object.keys(DROPS).filter(d=>DROPS[d].c>=0));S.fleet=S.fleet||[];
    if(fleetKeys().length<fleetCap()){S.fleet.push(key);lines.push(`<span class="ok">DropShip:</span> ${esc(DROPS[key].n)} (${TX('auxiliar','auxiliary','Hilfs')}).`);}else{const v=Math.round(DROPS[key].c*.6);S.cb+=v;lines.push(`${TX('Sin collar libre: vendes un DropShip','No free collar: you sell a DropShip','Kein Platz: DropShip verkauft')} ${esc(DROPS[key].n)} ${TX('por','for','für')} ${fmt(v)} C.`);}}
}
HOOK.on('battle:result',res=>{
  if(!B||!B.mission||!B.mission.cch)return;
  const lines=[],ps=B.units.filter(u=>u.side==='p');
  for(const u of ps){
    if(u.tmp)continue;if(u.kind){supAfter(u,lines);continue;}
    const w=u.pilot,mech=u.mech;
    if(u.dead){S.mechs=S.mechs.filter(m=>m!==mech);lines.push(`<span class="bad">${TX('Perdido','Lost','Verloren')}:</span> ${esc(uname(u))}.`);
      if(w.pc){w.w=5;lines.push(`${esc(w.name)} ${TX('sobrevive al derribo, gravemente herido.','survives the shoot-down, badly wounded.','überlebt schwer verwundet.')}`);}else if(w.w<6){if(r2()>=7){w.w=Math.min(5,w.w+1);lines.push(`${esc(w.name)} ${TX('logró eyectarse.','ejected safely.','konnte aussteigen.')}`);}else{w.w=6;lines.push(`${esc(w.name)} ${TX('murió con su mech.','died with the mech.','starb mit dem Mech.')}`);}}}
    else{mech.st={ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};}
    w.m=(w.m||0)+1;w.xp=(w.xp||0)+(res==='win'?15:3);
  }
  const pcw=S.warriors.find(w=>w.pc);if(pcw&&pcw.w>=6){pcw.w=5;lines.push(`${esc(pcw.name)} ${TX('es evacuado con vida in extremis.','is evacuated barely alive.','wird gerade noch evakuiert.')}`);}
  S.warriors.filter(w=>w.w>=6).forEach(w=>{jlog(`${w.name} ${TX('ha muerto en combate.','died in combat.','ist im Kampf gefallen.')}`);const mm=S.mechs.find(m=>m.pilot===w.id);if(mm)mm.pilot=null;});
  S.warriors=S.warriors.filter(w=>w.w<6);
  const c=S.contracts.find(x=>x.id===B.mission.contract);S.contracts=S.contracts.filter(x=>x!==c);S.active=null;
  if(res==='win'&&S.cache){lines.unshift(`<span class="ok">${TX('¡Dentro! La compuerta da a un almacén intacto de la Liga Estelar.','Inside! The door opens onto an intact Star League warehouse.','Drin! Das Tor führt in ein intaktes Sternenbund-Lager.')}</span>`);cacheLoot(lines);S.cache.done=true;S.rep=Math.min(100,S.rep+6);jlog(TX('Abres un depósito de la Liga Estelar.','You open a Star League cache.','Du öffnest ein Sternenbund-Depot.'));}
  else lines.unshift(`<span class="bad">${res==='retreat'?TX('Retirada.','Retreat.','Rückzug.'):res==='lose'?TX('Derrota.','Defeat.','Niederlage.'):TX('Tiempo agotado.','Out of time.','Zeit abgelaufen.')}</span> ${TX('Las defensas automáticas siguen activas: el depósito seguirá ahí si vuelves mejor preparado.','The automatic defences are still running: the cache will still be there if you return better prepared.','Die Verteidigung läuft weiter: das Depot bleibt, wenn du besser vorbereitet zurückkehrst.')}`);
  mrbSync();addDays(2);save();topBar();
  modal(`<h2>${TX('Depósito de la Liga Estelar','Star League cache','Sternenbund-Depot')}</h2><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="home">${TX('Volver a la base','Back to base','Zurück zur Basis')}</button></div>`,true);
  return true;
});
/* --------- sprites de la puerta --------- */
{const _fs=fixSprite;fixSprite=function(cx,u,base,tang){
  if(!u.d||u.d.fix!=='door')return _fs(cx,u,base,tang);
  const s=SZ,line='#070b12';cx.fillStyle='rgba(0,0,0,.3)';cx.beginPath();cx.ellipse(s*.08,s*.14,s*.7,s*.5,0,0,7);cx.fill();
  cx.fillStyle='#4a5160';cx.fillRect(-.7*s,-.5*s,1.4*s,1*s);cx.strokeStyle=line;cx.lineWidth=1.4;cx.strokeRect(-.7*s,-.5*s,1.4*s,1*s);
  cx.fillStyle='#6b7488';cx.fillRect(-.55*s,-.38*s,1.1*s,.76*s);cx.strokeRect(-.55*s,-.38*s,1.1*s,.76*s);
  cx.fillStyle='#ffd24d';for(let i=-2;i<=2;i++){cx.beginPath();cx.moveTo((i*.2-.08)*s,.38*s);cx.lineTo((i*.2+.08)*s,.38*s);cx.lineTo((i*.2)*s,.22*s);cx.closePath();cx.fill();}
  cx.strokeStyle=line;cx.beginPath();cx.moveTo(0,-.38*s);cx.lineTo(0,.38*s);cx.stroke();
  cx.fillStyle='#d94a3a';cx.beginPath();cx.arc(0,0,.09*s,0,7);cx.fill();
  if(u.obj&&!u.dead){cx.font='bold 20px sans-serif';cx.textAlign='center';cx.strokeStyle='#000';cx.lineWidth=3;cx.strokeText('★',0,-s*.62);cx.fillStyle='#ff4a3a';cx.fillText('★',0,-s*.62);cx.textAlign='left';}
};}
{const _f3=fix3;fix3=function(u,base,wreck){
  if(!u.d||u.d.fix!=='door')return _f3(u,base,wreck);
  const g=new THREE.Group();g.add(bx(2.2,2.4,.5,m3(wreck?'#26231f':'#4a5160'),0,1.2,0));g.add(bx(1.8,2,.2,m3(wreck?'#1c1a17':'#6b7488'),0,1.2,.3));
  g.add(bx(.08,2,.1,m3('#15181e'),0,1.2,.42));g.add(sph(.14,m3('#d94a3a'),0,1.2,.46));for(const x of [-.6,.6])g.add(bx(.4,.1,.04,m3('#ffd24d'),x,.3,.42));
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={s:1,h:3.4,torso:null};return g;};}
