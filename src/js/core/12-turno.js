/* ================= bucle de turno ================= */
function newTurn(){
  if(typeof fireTurn==='function'&&B.turn>0)fireTurn();
  B.turn++;B.decl=[];B.pdecl=[];
  breakdownRoll();breakdownApply();
  for(const u of B.units)if(u.stun>0)u.stun--;
  if(typeof mascNewTurn==='function')mascNewTurn();
  for(const u of B.units){u.tw=0;u.done=false;u.mv=false;u.mpUsed=0;u.moved='stand';u.hexes=0;u.mpLeft=0;u.turnHeat=0;u.dmgPhase=0;}
  const tries=[],ib=initBonus();let pa,pb;
  do{const a=[d6(),d6()],b=[d6(),d6()];tries.push([a,b]);pa=a[0]+a[1]+ib+(typeof arInitMod==='function'?arInitMod('p'):0);pb=b[0]+b[1]+(typeof arInitMod==='function'?arInitMod('e'):0);}while(pa===pb);
  B.init={p:pa,e:pb};B.first=pa<pb?'p':'e';B.phase='move';B.ui.sel=null;B.ui.reach=null;B.ui.mode=null;B.ui.tgt=null;
  evt({k:'init',turn:B.turn,tries,first:B.first,bonus:ib});
  blogl(`<i>— Turno ${B.turn}: iniciativa ${pa} (tú) / ${pb} (enemigo). ${B.first==='p'?'Mueves primero.':'El enemigo mueve primero.'}</i>`);
  if(B.first==='e'){if(B.quick)aiMoveSide('e');else B.pendingAI=true;}
}
function endMove(){
  for(const u of B.units.filter(x=>x.side==='p'&&isAlive(x)&&!x.done&&x.mv))finishMove(u);
  for(const u of B.units.filter(x=>x.side==='p'&&x.ai&&isAlive(x)&&!x.done))aiMoveUnit(u);
  for(const u of B.units.filter(x=>x.side==='p'&&isAlive(x)&&!x.done)){u.moved='stand';}
  if(B.first==='p')aiMoveSide('e');
  revealAdjacent();
  if(typeof arMoveNeutral==='function')arMoveNeutral();
  B.phase='fire';B.ui.sel=null;B.ui.reach=null;B.ui.mode=null;B.ui.tgt=null;
  blogl(`<i>— Fase de fuego —</i>`);
  if(typeof arFire==='function')arFire();
}
function afterFire(){
  const r=checkEnd();if(r)return endBattle(r);
  const any=B.units.some(a=>isAlive(a)&&((!a.kind)||infCan(a))&&B.units.some(t=>t.side!==a.side&&isAlive(t)&&!t.kind&&!t.on&&hdist(a,t)===1))||B.units.some(t=>t.swarm&&t.swarm.length&&isAlive(t));
  B.phase='phys';B.ui.sel=null;B.ui.tgt=null;
  if(!any)afterPhys();
  else{blogl('<i>— Fase de cuerpo a cuerpo: elige tu mech, toca un enemigo adyacente y pulsa el ataque —</i>');
    const am=B.units.find(a=>a.side==='p'&&!a.ai&&!a.kind&&isAlive(a)&&B.units.some(t=>t.side!==a.side&&isAlive(t)&&!t.kind&&!t.on&&hdist(a,t)===1));
    if(am){B.ui.sel=am.id;const en=B.units.find(t=>t.side!==am.side&&isAlive(t)&&!t.kind&&!t.on&&hdist(am,t)===1);if(en){B.ui.tgt=en.id;B.ui.info=en.id;}}}
}
function afterPhys(){
  const r=checkEnd();if(r)return endBattle(r);
  heatPhase();
  if(typeof arEndPhase==='function')arEndPhase();
  const r2_=checkEnd();if(r2_)return endBattle(r2_);
  if(B.mission.obj==='survive'&&B.turn>=B.mission.turns)return endBattle('win');
  if(B.mission.obj==='dem'&&B.turn>=B.mission.turns)return endBattle('timeout');
  if((B.mission.obj==='pat'||B.mission.obj==='base')&&B.turn>=B.mission.turns)return endBattle('timeout');
  if(B.mission.obj!=='cache'&&B.turn>=(B.mission.big?40:30))return endBattle('timeout');   // el depósito de la Liga Estelar no tiene límite de turnos (los refuerzos ya están acotados)
  newTurn();
}
function checkEnd(){
  const pm=B.units.some(u=>u.side==='p'&&!u.ai&&isAlive(u)),pa=B.units.some(u=>u.side==='p'&&isAlive(u)),p=pm||pa,e=B.units.some(u=>u.side==='e'&&isAlive(u));
  if(B.mission.obj==='dem'&&B.mission.tgt&&!(B.map.bd&&B.map.bd[B.mission.tgt]))return 'win';
  if(B.mission.wps&&B.mission.wps.every(w=>w.done))return 'win';
  if(B.mission.objs&&typeof baseCheck==='function'){const r=baseCheck();if(r)return r;}
  if(!e&&!B.mission.wps)return 'win';
  if(!pm&&B.units.some(u=>u.side==='p'&&!u.ai&&u.retired&&!u.dead))return 'retreat';
  if(!pm&&pa&&!B.autoNote){B.autoNote=true;blog('<b class="warn">Tu mech ha caído.</b> Las unidades que siguen en pie continúan el combate por su cuenta; pulsa los botones de fase para avanzar.');}
  if(!p)return B.units.some(u=>u.side==='p'&&u.retired&&!u.dead)?'retreat':'lose';
  return null;
}

