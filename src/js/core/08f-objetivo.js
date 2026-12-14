/* ================= Fase 5: disparos apuntados (con computadora de adquisición de blancos) y cobertura parcial =================
   Disparo apuntado: +3 al TN (sustituye al −1 de la computadora); si impacta, 2D6 de 6 a 8 alcanzan la localización elegida.
   Cobertura parcial (TW): si el hex anterior al objetivo en la línea de fuego es 1 nivel más alto que el objetivo y el atacante no está más alto,
   +1 al impacto y los impactos en las piernas se pierden contra el terreno. */
const AIMLOCS=['','H','CT','LT','RT','LA','RA','LL','RL'];
function aimOf(a,t,w){
  if(!w.direct||t.kind||a.kind||typeof B==='undefined'||!B||!hasEq(a)||!eqOK(a,'TC'))return '';
  const dd=B.decl&&B.decl.find(x=>x.a===a.id&&x.t===t.id);if(dd&&dd.aim)return dd.aim;
  if(B.ui&&B.ui.aim&&B.ui.tgt===t.id&&B.ui.sel===a.id&&!(dd&&dd.aim===''))return B.ui.aim;
  return '';
}
function coverOf(a,t){
  if(t.kind||typeof B==='undefined'||!B||!B.map)return false;
  if(typeof wdepth==='function'&&wdepth(t.q,t.r)>=2)return true;
  if(t.hd&&t.moved==='stand')return true;
  const hl=hexLine(a,t);if(!hl.length)return false;const h=hl[hl.length-1];
  const lt=lvlAt(B.map,t.q,t.r),la=lvlAt(B.map,a.q,a.r),lh=lvlAt(B.map,h.q,h.r);
  return lh===lt+1&&la<=lt;
}
