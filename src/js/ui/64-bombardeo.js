/* ====== BOMBARDEO ORBITAL: apoyo de los WarShips al combate terrestre ======
   Se activa en el despliegue. En cada turno de fuego puede caer una salva sobre un hexágono (más los seis contiguos);
   el buque insignia dispara 2 salvas por misión y cada WarShip de reserva, 1. Necesita un observador y puede desviarse:
   cuidado con el fuego amigo. Valores estimados de juego, no oficiales. */
window.ORBON=window.ORBON||false;
const ORBD={FOX:[40,20],LOL:[60,30],AVA:[80,40],WHW:[70,35],AEG:[90,45]};   // daño en el hexágono central / en los contiguos
const ORBMAX=4,ORBSPOT=14;
const orbShips=()=>typeof wsAvail==='function'&&wsAvail()?[...(S.ws&&wsCond()>=.4?[S.ws.k,S.ws.k]:[]),...(S.wfleet||[])].filter(k=>ORBD[k]).sort((a,b)=>ORBD[b][0]-ORBD[a][0]).slice(0,ORBMAX):[];
const orbCost=k=>Math.round(WSH[k].c*.001/1000)*1000;
function orbDeployH(){
  const L=orbShips();if(!L.length)return '';
  const tot=L.reduce((a,k)=>a+orbCost(k),0);
  return `<h3>${TX('Apoyo orbital','Orbital support','Orbitalunterstützung')}</h3><div class="sub">${TX('Tus WarShips bombardean la superficie durante la misión: '+L.length+' salva(s) (una por turno como máximo). Cada salva cuesta unos '+fmt(Math.round(tot/L.length))+' C y se paga si se dispara.','Your WarShips bombard the surface during the mission: '+L.length+' salvo(es), one per turn at most.','Deine Kriegsschiffe bombardieren die Oberfläche: '+L.length+' Salve(n).')}</div><div class="card rowh"><div><b>${L.map(k=>WSH[k].n).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}</b><div class="sub">${TX('Daño','Damage','Schaden')} ${ORBD[L[0]][0]} / ${ORBD[L[0]][1]} · ${TX('exige un observador a ≤'+ORBSPOT+' hexágonos','needs a spotter within '+ORBSPOT+' hexes','Beobachter ≤'+ORBSPOT+' Felder')}</div></div><button class="btn sm ${ORBON?'pri':''}" data-act="orbtog">${ORBON?TX('Activado','On','An'):TX('Activar','Enable','Aktivieren')}</button></div>`;
}
{const _dm=deployModal;deployModal=function(){
  _dm.apply(this,arguments);const m=document.querySelector('.modal'),b=m&&m.querySelector('[data-act="go"]');
  if(m&&b){const h=orbDeployH();if(h)b.parentElement.insertAdjacentHTML('beforebegin',h);}
};}
{const _sb=startBattle;startBattle=function(ids,quick){
  const L=ORBON&&!quick?orbShips():[];_sb.apply(this,arguments);
  ORBON=false;window.ORBON=false;
  if(!B||quick||!L.length)return;
  B.orb={sv:L.slice(),used:-1,fired:0,kills:0,cost:0};
  blog(`<b>${TX('Apoyo orbital disponible','Orbital support available','Orbitalunterstützung verfügbar')}:</b> ${L.length} ${TX('salva(s)','salvo(es)','Salve(n)')}.`);updUI();
};}
const orbArea=h=>[{q:h.q,r:h.r,c:1},...DIRS.map(d=>({q:h.q+d[0],r:h.r+d[1],c:0}))].filter(x=>inMap(B.map,x.q,x.r));
function orbSpotted(h){return B.units.some(u=>u.side==='p'&&isAlive(u)&&hdist(u,h)<=ORBSPOT);}
function orbPrev(){B.airFx=B.ui.orbT?orbArea(B.ui.orbT):null;}
function orbStrike(h){
  const o=B.orb;if(!o||!o.sv.length||o.used===B.turn)return;
  if(!orbSpotted(h))return toast(TX('Sin observador: acerca una unidad al objetivo (≤'+ORBSPOT+' hexágonos).','No spotter: move a unit closer to the target (≤'+ORBSPOT+' hexes).','Kein Beobachter.'));
  const k=o.sv.shift(),[dc,dn]=ORBD[k],L=[],before=new Set(B.units.filter(u=>!isAlive(u)).map(u=>u.id));
  const tac=Math.min(3,typeof roleLvl==='function'?roleLvl('cmd','tac'):0),need=7-tac,roll=r2();let c={q:h.q,r:h.r};
  L.push(`<b>${esc(WSH[k].n)}</b> ${TX('abre fuego desde la órbita.','opens fire from orbit.','eröffnet das Feuer aus dem Orbit.')}`);
  if(roll<need){const n=roll<=3?2:1;for(let i=0;i<n;i++){const d=pick(DIRS);c={q:c.q+d[0],r:c.r+d[1]};}L.push(TX('La salva se desvía del objetivo.','The salvo drifts off target.','Die Salve weicht ab.'));}
  const hexes=orbArea(c);B.airFx=hexes.slice();
  const hurt=(t,d)=>{let rem=d,n=0;const sd=sideOf({q:t.q,r:t.r+3},t);while(rem>0){const x=Math.min(5,rem);hitAt(t,sd,x,true);rem-=x;n+=x;}if(t.side==='p')L.push('<b class="bad">'+TX('¡Fuego amigo!','Friendly fire!','Eigenbeschuss!')+'</b>');L.push(`${esc(t.d?t.d.n:'Edificio')}: ${n} ${TX('puntos de daño','damage','Schaden')}.`);};
  for(const x of hexes){const dm=x.c?dc:dn,t=unitAt(x.q,x.r);
    if(t)hurt(t,dm);
    else if(BLD[B.map.t[hk(x.q,x.r)]]){const px=bproxy('b:'+hk(x.q,x.r));let rem=dm;while(rem>0){hitAt(px,'front',Math.min(10,rem),true);rem-=10;}L.push(TX('Un edificio recibe el impacto.','A building is hit.','Ein Gebäude wird getroffen.'));}}
  let kills=0;for(const u of B.units)if(u.side==='e'&&!isAlive(u)&&!before.has(u.id)){kills++;L.push(`${TX('Baja enemiga','Enemy loss','Feindverlust')}: ${esc(u.d.n)}.`);}
  o.kills+=kills;o.fired++;o.cost+=orbCost(k);o.used=B.turn;
  modal(`<h3>${TX('Bombardeo orbital','Orbital bombardment','Orbitalbombardement')}</h3>${L.map(t=>`<p>${t}</p>`).join('')}<div class="sub">${TX('Salvas restantes','Salvos left','Verbleibende Salven')}: ${o.sv.length}</div><div class="btns last"><button class="btn pri" data-act="orbok">${TX('Continuar','Continue','Weiter')}</button></div>`,true);
  B.ui.orb=false;B.ui.orbT=null;blog(`${TX('Bombardeo orbital','Orbital bombardment','Orbitalbombardement')}: ${esc(WSH[k].n)} (${kills} ${TX('bajas','kills','Verluste')}).`);draw();
}
{const _th=tapHex;tapHex=function(h){
  if(B&&B.ui&&B.ui.orb&&B.phase==='fire'&&B.orb){if(!inMap(B.map,h.q,h.r))return;const t=B.ui.orbT;if(t&&t.q===h.q&&t.r===h.r){orbStrike(h);return;}B.ui.orbT={q:h.q,r:h.r};orbPrev();updUI();draw();return;}
  _th(h);};}
{const _uu=updUI;updUI=function(){
  _uu();if(!B||!B.orb||B.phase!=='fire'){if(B&&B.phase!=='fire'&&!(B.air&&B.air.length))B.airFx=null;return;}
  const sh=$('#sheet');if(!sh)return;const o=B.orb,used=o.used===B.turn,on=!!B.ui.orb;
  const warn=on&&B.ui.orbT?orbArea(B.ui.orbT).filter(x=>{const u=unitAt(x.q,x.r);return u&&u.side==='p';}).length:0;
  sh.insertAdjacentHTML('afterbegin',`<div class="card" style="margin-bottom:8px"><b>${TX('Bombardeo orbital','Orbital bombardment','Orbitalbombardement')}</b> <span class="sub">${o.sv.length} ${TX('salva(s)','salvo(es)','Salve(n)')}${o.fired?' · '+o.kills+' '+TX('bajas','kills','Verluste'):''}</span>
  ${o.sv.length?(used?`<div class="sub">${TX('Ya has disparado este turno.','Already fired this turn.','Bereits gefeuert.')}</div>`:`<div class="btns" style="margin:4px 0"><button class="btn sm ${on?'on':''}" data-act="orbsel">${on?TX('Cancelar','Cancel','Abbrechen'):TX('Pedir bombardeo','Call bombardment','Bombardement anfordern')}</button>${on&&B.ui.orbT?`<button class="btn sm pri" data-act="orbgo">${TX('Fuego','Fire','Feuer')}</button>`:''}</div>${on?`<div class="sub">${TX('Toca el hexágono objetivo y vuelve a tocarlo (o pulsa Fuego): cae sobre ese hexágono y los seis contiguos, se puede desviar.','Tap the target hex and tap it again (or press Fire): it hits that hex and its six neighbours and may drift.','Ziel antippen und erneut antippen.')}</div>${warn?`<div class="sub bad">${TX('¡Hay '+warn+' unidad(es) propia(s) en la zona!','There are '+warn+' friendly unit(s) in the zone!','Eigene Einheiten in der Zone!')}</div>`:''}`:''}`):`<div class="sub">${TX('Sin salvas.','No salvos left.','Keine Salven.')}</div>`}</div>`);
};}
{const _aa=typeof airAfter==='function'?airAfter:null;airAfter=function(lines){
  if(_aa)_aa(lines);
  if(B&&B.orb&&B.orb.fired){const c=B.orb.cost;S.cb-=c;lines.push(`${TX('Bombardeo orbital','Orbital bombardment','Orbitalbombardement')}: ${B.orb.fired} ${TX('salva(s)','salvo(es)','Salve(n)')}, ${B.orb.kills} ${TX('bajas','kills','Verluste')}. ${TX('Coste','Cost','Kosten')}: ${fmt(c)} C.`);}
};}
Object.assign(ACT,{
  orbtog(){ORBON=!ORBON;window.ORBON=ORBON;deployModal();},
  orbsel(){if(!B||!B.orb||B.phase!=='fire')return;B.ui.orb=!B.ui.orb;B.ui.orbT=null;B.ui.air=null;B.airFx=null;updUI();draw();},
  orbgo(){if(B&&B.ui.orb&&B.ui.orbT)orbStrike(B.ui.orbT);},
  orbok(){closeModal();if(!B)return;const r=checkEnd();if(r){endBattle(r);flushReport();return;}updUI();draw();}
});
