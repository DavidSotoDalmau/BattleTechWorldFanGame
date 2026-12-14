/* ================= IA enemiga avanzada (ronda de mejoras) =================
   - Disparos apuntados: con computadora de adquisición de blancos, apunta a la localización casi destruida (cabeza, torso central o un miembro sin blindaje).
   - TAG: las unidades con TAG sin armas útiles marcan al blanco principal de su bando para los LRM semiguiados.
   - Artillería enemiga fuera del mapa en dificultades altas: una salva por turno desde el turno 3 sobre un jugador que vea una unidad enemiga (puede desviarse y dañar a los suyos). */
function aiAim(u,t,ws){
  if(!hasEq(u)||!eqOK(u,'TC')||t.kind||!ws||ws.length<2)return '';
  const dir=ws.filter(i=>WPN[u.d.wp[i][0]].direct).length;if(dir<2)return '';
  const L=['H','CT','LT','RT','LA','RA','LL','RL'];let best='',bs=99;
  for(const l of L){if(t.gone&&t.gone[l])continue;const a=(t.ar[l]||0),i=(t.is[l]||0);if(i<=0)continue;
    const s=a+i,lim=l==='H'?6:l==='CT'?12:8;if(s<=lim&&s<bs){bs=s;best=l;}}
  return best;
}
function aiTag(side){
  const tags=B.units.filter(u=>u.side===side&&(side!=='p'||u.ai)&&!u.kind&&canAct(u)&&hasEq(u)&&eqOK(u,'TAG')&&!B.decl.some(d=>d.a===u.id));
  for(const u of tags){
    const lrm=B.units.some(a=>a.side===side&&a!==u&&canAct(a)&&!a.kind&&a.d.wp.some(([k])=>WPN[k].fam==='lrm'&&!WPN[k].st));
    const prim=B.decl.find(d=>U(d.a)&&U(d.a).side===side&&d.ws.some(i=>{const k=U(d.a).d.wp[i][0];return WPN[k].fam==='lrm';}));
    let t=prim?U(prim.t):null;
    if(!t||!isAlive(t)||hdist(u,t)>tagRange(u)[2]||losInfo(u,t).block){t=null;if(!lrm)continue;
      let bd=99;for(const f of foesOf(u)){const d=hdist(u,f);if(d<=tagRange(u)[2]&&d<bd&&!losInfo(u,f).block){bd=d;t=f;}}}
    if(t&&t.kind!=='inf')B.decl.push({a:u.id,t:t.id,ws:[],aim:''});
  }
}
/* artillería enemiga */
function eartInit(c,mt,cln){
  if(!B||cln||mt.urban||B.quick)return;
  const df=c.df||0,p=[0,.2,.4,.55][Math.min(3,df)];if(Math.random()>p)return;
  const k=pick(df>=2?['SNIP','ARIV','LTOM','THUMP']:['THUMP','SNIP']);
  B.eart={k,n:3+rnd(3),used:-1};
  blog(`<b class="warn">Inteligencia:</b> el enemigo cuenta con apoyo de artillería (${esc(WPN[k].n)}). Evita quedarte quieto a la vista de sus unidades.`);
}
function eartFire(){
  const o=B.eart;if(!o||o.n<=0||B.turn<3||o.used===B.turn||Math.random()>.6)return;
  const spots=B.units.filter(u=>u.side==='e'&&isAlive(u));
  let cand=[];
  for(const p of B.units){if(p.side!=='p'||!isAlive(p)||p.on||p.kind==='bld')continue;
    const sp=spots.find(s=>hdist(s,p)<=OBS_R&&!losInfo(s,p).block);if(!sp)continue;
    const near=B.units.some(e=>e.side==='e'&&isAlive(e)&&hdistP(e,p)<=1);
    cand.push({p,sp,near});}
  cand=cand.filter(c=>!c.near);if(!cand.length)return;
  const pick_=cand.sort((a,b)=>(a.p.moved==='stand'?-1:0)-(b.p.moved==='stand'?-1:0))[0],w=WPN[o.k],h=pick_.p;
  const base=9+Math.floor(Math.max(0,(pick_.sp.pilot.g||4)-4)/2),roll=r2();let c={q:h.q,r:h.r};
  o.n--;o.used=B.turn;
  blog(`<b class="bad">Artillería enemiga (${esc(w.n)})</b> abre fuego sobre la zona de ${ln(h)}.`);
  if(roll<base){const dd=DIRS[(d6()-1)%6],nn=d6();c={q:h.q+dd[0]*nn,r:h.r+dd[1]*nn};blog(`La salva se dispersa ${nn} hexágono(s).`);}
  if(!inMap(B.map,c.q,c.r)){blog('El proyectil cae fuera del mapa.');return;}
  const pseudo={q:c.q,r:c.r-9,side:'e',kind:'x',d:{n:w.n},pilot:{g:4,p:5,w:0}};
  const hexes=[{q:c.q,r:c.r,c:1},...DIRS.map(d=>({q:c.q+d[0],r:c.r+d[1],c:0}))].filter(x=>inMap(B.map,x.q,x.r));
  B.airFx=hexes.slice();
  for(const x of hexes){const dm=x.c?w.dmg:w.adj;if(!dm)continue;const t=unitAt(x.q,x.r);if(!t||t.on)continue;
    let rem=dm,n=0;const sd=sideOf(pseudo,t);while(rem>0&&isAlive(t)){const g=Math.min(5,rem);hitAt(t,sd,g,true);rem-=g;n+=g;}
    blog(`&nbsp;· ${ln(t)}: ${n} puntos de daño.`);}
}

/* Agachado (hull-down): el mech que no se ha movido en un hex elevado (nivel ≥1) se oculta tras el terreno: +1 al impacto para quien le dispara,
   impactos en piernas perdidos, y sus propias armas de piernas no disparan. Moverse lo anula. */
function canHullDown(u){return !!B&&!u.kind&&!u.prone&&!u.dead&&isAlive(u)&&u.hexes===0&&!u.mv&&!u.done&&lvlAt(B.map,u.q,u.r)>=1&&B.phase==='move';}
