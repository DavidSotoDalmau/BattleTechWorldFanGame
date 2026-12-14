/* ================= Fuego, humo y viento (CityTech, reglas opcionales pp. 37-38) =================
   Inicio: lanzallamas que impacta a un blanco en bosque o edificio; tras un disparo fallido con arma incendiaria (energía, misiles de 3+ tubos, lanzallamas)
   2-3 prende el hex (11-12 despeja el bosque); impactos a edificios: lanzallamas 4+, energía 7+, misiles 9+ (+0/+1/+2/+3 según el edificio).
   Propagación (fase final de cada turno): 7+ al hex a sotavento, 9+ a los dos hexes contiguos a éste. No entra en roca ni agua.
   Efectos: 5 de calor al terminar el turno en un hex en llamas, 2 al salir o atravesarlo; humo 3 hexes a sotavento (+2 a impactar desde o hacia un hex con humo);
   un edificio en llamas pierde 2 de FC por turno. Duración (regla de juego, no oficial): bosque 3+1D6 turnos y queda despejado, terreno abierto 2 turnos.
   Interruptor: B.fire (botón 🔥). */
const fireOnB=()=>!!(B&&B.fire&&B.map);
function fireInit(){B.fire=window.FIRE!==false;B.fx={};B.wind=rnd(6);B.smoke=null;if(B.fire)blog(`Viento: sopla hacia ${['el norte','el noreste','el sureste','el sur','el suroeste','el noroeste'][B.wind]}. Los fuegos se propagarán en esa dirección.`);}
const fireAt=(q,r)=>fireOnB()&&B.fx&&B.fx[hk(q,r)];
const fireBurnable=t=>t==='c'||t==='lw'||t==='hw'||isBld(t)||t==='ro'&&false||t==='rd'||t==='ru';
function fireStart(q,r,why){
  if(!fireOnB()||!inMap(B.map,q,r))return false;const k=hk(q,r),t=B.map.t[k]||'c';
  if(B.fx[k]||!fireBurnable(t)||t==='rd'||t==='ru')return false;
  B.fx[k]={t:isBld(t)?99:(t==='c'?2:3+d6()),n:0};B.smoke=null;
  blog(`<b class="bad">¡Fuego!</b> ${why||'Se declara un incendio.'}`);return true;
}
/* un impacto o fallo contra t con el arma w */
function fireShot(t,w,hit){
  if(!fireOnB()||!w)return;
  const k=hk(t.q,t.r),tt=B.map.t[k]||'c',kind=w.fl?'fl':(w.cl>=3&&['lrm','srm','ssrm','mrm','atm'].includes(w.fam))?'mi':(!w.cl&&w.heat>0&&!w.am&&!w.inf)?'en':null;
  if(!kind)return;
  if(t.kind==='bld'||isBld(tt)){
    if(!hit)return;const bm=BLD[tt]?BLD[tt].fm:0,roll=r2(),need=(kind==='fl'?4:kind==='en'?7:9)+bm;
    if(roll>=need)fireStart(t.q,t.r,'el impacto prende el edificio ('+roll+'/'+need+').');return;}
  if(!t.kind||t.kind){
    if(!hit){const roll=r2();if(roll<=3&&(tt==='lw'||tt==='hw'))fireStart(t.q,t.r,'un disparo fallido prende el bosque.');else if(roll>=11&&(tt==='lw'||tt==='hw')){B.map.t[k]='c';blog(`Un disparo fallido despeja el bosque en ${ln(t)}.`);B.smoke=null;}return;}
    if(kind==='fl'&&(tt==='lw'||tt==='hw'))fireStart(t.q,t.r,'el lanzallamas prende el bosque.');}
}
/* sotavento: dirección de DIRS */
const fireDown=(q,r,d)=>({q:q+DIRS[d][0],r:r+DIRS[d][1]});
function smokeSet(){
  if(B.smoke)return B.smoke;const S=new Set();if(!fireOnB()){B.smoke=S;return S;}
  for(const k in B.fx){const [q,r]=k.split(',').map(Number);let h={q,r};S.add(k);for(let i=0;i<3;i++){h=fireDown(h.q,h.r,B.wind);if(inMap(B.map,h.q,h.r))S.add(hk(h.q,h.r));}}
  return B.smoke=S;
}
const inSmoke=u=>fireOnB()&&smokeSet().has(hk(u.q,u.r));
/* fase final del turno: propagación y desgaste */
function fireTurn(){
  if(!fireOnB()||!B.fx)return;const keys=Object.keys(B.fx),add=[];
  for(const k of keys){
    const f=B.fx[k],[q,r]=k.split(',').map(Number),t=B.map.t[k]||'c';f.n++;
    if(isBld(t)){const bd=B.map.bd&&B.map.bd[k];if(bd){const c0=bd.cf;bd.cf=Math.max(0,bd.cf-2);blogl(`El edificio en llamas pierde FC ${c0}→${bd.cf}.`);if(bd.cf<=0){delete B.fx[k];B.smoke=null;bldCollapse(k,c0);continue;}}}
    const dn=fireDown(q,r,B.wind),side=[fireDown(dn.q,dn.r,(B.wind+2)%6),fireDown(dn.q,dn.r,(B.wind+4)%6)];
    const tryHex=(h,need)=>{if(!inMap(B.map,h.q,h.r))return;const hk_=hk(h.q,h.r),tt=B.map.t[hk_]||'c';if(B.fx[hk_]||add.some(a=>a.k===hk_))return;if(!fireBurnable(tt)||tt==='rd'||tt==='ru'&&false)return;
      const roll=r2();if(roll>=need+(isBld(tt)?(BLD[tt].fm||0):0))add.push({k:hk_,tt});};
    tryHex(dn,7);for(const h of side)tryHex(h,9);
    if(!isBld(t)&&f.n>=f.t){delete B.fx[k];if(t==='lw'||t==='hw')B.map.t[k]='c';B.smoke=null;}
  }
  for(const a of add){B.fx[a.k]={t:isBld(a.tt)?99:(a.tt==='c'?2:3+d6()),n:0};blogl(`El fuego se propaga a un hex de ${isBld(a.tt)?'edificio':a.tt==='c'?'terreno abierto':'bosque'}.`);}
  if(add.length)B.smoke=null;
}
/* movimiento: 2 de calor por cada hex en llamas atravesado o abandonado (el hex final cuenta como 5 en la fase de calor) */
function fireMove(u,q0,r0,ph){
  if(!fireOnB()||u.kind||u.moved==='jump')return;
  const seq=[{q:q0,r:r0},...ph.filter(h=>h.q!==q0||h.r!==r0)];let n=0;
  for(let i=0;i<seq.length;i++){if(!B.fx[hk(seq[i].q,seq[i].r)])continue;if(i===seq.length-1&&seq.length>1)continue;n++;}
  if(n){u.turnHeat+=2*n;blog(`${ln(u)} atraviesa fuego: +${2*n} de calor.`);}
}
function fireHeat(u){
  if(!fireOnB()||u.kind||!B.fx[hk(u.q,u.r)])return 0;blog(`${ln(u)} está en un hex en llamas: +5 de calor.`);return 5;
}
