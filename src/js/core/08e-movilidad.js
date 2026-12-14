/* ================= Fase 4: MASC, Miómero de triple fuerza (TSM) y hacha =================
   Compendium: MASC — correr a 2× los ODs de andar; tirada 2D6 al terminar el movimiento (umbral 3,4,6,10 y fallo automático),
   el umbral baja un nivel por turno sin usarlo; si falla, las piernas sufren daño y el mech puede caer.
   TSM — con calor ≥9: +1 OD, ignora el −1 OD del calor y duplica el daño de los ataques físicos.
   Hacha — daño techo(toneladas/5), usa la tabla de puñetazo, ocupa un brazo. */
const MASC_T=[3,4,6,10,13];
function hasMasc(u){return !u.kind&&hasEq(u)&&eqOK(u,'MASC');}
function hasTSM(u){return !u.kind&&hasEq(u)&&eqOK(u,'TSM');}
const tsmOn=u=>hasTSM(u)&&u.heat>=9;
const tsmX=u=>tsmOn(u)?2:1;
const mascNeed=u=>MASC_T[Math.min(MASC_T.length-1,u.mascN||0)];
function hatchArm(u){
  if(u.kind||!hasEq(u))return null;
  for(let j=0;j<u.d.eq.length;j++){const [k,loc]=u.d.eq[j];if(k!=='HATCH'||(loc!=='LA'&&loc!=='RA')||!eqOK(u,'HATCH',j)||u.gone[loc])continue;
    if(critItems(u,loc,'act').some(x=>x.k==='shoulder'))continue;return loc;}
  return null;
}
/* se llama al terminar el movimiento: comprobación de MASC */
function mascCheck(u){
  if(!u.mascOn)return;u.mascOn=false;
  if(u.moved!=='run'||u.hexes<1)return;
  const need=mascNeed(u),rr=r2();u.mascUsed=true;
  chk(u,'MASC (umbral '+need+')',need,LD.slice(),rr,'funciona','falla');
  u.mascN=(u.mascN||0)+1;
  if(rr>=need)return;
  blog(`<b class="bad">${ln(u)}: ¡falla el MASC!</b> Las piernas sufren daños.`);
  for(const l of ['LL','RL'])if(!u.gone[l])applyDmg(u,l,false,2,{pierce:true});
  if(isAlive(u)&&!u.prone)psr(u,0,'fallo de MASC');
}
function mascNewTurn(){
  for(const u of B.units){if(u.kind)continue;if(!u.mascUsed&&u.mascN>0)u.mascN--;u.mascUsed=false;u.mascOn=false;}
}
