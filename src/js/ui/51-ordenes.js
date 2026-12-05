/* ====== ÓRDENES EN COMBATE: todo lo que no sea tu mech puede actuar de forma autónoma ======
   Cada unidad aliada (excepto el mech del protagonista) puede ponerse en Manual o en Autónomo con una orden de
   comportamiento: agresivo, defensivo (se queda cerca de ti), apoyo (cubre al que mandas) o retirada. La IA mueve,
   dispara y combate cuerpo a cuerpo según la orden. */
const ORDS=[['man',L3('Manual (tú)','Manual (you)','Manuell (du)')],['agg',L3('Agresivo','Aggressive','Aggressiv')],['def',L3('Defensivo','Defensive','Defensiv')],['sup',L3('Apoyo','Support','Unterstützung')],['ret',L3('Retirada','Retreat','Rückzug')]];
const ordPC=u=>!!(u.mech&&typeof pcMech==='function'&&u.mech===pcMech());
const ordLocked=u=>{const k=typeof cr==='function'?cr():null;return !!(k&&crRank(k)===0&&!ordPC(u));};
function ordModal(){
  if(!B||B.over)return;
  const us=B.units.filter(u=>u.side==='p'&&isAlive(u)&&!ordPC(u));
  const rows=us.map(u=>{const cur=u.ai?(u.ord||'agg'):'man',lock=ordLocked(u);
    return `<div class="rowh" style="padding:4px 0"><div><b>${esc(uname(u))}</b> <span class="sub">${Math.round(hpOf(u)*100)} %</span></div><select data-act="bsetord" data-chg="1" data-id="${u.id}">${ORDS.filter(o=>!(lock&&o[0]==='man')).map(([k,n])=>`<option value="${k}"${cur===k?' selected':''}>${esc(LT(n))}</option>`).join('')}</select></div>`;}).join('');
  modal(`<h3>${LT(L3('Órdenes a tus unidades','Orders to your units','Befehle an deine Einheiten'))}</h3><p class="sub">${LT(L3('Tu mech siempre lo mandas tú. Las demás unidades pueden actuar solas: Agresivo ataca al enemigo más cercano, Defensivo se queda cerca de ti, Apoyo cubre al que mandas y Retirada huye hacia el borde del mapa.','You always command your own mech. The other units can act on their own: Aggressive hits the nearest enemy, Defensive stays near you, Support covers whoever you command and Retreat runs for the map edge.','Deinen Mech führst du immer selbst. Die anderen Einheiten können selbstständig handeln: Aggressiv greift den nächsten Feind an, Defensiv bleibt in deiner Nähe, Unterstützung deckt den, den du führst, und Rückzug flieht zum Kartenrand.'))}</p>${rows||`<div class="sub">${LT(L3('No tienes más unidades.','You have no other units.','Du hast keine weiteren Einheiten.'))}</div>`}<div class="btns last"><button class="btn pri" data-act="close">${LT(L3('Hecho','Done','Fertig'))}</button></div>`);
}
Object.assign(ACT,{
  bord(){ordModal();},
  bsetord(d,el){
    const u=B&&U(+d.id);if(!u||u.side!=='p')return;const v=el.value;
    if(v==='man'){if(ordLocked(u)){ordModal();return;}u.ai=false;u.ord=null;}
    else{
      if(!u.ai&&!B.units.some(x=>x!==u&&x.side==='p'&&!x.ai&&isAlive(x))){toast(LT(L3('Debe quedar al menos una unidad bajo tu mando.','At least one unit must stay under your command.','Mindestens eine Einheit muss unter deinem Befehl bleiben.')));return;}
      u.ai=true;u.ord=v;if(B.ui.sel===u.id)B.ui.sel=null;B.ui.reach=null;B.ui.mode=null;
    }
    blog(`${uname(u)}: ${LT(ORDS.find(o=>o[0]===v)[1])}.`);updUI();draw();ordModal();
  }
});
