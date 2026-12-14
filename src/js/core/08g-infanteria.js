/* ================= Fase 6: ataques de infantería anti-mech y armadura de combate (Compendium: Leg Attacks / Swarm Attacks) =================
   Adaptación: las reglas oficiales piden estar en el mismo hex que el mech; aquí el ataque se declara desde un hex adyacente en la fase de cuerpo a cuerpo.
   Ataque a las piernas: TN según tropas activas; 1D6 elige pierna (1-3 izq., 4-6 der.); 2D6 ≤7: 4 de daño; si no, 4 de daño y tirada de críticos.
   Enjambre: si acierta, la unidad se agarra al mech (no se puede apuntar a ella); en cada fase de fuego siguiente ataca automáticamente
   (tabla de localización de enjambre). El mech intenta sacudírsela en la misma fase (2 golpes con +4; si falla, se golpea a sí mismo) y al caer la suelta (11 de daño). */
const SWARM_LOC={2:['H',0],3:['CT',1],4:['RT',1],5:['RT',0],6:['RA',0],7:['CT',0],8:['LA',0],9:['LT',0],10:['LT',1],11:['CT',1],12:['H',0]};
function infCan(u){return !!u&&u.kind==='inf'&&isAlive(u)&&!u.on&&canAct(u)&&u.n>=1&&!!(u.d.clan||u.d.abm);}
function infTN(u,type){
  const n=u.n,bt=u.d.n0<=6;
  if(type==='leg'){if(bt)return n>=4?4:n===3?6:n===2?10:n===1?12:null;return n>=22?4:n>=16?6:n>=10?10:n>=5?12:null;}
  if(bt)return n>=4?7:n>=2?10:null;return n>=22?7:n>=16?10:null;
}
function toHitInf(a,t,type){
  if(!infCan(a)||t.kind||t.dead||t.on)return {ok:false,why:'No aplicable'};
  if(hdist(a,t)!==1)return {ok:false,why:'No adyacente'};
  if(type==='leg'&&t.gone.LL&&t.gone.RL)return {ok:false,why:'Sin piernas'};
  if(type==='swarm'&&(t.swarm||[]).length)return {ok:false,why:'Ya enjambrado'};
  const base=infTN(a,type);if(base==null)return {ok:false,why:'Pocas tropas'};
  const mm=moveMods(a,t),parts=[[type==='leg'?'Ataque a las piernas ('+a.n+' activos)':'Enjambre ('+a.n+' activos)',base]];
  if(type==='swarm'){for(const p of mm)if(!/inmóvil|caído/.test(p[0]))parts.push(p);if(t.prone||immobile(t))parts.push(['Objetivo caído o inmóvil',-4]);}
  else parts.push(...mm);
  const need=parts.reduce((s,p)=>s+p[1],0);return {ok:need<=12,need,parts,why:need>12?'Imposible':''};
}
function infAttack(p,atk){
  const a=p.a,t=p.t,lab=p.type==='leg'?'Ataque a las piernas':'Enjambre';
  if(!atk(p,lab)){blogl(`${ln(a)} ${lab.toLowerCase()} → ${ln(t)}: falla.`);return;}
  if(p.type==='swarm'){a.on=t.id;t.swarm=(t.swarm||[]).concat(a.id);a.q=t.q;a.r=t.r;blog(`<b class="warn">${ln(a)} se agarra a ${ln(t)}.</b>`);return;}
  let loc=d6()<=3?'LL':'RL';if(t.gone[loc])loc=loc==='LL'?'RL':'LL';
  const rr=r2();blog(`${ln(a)} coloca cargas en ${LOCN[loc]} de ${ln(t)}.`);
  applyDmgTracked(t,loc,false,4);
  if(rr>=8&&isAlive(t)&&!t.gone[loc])critRoll(t,loc);
}
/* ataques automáticos de las unidades enjambradas, al inicio de la fase de fuego */
function swarmFire(){
  for(const a of B.units){
    if(!a.on||!isAlive(a))continue;const t=U(a.on);
    if(!t||!isAlive(t)||t.kind){a.on=null;continue;}
    a.q=t.q;a.r=t.r;
    const dm=Math.max(1,Math.ceil(a.n*a.d.pd)),ba=!!a.d.clan,rr=r2(),[loc,rear]=SWARM_LOC[rr];
    blog(`${ln(a)} (enjambre) ataca a ${ln(t)}: ${dm} de daño.`);
    if(ba){evt({k:'loc1',table:'Enjambre',die:rr,loc,dmg:dm,u:t.d.n,us:t.side});applyDmgTracked(t,loc,!!rear,dm);if(loc==='H'&&isAlive(t))pilotHit(t,1,'enjambre en la cabeza');}
    else{let rem=dm,first=true;while(rem>0&&isAlive(t)){const g=Math.min(5,rem),r2_=first?rr:r2(),[l2,rr2]=SWARM_LOC[r2_];applyDmgTracked(t,l2,!!rr2,g);if(l2==='H'&&isAlive(t))pilotHit(t,1,'enjambre en la cabeza');rem-=g;first=false;}
      if(isAlive(t)&&!t.gone[loc])critRoll(t,loc);}
  }
}
function dropSwarm(t,why){
  for(const id of (t.swarm||[])){const a=U(id);if(!a)continue;a.on=null;a.done=true;
    if(isAlive(a)){blog(`${ln(a)} cae de ${ln(t)} (${why}) y recibe 11 de daño.`);hitAt(a,'front',11,true);}}
  t.swarm=[];
}
/* el mech intenta sacudirse a los enjambradores con sus brazos */
function shakeSwarmers(){
  for(const t of B.units){
    if(t.kind||!t.swarm||!t.swarm.length||!isAlive(t)||t.prone)continue;
    const arms=['LA','RA'].filter(l=>!t.gone[l]&&!critItems(t,l,'act').some(x=>x.k==='shoulder'));
    for(const arm of arms){
      const tgt=t.swarm.map(U).find(x=>x&&isAlive(x));if(!tgt)break;
      const need=t.pilot.p+4,rr=r2();evt({k:'atk',a:t.d.n,as:t.side,t:tgt.d.n,ts:tgt.side,w:'Sacudirse el enjambre',wl:'',need,parts:[['Piloto',t.pilot.p],['Enjambre',4]],dice:LD.slice(),roll:rr,hit:rr>=need});
      const d=Math.ceil(t.d.t/10);
      if(rr>=need){a_off(tgt,t);blog(`${ln(t)} se quita de encima a ${ln(tgt)} (${d} de daño).`);hitAt(tgt,'front',d,true);}
      else{const loc=PUNCH[d6()];blog(`${ln(t)} falla y se golpea a sí mismo en ${LOCN[loc]} (${d}).`);applyDmgTracked(t,loc,false,d);}
    }
  }
}
function a_off(a,t){a.on=null;a.done=true;t.swarm=(t.swarm||[]).filter(i=>i!==a.id);}
