/* ================= electrónica de combate (Fase 2) =================
   Reglas: Total Warfare (Módulo RÉB/ECM, C3, Artemis IV, Narc, AMS, TAG, computadora de adquisición de blancos) y Compendium. */
const ECM_R=6;                       // radio de la burbuja del módulo ECM
const hasEq=u=>!u.kind&&u.d&&u.d.eq&&u.d.eq.length>0;
/* ¿está u dentro de la burbuja de un ECM enemigo operativo? */
function ecmOn(u){
  if(typeof B==='undefined'||!B||u.kind==='bld')return false;
  for(const e of B.units){if(e.side===u.side||e.kind||!isAlive(e)||!hasEq(e))continue;if(hdist(e,u)<=ECM_R&&eqOK(e,'ECM'))return true;}
  return false;
}
/* Artemis IV y Narc quedan anulados si el atacante o el blanco están dentro de una burbuja ECM enemiga */
const ecmCuts=(a,t)=>ecmOn(t)||ecmOn(a);
/* Artemis IV: cada sistema cubre un lanzador de LRM/SRM de su misma ubicación (por orden) */
function artFor(a,wi){
  if(!hasEq(a))return false;const [k,loc]=a.d.wp[wi],f=WPN[k].fam;if(f!=='lrm'&&f!=='srm')return false;
  let n=0;a.d.eq.forEach((e,j)=>{if(e[0]==='ART'&&e[1]===loc&&eqOK(a,'ART',j))n++;});if(!n)return false;
  let r=0;for(let i=0;i<a.d.wp.length;i++){const [k2,l2]=a.d.wp[i],f2=WPN[k2].fam;if(l2===loc&&(f2==='lrm'||f2==='srm')){if(i===wi)break;r++;}}
  return r<n;
}
/* C3: red de la banda; los miembros usan la distancia del miembro más cercano con línea de visión al blanco */
function c3Members(side){
  if(typeof B==='undefined'||!B)return [];
  const L=B.units.filter(u=>u.side===side&&!u.kind&&isAlive(u)&&hasEq(u)&&(eqOK(u,'C3M')||eqOK(u,'C3S'))&&!ecmOn(u));
  return L.some(u=>eqOK(u,'C3M'))?L.slice(0,12):[];
}
function c3Dist(a,t){
  if(!hasEq(a)||a.side===t.side)return null;const net=c3Members(a.side);if(!net.includes(a))return null;
  let best=null;for(const m of net){if(m===a)continue;const d=hdist(m,t);if(best!==null&&d>=best)continue;if(losInfo(m,t).block)continue;best=d;}
  return best;
}
/* AMS: reduce en 2 el resultado de la tabla de clúster; una vez por turno y por sistema; gasta 1 de munición y genera 1 de calor */
function amsDefend(t,w,rec){
  if(!hasEq(t)||!(w.fam==='lrm'||w.fam==='srm'||w.fam==='mrm'||w.fam==='atm'))return false;
  const key=t.d.clan?'CAMS':'AMS',used=t.amsUsed||(t.amsUsed={}),tn=B.turn;
  for(let j=0;j<t.d.eq.length;j++){
    if(t.d.eq[j][0]!=='AMS'||!eqOK(t,'AMS',j)||used[j]===tn)continue;
    const ix=ammoIdx(t,key);if(ix<0)continue;
    if(rec){t.ammo[ix]--;used[j]=tn;t.turnHeat+=1;}return true;}
  return false;
}
/* TAG: el observador designa un blanco antes de la fase de fuego; los LRM aliados (munición semiguiada) reducen en 2 el modificador por movimiento del blanco */
function tagRange(a){return EQ.TAG.r;}
function tagResolve(){
  const done=new Set();
  for(const d of B.decl){
    const a=U(d.a),t=U(d.t);if(!a||!t||!hasEq(a)||!eqOK(a,'TAG')||t.kind==='inf'||done.has(a.id+'>'+t.id))continue;done.add(a.id+'>'+t.id);
    const R=hdist(a,t),r=tagRange(a);if(R>r[2])continue;const los=losInfo(a,t);if(los.block)continue;
    const need=a.pilot.g+moveMods(a,t).reduce((s,p)=>s+p[1],0)+(R<=r[0]?0:R<=r[1]?2:4)+(los.mod||0);
    const roll=r2(),ok=roll>=need;blogl(`${ln(a)} TAG → ${ln(t)}: ${ok?'blanco designado':'falla'} (${roll}/${need}).`);
    if(ok)t.tagTurn=B.turn;
  }
}
