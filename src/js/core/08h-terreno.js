/* ================= Terreno (ronda de mejoras): agua profunda y campos de minas =================
   Minas (Compendium, «Conventional Minefields»): una unidad terrestre que entra en un hex minado tira 2D6; con 7 o más pisa una mina:
   6 puntos de daño por el frente (mechs: tabla de patada) y el campo queda descubierto; sigue activo toda la partida.
   Agua: profundidad 1 (agua normal) y 2 (hexágonos rodeados de agua). Reglas de juego, no oficiales: en profundidad 1 el mech se enfría 1 punto por turno;
   en profundidad 2 se enfría 3, queda sumergido hasta el torso (cobertura parcial: +1 y los impactos en las piernas se pierden), no puede disparar con armas
   de las piernas y solo los mechs pueden entrar (+1 de coste); vehículos terrestres y la infantería no. */
function markDeep(M,all){
  M.wd={};
  for(const [q,r] of all){const k=hk(q,r);if(M.t[k]!=='wa')continue;let n=0;for(const d of DIRS){const q2=q+d[0],r2_=r+d[1];if(inMap(M,q2,r2_)&&M.t[hk(q2,r2_)]==='wa')n++;}if(n>=6&&Math.random()<.85)M.wd[k]=2;}
}
const wdepth=(q,r)=>{if(typeof B==='undefined'||!B||!B.map)return 0;const k=hk(q,r);return B.map.t[k]==='wa'?((B.map.wd&&B.map.wd[k])||1):0;};
function wCost(u,cost,nq,nr){
  if(wdepth(nq,nr)<2)return cost;
  if(u.kind==='inf'||(u.kind==='veh'&&u.d.mv!=='hv'))return 99;
  return u.kind?cost:cost+1;
}
function waterCool(u){if(u.kind||u.moved==='jump')return 0;const d=wdepth(u.q,u.r);return d>=2?3:d===1?1:0;}
/* campos de minas */
function genMines(M,mt){
  M.mines={};if(!mt||mt.urban||!['raid','amb','def','cdef'].includes(mt.id)||Math.random()>.4)return;
  const n=2+rnd(4),H=M.H;let tries=0;
  while(Object.keys(M.mines).length<n&&tries++<80){
    const x=2+rnd(Math.max(1,M.W-4)),y=4+rnd(Math.max(1,H-8)),h=fromOff(x,y),k=hk(h.q,h.r),t=M.t[k]||'c';
    if(BLD[t]||t==='wa'||t==='la'||t==='mt'||t==='sw')continue;const rr=Math.random(),ty=rr<.55?'conv':rr<.75?'cmd':'vib';M.mines[k]={own:'e',known:false,ty,set:ty==='vib'?(2+rnd(8))*10:0};
  }
}
const mineAt=(q,r)=>B&&B.map&&B.map.mines&&B.map.mines[hk(q,r)];
function pathHexes(st){const L=[];for(let s=st;s&&s.prev;s=s.prev)L.push({q:s.q,r:s.r});L.reverse();return L.filter((h,i)=>!(i&&L[i-1].q===h.q&&L[i-1].r===h.r));}
/* minas especiales: telecomandadas (cmd) y vibratorias (vib). Reglas de juego, valores aproximados:
   cmd: el campo enemigo se detona al entrar un jugador (10 de daño en grupos de 5) y se agota;
   vib: se dispara si una unidad de masa ≥ ajuste (20-90 t) entra en su hex o en uno adyacente; daño = ajuste/5 en grupos de 5 y se agota. */
function mineBlast(u,dm){
  if(u.kind==='inf'||u.kind==='veh'){let rem=dm;while(rem>0&&isAlive(u)){const g=Math.min(5,rem);hitAt(u,'front',g,true);rem-=g;}}
  else{let rem=dm;while(rem>0&&isAlive(u)){const g=Math.min(5,rem),loc=d6()<=3?'RL':'LL';applyDmgTracked(u,loc,false,g);rem-=g;}}
}
function mineCheck(u,hexes){
  if(!B||!B.map||!B.map.mines||u.kind==='bld')return;
  const tons=u.kind==='inf'?1:(u.d&&u.d.t)||0;
  for(const h of hexes){
    if(!isAlive(u))return;
    const cand=[[h.q,h.r,0],...DIRS.map(d=>[h.q+d[0],h.r+d[1],1])];
    for(const [q,r,adj] of cand){
      const k=hk(q,r),m=B.map.mines[k];if(!m||!isAlive(u))continue;if(!m.ty)m.ty='conv';
      if(u.side==='e'&&m.ty!=='conv')continue;
      if(m.ty==='vib'){if(tons<m.set)continue;m.known=true;blog(`<b class="bad">¡Vibrominas!</b> ${ln(u)} activa un campo (${m.set} t).`);mineBlast(u,Math.round(m.set/5));delete B.map.mines[k];continue;}
      if(adj)continue;
      if(m.ty==='cmd'){blog(`<b class="bad">¡Mina telecomandada!</b> el enemigo detona el campo bajo ${ln(u)}.`);mineBlast(u,10);delete B.map.mines[k];continue;}
      const roll=r2();
      if(roll<7)continue;
      m.known=true;blog(`<b class="bad">¡${ln(u)} pisa una mina!</b> (${roll})`);
      if(u.kind==='inf'||u.kind==='veh')hitAt(u,'front',6,true);
      else{const loc=d6()<=3?'RL':'LL';applyDmgTracked(u,loc,false,6);}
    }
  }
}
