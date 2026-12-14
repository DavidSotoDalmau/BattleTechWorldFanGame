/* ================= Fase 3b: niebla de guerra, unidades ocultas y sondas activas =================
   Reglas: Compendium p.89 y Total Warfare «Cat and Mouse» (p.259). El jugador solo ve a los enemigos que alguna unidad suya detecta:
   línea de visión dentro del alcance de sensores (FOG_R), o sonda activa (Beagle IS 4 / Clan 5 hex; no atraviesa la burbuja ECM enemiga).
   Una unidad oculta (emboscada) solo se ve por sonda, o cuando se mueve, dispara o un enemigo termina su movimiento adyacente a ella. */
const FOG_R=20;
function probeR(s){
  if(!hasEq(s)||!canAct(s))return 0;
  for(let j=0;j<s.d.eq.length;j++)if(s.d.eq[j][0]==='BAPI'&&eqOK(s,'BAPI',j))return EQ.BAPI.rad[s.d.clan?'clan':'is'];
  return 0;
}
/* ¿detecta la unidad s a u? (devuelve 'probe', 'sight' o '') */
function detects(s,u){
  const d=hdist(s,u),pr=probeR(s);
  if(pr&&d<=pr&&u.kind!=='inf'&&!ecmOn(s)&&!losInfo(s,u).block)return 'probe';
  if(u.hid)return '';
  if(d<=FOG_R&&!losInfo(s,u).block)return 'sight';
  return '';
}
function vis(u){
  if(typeof B==='undefined'||!B||!B.fog||u.side!=='e'||u.dead||u.kind==='bld')return true;
  for(const s of B.units){if(s.side!=='p'||!isAlive(s)||s.retired||s.kind==='bld')continue;if(detects(s,u)){u.lk={q:u.q,r:u.r};return true;}}
  return false;
}
/* movimiento y fuego delatan a las unidades ocultas */
function revealHid(u,why){if(!u.hid)return;u.hid=false;u.lk={q:u.q,r:u.r};blog(`<b class="warn">¡${ln(u)} sale de su escondite${why?' ('+why+')':''}!</b>`);}
/* CityTech p.40: unidad oculta dispara a quemarropa a quien pasa a su lado: TN 4 fijo, sin movimiento/terreno/alcance, sin físicos.
   Solo armas de daño directo (no misiles ni de mínimo); una sola descarga antes de revelarse. */
function pbShot(u,t){
  if(!u.hid||!isAlive(u)||!isAlive(t)||u.kind||!u.d||!u.d.wp)return 0;let n=0;
  blog(`<b class="warn">${ln(u)} dispara a quemarropa a ${ln(t)} desde su escondite.</b>`);
  u.d.wp.forEach((w,i)=>{const k=Array.isArray(w)?w[0]:w,W=WPN[k];if(!W||W.cl||W.min>1||(u.wout&&u.wout.includes(i)))return;
    const roll=r2(),ok=roll>=4;blogl(`${ln(u)} ${W.n}: ${roll} (necesita 4) ${ok?'impacta':'falla'}.`);
    if(ok){hitAt(t,sideOf(u,t),W.dmg,false,k);n++;}});
  return n;
}
function revealAdjacent(){
  for(const u of B.units){if(!u.hid||!isAlive(u))continue;
    const adj=B.units.filter(s=>s.side==='p'&&isAlive(s)&&!s.kind&&hdist(s,u)<=1);
    if(adj.length){pbShot(u,adj[0]);revealHid(u,'un enemigo termina su movimiento a su lado');}
    else if(B.units.some(s=>s.side==='p'&&isAlive(s)&&detects(s,u)==='probe'))revealHid(u,'detectada por la sonda activa');}
}
