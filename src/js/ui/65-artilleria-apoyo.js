/* ====== ARTILLERÍA DE APOYO FUERA DEL MAPA (Compendium: Artillery Table / Off-board artillery) ======
   Se contrata en el despliegue (tipo y número de salvas). En cada turno de fuego puede caer una salva sobre un hexágono: daño en el hex
   y en los contiguos (Arrow IV 20/10, Long Tom 20/10, Sniper 10/6, Thumper 5/2), en bloques de 5. TN base 9 + habilidad del observador
   (1 por cada 2 puntos de artillero por encima de 4); si falla se dispersa (1D6 dirección, 1D6 hexágonos); tras acertar, las siguientes
   salvas al mismo hex aciertan siempre y cada fallo observado da −1. Requiere un observador con línea de visión (≤ OBS_R). */
window.ARTK=window.ARTK||'';window.ARTN=window.ARTN||0;
const ARTSET={THUMP:{c:8000},SNIP:{c:15000},ARIV:{c:25000},LTOM:{c:30000}},ARTMAX=6;
const artCost=()=>ARTK&&ARTSET[ARTK]?ARTSET[ARTK].c*ARTN:0;
function artDeployH(){
  const row=Object.keys(ARTSET).map(k=>`<button class="btn sm ${ARTK===k?'pri':''}" data-act="artk" data-k="${k}">${esc(WPN[k].n)} (${WPN[k].dmg}/${WPN[k].adj})</button>`).join(' ');
  return `<h3>${TX('Artillería de apoyo','Artillery support','Artillerieunterstützung')}</h3><div class="sub">${TX('Salvas fuera del mapa: daño en el hexágono y los contiguos, puede desviarse. Necesita un observador con línea de visión. Coste por salva según el tipo.','Off-map salvos: damage in the hex and its neighbours, may scatter. Needs a spotter with line of sight.','Salven außerhalb der Karte.')}</div><div class="btns">${row}</div>${ARTK?`<div class="btns"><button class="btn sm" data-act="artn" data-d="-1">−</button> <b>${ARTN}</b> ${TX('salva(s)','salvo(es)','Salve(n)')} <button class="btn sm" data-act="artn" data-d="1">+</button> · ${fmt(artCost())} C</div>`:''}`;
}
{const _dm=deployModal;deployModal=function(){
  _dm.apply(this,arguments);const m=document.querySelector('.modal'),b=m&&m.querySelector('[data-act="go"]');
  if(m&&b)b.parentElement.insertAdjacentHTML('beforebegin',artDeployH());
};}
{const _sb=startBattle;startBattle=function(ids,quick){
  const k=ARTK,n=ARTN;_sb.apply(this,arguments);
  ARTK='';ARTN=0;window.ARTK='';window.ARTN=0;
  if(!B||quick||!k||!n)return;
  B.art={k,n,used:-1,fired:0,kills:0,cost:0,hit:{},miss:{}};
  blog(`<b>${TX('Artillería de apoyo disponible','Artillery support available','Artillerie verfügbar')}:</b> ${esc(WPN[k].n)}, ${n} ${TX('salva(s)','salvo(es)','Salve(n)')}.`);updUI();
};}
const artArea=h=>[{q:h.q,r:h.r,c:1},...DIRS.map(d=>({q:h.q+d[0],r:h.r+d[1],c:0}))].filter(x=>inMap(B.map,x.q,x.r));
function artSpotter(h){
  let best=null;for(const u of B.units){if(u.side!=='p'||!isAlive(u)||u.kind==='bld'||u.on)continue;const d=hdist(u,h);if(d>OBS_R)continue;if(losInfo(u,h).block)continue;if(!best||u.pilot.g<best.pilot.g)best=u;}
  return best;
}
function artStrike(h){
  const o=B.art;if(!o||o.n<=0||o.used===B.turn)return;
  const sp=artSpotter(h);
  if(!sp)return toast(TX('Sin observador con línea de visión al objetivo.','No spotter with line of sight to the target.','Kein Beobachter mit Sichtlinie.'));
  const w=WPN[o.k],key=hk(h.q,h.r),L=[],before=new Set(B.units.filter(u=>!isAlive(u)).map(u=>u.id));
  const base=9+Math.floor(Math.max(0,(sp.pilot.g||4)-4)/2)-(o.miss[key]||0),roll=o.hit[key]?12:r2();let c={q:h.q,r:h.r};
  o.n--;L.push(`<b>${esc(w.n)}</b> ${TX('dispara fuera del mapa.','fires from off-map.','feuert von außerhalb der Karte.')}`);
  if(roll<base){const dd=DIRS[(d6()-1)%6],nn=d6();c={q:h.q+dd[0]*nn,r:h.r+dd[1]*nn};o.miss[key]=(o.miss[key]||0)+1;L.push(TX('Se dispersa '+nn+' hexágono(s) del objetivo ('+roll+'/'+base+').','Scatters '+nn+' hex(es) off target ('+roll+'/'+base+').','Streuung '+nn+' Hex.'));}
  else{o.hit[key]=1;L.push(TX('Impacta en el hexágono objetivo ('+roll+'/'+base+').','Hits the target hex ('+roll+'/'+base+').','Treffer im Zielhex.'));}
  if(!inMap(B.map,c.q,c.r)){L.push(TX('El proyectil cae fuera del mapa.','The round lands off the map.','Das Geschoss landet außerhalb der Karte.'));}
  else{
    const hexes=artArea(c);B.airFx=hexes.slice();
    const pseudo={q:c.q,r:c.r+9,side:'p',kind:'x',d:{n:w.n},pilot:{g:4,p:5,w:0}};
    for(const x of hexes){const dm=x.c?w.dmg:w.adj;if(!dm)continue;const t=unitAt(x.q,x.r);
      if(t&&!t.on){let rem=dm,n=0;const sd=sideOf(pseudo,t);while(rem>0&&isAlive(t)){const g=Math.min(5,rem);hitAt(t,sd,g,true);rem-=g;n+=g;}if(t.side==='p')L.push('<b class="bad">'+TX('¡Fuego amigo!','Friendly fire!','Eigenbeschuss!')+'</b>');L.push(`${esc(t.d.n)}: ${n} ${TX('puntos de daño','damage','Schaden')}.`);}
      else if(BLD[B.map.t[hk(x.q,x.r)]]){const px=bproxy('b:'+hk(x.q,x.r));let rem=dm;while(rem>0){hitAt(px,'front',Math.min(10,rem),true);rem-=10;}L.push(TX('Un edificio recibe el impacto.','A building is hit.','Ein Gebäude wird getroffen.'));}}
  }
  let kills=0;for(const u of B.units)if(u.side==='e'&&!isAlive(u)&&!before.has(u.id)){kills++;L.push(`${TX('Baja enemiga','Enemy loss','Feindverlust')}: ${esc(u.d.n)}.`);}
  o.kills+=kills;o.fired++;o.cost+=ARTSET[o.k].c;o.used=B.turn;
  modal(`<h3>${TX('Artillería de apoyo','Artillery support','Artillerieunterstützung')}</h3>${L.map(t=>`<p>${t}</p>`).join('')}<div class="sub">${TX('Salvas restantes','Salvos left','Verbleibende Salven')}: ${o.n}</div><div class="btns last"><button class="btn pri" data-act="artok">${TX('Continuar','Continue','Weiter')}</button></div>`,true);
  B.ui.art=false;B.ui.artT=null;blog(`${TX('Artillería de apoyo','Artillery support','Artillerieunterstützung')}: ${esc(w.n)} (${kills} ${TX('bajas','kills','Verluste')}).`);draw();
}
{const _th=tapHex;tapHex=function(h){
  if(B&&B.ui&&B.ui.art&&B.phase==='fire'&&B.art){if(!inMap(B.map,h.q,h.r))return;const t=B.ui.artT;if(t&&t.q===h.q&&t.r===h.r){artStrike(h);return;}B.ui.artT={q:h.q,r:h.r};B.airFx=artArea(h);updUI();draw();return;}
  _th(h);};}
{const _uu=updUI;updUI=function(){
  _uu();if(!B||!B.art||B.phase!=='fire')return;
  const sh=$('#sheet');if(!sh)return;const o=B.art,used=o.used===B.turn,on=!!B.ui.art,w=WPN[o.k];
  const warn=on&&B.ui.artT?artArea(B.ui.artT).filter(x=>{const u=unitAt(x.q,x.r);return u&&u.side==='p';}).length:0;
  sh.insertAdjacentHTML('afterbegin',`<div class="card" style="margin-bottom:8px"><b>${TX('Artillería de apoyo','Artillery support','Artillerieunterstützung')}</b> <span class="sub">${esc(w.n)} · ${o.n} ${TX('salva(s)','salvo(es)','Salve(n)')}${o.fired?' · '+o.kills+' '+TX('bajas','kills','Verluste'):''}</span>
  ${o.n>0?(used?`<div class="sub">${TX('Ya has disparado este turno.','Already fired this turn.','Bereits gefeuert.')}</div>`:`<div class="btns" style="margin:4px 0"><button class="btn sm ${on?'on':''}" data-act="artsel">${on?TX('Cancelar','Cancel','Abbrechen'):TX('Pedir salva','Call salvo','Salve anfordern')}</button>${on&&B.ui.artT?`<button class="btn sm pri" data-act="artgo">${TX('Fuego','Fire','Feuer')}</button>`:''}</div>${on?`<div class="sub">${TX('Toca el hexágono objetivo y confirma.','Tap the target hex, then confirm.','Zielhex antippen.')}${warn?` <b class="bad">${warn} ${TX('unidad(es) propia(s) en la zona','friendly unit(s) in the area','eigene Einheit(en) im Gebiet')}</b>`:''}</div>`:''}`):''}</div>`);
};}
{const _aa=typeof airAfter==='function'?airAfter:null;airAfter=function(lines){
  if(_aa)_aa(lines);
  if(B&&B.art&&B.art.fired){const c=B.art.cost;S.cb-=c;lines.push(`${TX('Artillería de apoyo','Artillery support','Artillerieunterstützung')}: ${B.art.fired} ${TX('salva(s)','salvo(es)','Salve(n)')}, ${B.art.kills} ${TX('bajas','kills','Verluste')}. ${TX('Coste','Cost','Kosten')}: ${fmt(c)} C.`);}
};}
Object.assign(ACT,{
  artk(d){ARTK=ARTK===d.k?'':d.k;if(ARTK&&!ARTN)ARTN=2;if(!ARTK)ARTN=0;window.ARTK=ARTK;window.ARTN=ARTN;deployModal();},
  artn(d){ARTN=clamp(ARTN+(+d.d),0,ARTMAX);window.ARTN=ARTN;deployModal();},
  artsel(){if(!B||!B.art||B.phase!=='fire')return;B.ui.art=!B.ui.art;B.ui.artT=null;B.ui.orb=false;B.ui.air=null;B.airFx=null;updUI();draw();},
  artgo(){if(B&&B.ui.art&&B.ui.artT)artStrike(B.ui.artT);},
  artok(){closeModal();if(!B)return;const r=checkEnd();if(r){endBattle(r);flushReport();return;}updUI();draw();}
});
