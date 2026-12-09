/* ====== MISIONES DE RUTINA: guarnición (puede no pasar nada) y patrulla (puntos de control con posibles contactos) + órdenes en servicio ====== */
{const GD='Mantén la posición durante 2–4 semanas. Cada día recorres la ciudad (mañana, tarde y noche): en cada franja puede haber una alarma enemiga o, si no, otros sucesos.',PD='Recorre los puntos de control marcados (⚑) con cualquiera de tus mechs. En cada uno puede surgir un contacto enemigo. Tienes 14 turnos.';
 MTYPES.push({id:'gar',n:'Guarnición',obj:'destroy',gar:1,d:GD},{id:'ugar',n:'Guarnición urbana',obj:'destroy',urban:true,gar:1,d:GD},
  {id:'pat',n:'Patrulla',obj:'pat',pat:1,turns:14,d:PD},{id:'upat',n:'Patrulla urbana',obj:'pat',urban:true,pat:1,turns:14,d:PD});}
const rtBase=c=>Math.round(c.est/(cr()?cr().share:1)*.5/1000)*1000;
/* --- guarnición --- */
const GQ=[L3('Cinco días de turnos de guardia, café frío y revisiones de sistemas. El radar no detecta nada más grande que una bandada de aves.','Five days of guard shifts, cold coffee and systems checks. The radar picks up nothing bigger than a flock of birds.','Fünf Tage Wachdienst, kalter Kaffee und Systemchecks. Das Radar erfasst nichts Größeres als einen Vogelschwarm.'),
 L3('La guarnición pasa la semana en calma. Los técnicos aprovechan para engrasar articulaciones y los pilotos juegan a las cartas en la sombra de los mechs.','The garrison spends a calm week. Techs grease joints while pilots play cards in the shadow of the mechs.','Die Garnison verbringt eine ruhige Woche. Techniker fetten Gelenke, Piloten spielen Karten im Schatten der Mechs.'),
 L3('Un par de falsas alarmas y un tendero que quiere venderte pasteles. Ningún enemigo asoma la nariz.','A couple of false alarms and a shopkeeper trying to sell you pastries. No enemy shows his face.','Ein paar Fehlalarme und ein Händler, der dir Gebäck verkaufen will. Kein Feind lässt sich blicken.'),
 L3('Noches frías y días largos. Los rumores hablan de incursiones en otro sector, pero aquí no se mueve nadie.','Cold nights and long days. Rumours speak of raids in another sector, but nobody moves here.','Kalte Nächte und lange Tage. Gerüchte sprechen von Überfällen in einem anderen Sektor, aber hier rührt sich niemand.')];
const GA=[L3('¡Alarma! El radar detecta una fuerza enemiga acercándose al perímetro. A los mechs, ¡ya!','Alarm! Radar picks up an enemy force closing on the perimeter. To the mechs, now!','Alarm! Das Radar erfasst eine feindliche Streitmacht am Perimeter. Zu den Mechs, sofort!'),
 L3('Un centinela da la voz: columnas de polvo en el horizonte. No son amigos.','A sentry shouts: dust columns on the horizon. They are not friends.','Ein Posten ruft: Staubsäulen am Horizont. Das sind keine Freunde.')];
{const _dp=ACT.deploy;
 ACT.deploy=function(d,el){
  const c=S.contracts.find(x=>x.id===S.active);if(!c||S.loc!==c.sys||S.day>c.due||!pcMech())return _dp(d,el);
  const mt=MTYPES.find(t=>t.id===c.types[c.done]);if(!mt||!mt.gar)return _dp(d,el);
  if(typeof gduStart==='function'){gduStart(c,mt);return;}
  if(c.gk!==c.done){c.gk=c.done;c.alarm=Math.random()<.35+.1*c.df;save();}
  const ttl=LT(L3('Guarnición','Garrison','Garnison'));
  if(c.alarm)modal(`<h3>${ttl}</h3><p>${esc(LT(pick(GA)))}</p><div class="btns last"><button class="btn pri" data-act="garfight">${LT(L3('A sus puestos','To your posts','Auf eure Posten'))}</button></div>`,true);
  else modal(`<h3>${ttl}</h3><p>${esc(LT(pick(GQ)))}</p><div class="sub">${LT(L3('No ocurre nada: cobras la paga base por mantener la posición.','Nothing happens: you collect the base pay for holding the position.','Nichts passiert: Du erhältst den Grundsold fürs Halten der Stellung.'))}</div><div class="btns last"><button class="btn pri" data-act="garquiet">${LT(L3('Cobrar y continuar','Collect and continue','Kassieren und weiter'))}</button></div>`,true);
 };
 ACT.garfight=function(){closeModal();_dp();};
 ACT.garquiet=function(){
  closeModal();const c=S.contracts.find(x=>x.id===S.active);if(!c)return;const mt=MTYPES.find(t=>t.id===c.types[c.done]);
  S.warriors.forEach(w=>{w.xp=(w.xp||0)+1;});
  B={units:[],map:{W:1,H:1,t:{}},mission:{...mt,contract:c.id,minPay:rtBase(c),note:LT(L3('Guarnición sin incidentes.','Uneventful garrison duty.','Garnisonsdienst ohne Zwischenfälle.'))},clanFoe:false,zell:false,dezgra:false,over:'win',phase:'over',turn:0,log:[],ev:[],uid:0};
  showResult('win');};
}
/* --- patrulla --- */
function patPlace(){
  const m=B.map,out=[],rows=[Math.max(2,m.H-6),Math.floor(m.H/2),3];
  for(const y of rows){let x=2+rnd(Math.max(1,m.W-4)),ok=false;for(let t=0;t<40&&!ok;t++){const h=fromOff(x,y),ty=m.t[hk(h.q,h.r)]||'c';if(!BLD[ty]&&!['wa','dp','la'].includes(ty)&&!out.some(o=>hdist(o,h)<4)){out.push({q:h.q,r:h.r,done:false,n:out.length+1});ok=true;}else x=1+(x+rnd(5))%(m.W-2);}
    if(!ok){const h=fromOff(x,y);out.push({q:h.q,r:h.r,done:false,n:out.length+1});}}
  return out;
}
function patSpawn(w){
  const mt=B.mission,c=S.contracts.find(x=>x.id===mt.contract)||{df:1,ef:'IS'};
  const mine=B.units.filter(u=>u.side==='p'&&!u.kind&&isAlive(u)),target=mine.reduce((a,u)=>a+rating(u.key),0)*DIFF[c.df].f*.6;
  const sk=[[5,6],[4,5],[4,5],[3,4]][Math.min(3,Math.max(0,c.df))],crew=()=>({name:'Enemigo',g:clamp(sk[0]+rnd(2),2,6),p:clamp(sk[1]+rnd(2),3,6),w:0});
  const ef=c.ef&&!isClan(c.ef)?c.ef:'IS',list=mt.urban?urbanForce(target,ef):bioForce(target,B.map.biome,false,null,ef);
  const cells=[];for(let x=0;x<B.map.W;x++)for(let y=0;y<B.map.H;y++){const h=fromOff(x,y),d=hdist(h,w),ty=B.map.t[hk(h.q,h.r)]||'c';if(d>=6&&d<=8&&!BLD[ty]&&!['wa','dp','la'].includes(ty)&&!B.units.some(u=>!u.dead&&u.q===h.q&&u.r===h.r))cells.push(h);}
  let n=0;list.forEach(e=>{const h=cells.length?cells.splice(rnd(cells.length),1)[0]:null;if(!h)return;let uid=++B.uid;
    const u=e.kind==='veh'?mkVeh(uid,'e',e.k,crew()):e.kind==='inf'?mkInf(uid,'e',e.k,crew()):mkUnit(uid,'e',null,crew(),e.k,freshState(e.k));
    u.q=h.q;u.r=h.r;u.f=rnd(6);B.units.push(u);n++;});
  blog(`<b class="bad">${LT(L3('¡Contacto! '+n+' unidad(es) enemiga(s) surgen cerca del punto '+w.n+'.','Contact! '+n+' hostile unit(s) appear near checkpoint '+w.n+'.','Kontakt! '+n+' feindliche Einheit(en) tauchen in der Nähe von Kontrollpunkt '+w.n+' auf.'))}</b>`);
  return n;
}
function patCheck(){
  const wps=B&&B.mission.wps;if(!wps)return;
  for(const w of wps){if(w.done)continue;
    if(!B.units.some(x=>x.side==='p'&&!x.kind&&isAlive(x)&&hdist(x,w)<=1))continue;
    w.done=true;blog(`⚑ ${LT(L3('Punto de control '+w.n+' alcanzado ('+wps.filter(q=>q.done).length+'/'+wps.length+').','Checkpoint '+w.n+' reached ('+wps.filter(q=>q.done).length+'/'+wps.length+').','Kontrollpunkt '+w.n+' erreicht ('+wps.filter(q=>q.done).length+'/'+wps.length+').'))}`);
    if(wps.some(q=>!q.done)){if(Math.random()<(w.n===1?.25:.4))patSpawn(w);else blog(LT(L3('Todo en calma en este punto.','All quiet at this point.','An diesem Punkt ist alles ruhig.')));}
  }
}
function drawWps(){for(const w of B.mission.wps){const [px,py]=toPx(w.q,w.r),X=px*SZ,Y=py*SZ;cx.save();cx.beginPath();cx.arc(X,Y,SZ*.62,0,7);cx.fillStyle=w.done?'rgba(80,200,120,.25)':'rgba(255,210,77,.22)';cx.fill();cx.strokeStyle=w.done?'#5cd68a':'#ffd24d';cx.lineWidth=2.5;cx.setLineDash([6,4]);cx.stroke();cx.setLineDash([]);cx.fillStyle=w.done?'#5cd68a':'#ffd24d';cx.font='bold 18px sans-serif';cx.textAlign='center';cx.fillText(w.done?'✓':'⚑'+w.n,X,Y+6);cx.restore();}}
{const _sb=startBattle;startBattle=function(ids,quick){
  const r=_sb(ids,quick),c=S.contracts.find(x=>x.id===S.active);
  if(!B||!c||!B.mission||!(B.mission.gar||B.mission.pat))return r;
  B.mission.minPay=rtBase(c);if(B.mission.gar&&S.gdu){B.mission.gdu=1;B.mission.minPay=Math.round(rtBase(c)*.3/1000)*1000;}
  if(B.mission.pat){B.units=B.units.filter(u=>u.side!=='e');B.mission.wps=patPlace();B.log=[];B.ev=[];
    blog(`<b>${LT(L3('Patrulla:','Patrol:','Patrouille:'))}</b> ${LT(L3('visita los '+B.mission.wps.length+' puntos de control (⚑). No sabes si encontrarás oposición.','visit the '+B.mission.wps.length+' checkpoints (⚑). You do not know whether you will meet opposition.','besuche die '+B.mission.wps.length+' Kontrollpunkte (⚑). Du weißt nicht, ob du auf Widerstand triffst.'))}`);}
  return r;};}
{const _em=endMove;endMove=function(){_em();if(B&&B.mission&&B.mission.wps){patCheck();const r=checkEnd();if(r&&B.phase!=='over'){endBattle(r);flushReport();}}};}
{const _u=updUI;updUI=function(){_u();if(B&&B.mission&&B.mission.wps){const e=$('#h2');if(e)e.textContent+=` · ⚑ ${B.mission.wps.filter(w=>w.done).length}/${B.mission.wps.length}`;}};}
/* --- en servicio: la unidad te ordena la misión (sin catálogo de ofertas) --- */
{const _g=genContracts;genContracts=function(){
  _g();const k=cr();if(!k)return;
  const sp=S.contracts.filter(c=>c.special||c.story),o=S.contracts.find(c=>!c.special&&!c.story);if(!o){return;}
  if(o.foe==='clan'){o.est=Math.round(o.est/1.25/1000)*1000;o.foe='is';o.cl=null;o.ef='PIR';}
  o.sys=S.loc;o.ctx='';o.order=1;
  const urb=Math.random()<urbP(S.loc),pool=MTYPES.filter(t=>!!t.urban===urb&&(!t.req||t.req())),gp=pool.filter(t=>t.gar),pp=pool.filter(t=>t.pat),cp=pool.filter(t=>!t.gar&&!t.pat);
  o.types=Array.from({length:1+rnd(2)},()=>{const r=Math.random();return (r<.35?pick(gp):r<.65?pick(pp):pick(cp)).id;});
  S.contracts=[...sp,o];};}
{const _vc=viewContracts;viewContracts=function(){
  const k=cr();if(k&&!S.active&&!S.contracts.some(c=>!c.special&&!c.story))genContracts();
  let h=_vc();if(!k)return h;
  h=h.replace('<h2>Contratos</h2>',`<h2>${LT(L3('Órdenes de ','Orders from ','Befehle von '))}${esc(k.emp)}</h2><p class="sub">${LT(L3('En servicio no eliges: tu unidad te asigna la misión. Cúmplela o afronta las consecuencias.','On duty you do not choose: your unit assigns the mission. Carry it out or face the consequences.','Im Dienst wählst du nicht: Deine Einheit weist dir den Auftrag zu. Führe ihn aus oder trage die Folgen.'))}</p>`)
   .replace(/<button class="btn sm" data-act="cneg"[^>]*>[^<]*<\/button>/g,'').replace(/<div class="btns"><button class="btn" data-act="newc">[^<]*<\/button><\/div>/,'')
   .replace('>Aceptar<','>'+LT(L3('Cumplir la orden','Carry out the order','Befehl ausführen'))+'<').replace('>Rescindir<','>'+LT(L3('Desobedecer (−reputación)','Disobey (−reputation)','Ungehorsam (−Ansehen)'))+'<');
  return h;};}
{const _cc=ACT.cancelc;ACT.cancelc=function(d,el){const k=cr();if(k)k.pts=Math.max(0,k.pts-3);return _cc(d,el);};}
/* puntos de control también en la vista 3D */
if(typeof ovl3==='function'){const _o3=ovl3;ovl3=function(){_o3();
  if(!B||!B.mission||!B.mission.wps||!R3||!R3.ovl)return;
  for(const w of B.mission.wps){const [x,z]=toPx(w.q,w.r),h=gHx(B.map,w.q,w.r),col=w.done?'#5cd68a':'#ffd24d';
    const rg=new THREE.Mesh(ringG,ovm(col,{opacity:.95}));rg.scale.set(1.25,1,1.25);rg.position.set(x,h+.08,z);R3.ovl.add(rg);
    const ds=new THREE.Mesh(discG,ovm(col,{opacity:.18}));ds.scale.set(1.25,1,1.25);ds.position.set(x,h+.07,z);R3.ovl.add(ds);
    const pole=new THREE.Mesh(CYLG,ovm(col,{opacity:.9}));pole.scale.set(.05,2.2,.05);pole.position.set(x,h+1.15,z);R3.ovl.add(pole);
    const fl=new THREE.Mesh(BOXG,ovm(col,{opacity:.95}));fl.scale.set(.7,.4,.04);fl.position.set(x+.36,h+2,z);R3.ovl.add(fl);}
};}

/* misiones de historia visibles en Contratos: etiqueta en la activa y aviso si hay otra activa */
HOOK.on('view:contracts',h=>{
  const a=S.contracts.find(c=>c.id===S.active),p=S.contracts.find(c=>c.story&&c.id!==S.active);
  if(a&&a.story)h=h.replace('<div class="sub">Misión ',`<div class="sub warn">★ ${LT(L3('Misión de historia','Story mission','Story-Mission'))}: ${esc(a.ctx)}</div><div class="sub">Misión `);
  if(p)h=h.replace('</h2>',`</h2><div class="card"><div class="rowh"><h3>★ ${LT(L3('Historia pendiente','Story pending','Offene Geschichte'))}</h3><span class="chip">${esc(p.ctx)}</span></div><div class="sub">${LT(L3('Tienes una misión de historia esperando. Termina o rescinde tu contrato actual para aceptarla desde esta lista.','A story mission is waiting. Finish or cancel your current contract to accept it from this list.','Eine Story-Mission wartet. Beende oder kündige deinen aktuellen Vertrag, um sie aus dieser Liste anzunehmen.'))}</div></div>`);
  return h;});
