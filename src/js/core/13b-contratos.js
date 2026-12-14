/* ================= economía de contratos (Field Manual: Mercenaries, 3055-3058) =================
   Pago mensual = salarios del personal de combate × multiplicador Dragoons × (multiplicador del empleador + de la misión).
   ECON_K escala el resultado a la economía del juego (mechs a precio canónico): ver docs/GAP-FIELD-MANUAL-MERCENARIES.md. */
const ECON_K=3;
const DGM={A:3,B:2.7,C:2.4,D:2.1,F:1.8};
const DGQ=[5,10,20,40];
const EMPM={LA:1.4,FS:1.2,DC:1.3,CC:1.4,FWL:1.3,FC:1.2,FRR:1.1,TC:1.1,MOC:1.2,OA:1,HL:1,MH:1,CS:1.3};
/* misión del juego → [multiplicador de misión, meses de contrato] */
const MISM={raid:[1.6,2],amb:[1.8,1],def:[1.5,3],urb:[1.3,3],cdef:[1.5,3],dem:[1.6,2],sur:[2.1,3],rec:[1.6,1],pl:[1.5,4]};
const empMult=c=>{if(c.emp==='ComStar')return EMPM.CS;for(const k in EMPN)if(EMPN[k]===c.emp)return EMPM[k]||1.1;return 1.1;};
/* salario mensual de un piloto: 1.500 C × calidad (verde .75, regular 1, veterano 2, élite 3) */
function pilotQ(w){const m=((w.g||4)+(w.p||5))/2;return m>=5.5?.75:m>=4.5?1:m>=3.5?2:3;}
const salariesMonthly=()=>S.warriors.reduce((a,w)=>a+1500*pilotQ(w),0);
/* Dragoons Rating: calidad + mando + historial + transporte + tecnología + apoyo */
function dgParts(){
  const m=S.mrb||{ok:0,bad:0},mk=S.mechs.length||1;
  const q=DGQ[expLevel()]||5,cmd=3*clamp(Math.round(S.rep/20),0,5),rec=5*(m.ok||0)-10*Math.max(0,(m.bad||0)-(m.brk||0))-25*(m.brk||0);
  const cap=Math.min(1,fleetBays()/Math.max(1,mk)),tr=clamp(5*Math.floor((cap*100-50)/10),0,25)+(jumpKeys().length?10:0);
  const need=S.mechs.reduce((a,x)=>a+40+MECHS[x.key].t/5,0)||1,sup=clamp(5*Math.floor(((S.techs*40)/need*100-60)/10),0,20);
  return {q,cmd,rec,tr,sup,tec:0,tot:Math.max(-10,q+cmd+rec+tr+sup)};
}
const dgLetter=t=>t>=121?'A':t>=86?'B':t>=46?'C':t>=0?'D':'F';
const dgRating=()=>{const p=dgParts();return {pts:p.tot,l:dgLetter(p.tot),mul:DGM[dgLetter(p.tot)],parts:p};};
/* pago de una misión del contrato (antes de la dificultad): salarios × Dragoons × (empleador + misión [+.5 contra Clanes]) × meses × ECON_K */
function missionTerm(c,tid,dg){
  const mm=MISM[tid]||MISM.raid,d=dg||dgRating();
  return salariesMonthly()*d.mul*(empMult(c)+mm[0]+(c.foe==='clan'?.5:0)+(c.dm||0))*Math.max(1,mm[1]+(c.xm||0))*ECON_K;
}
/* estimación por misión de una oferta nueva */
function contractEst(c,dfp){const d=dgRating(),t=c.types.reduce((a,x)=>a+missionTerm(c,x,d),0)/c.types.length;return Math.max(20000,Math.round(t*dfp/1000)*1000);}
/* pago real al ganar una misión: respeta los ajustes posteriores de la oferta (política, Liga, carrera) mediante c.est/c.cm */
function missionPay(c,tid,df){
  const sc=c.cm?c.est/c.cm:1,d=c.dg||dgRating();
  return Math.round(missionTerm(c,tid,d)*DIFF[df].p*sc/1000)*1000;
}
/* Apoyo y compensación de pérdidas (derechos de apoyo del contrato): el contratante abre con una oferta (c.sup % del mantenimiento, c.bl % de las pérdidas) */
const upkeepMonthly=()=>salariesMonthly()+S.techs*1000+S.mechs.reduce((a,m)=>a+MECHS[m.key].t*250,0);
function missionSupport(c,tid){const mm=MISM[tid]||MISM.raid;return Math.round(upkeepMonthly()*mm[1]*(c.sup||0)/100/1000)*1000;}
/* valor de lo perdido en una misión: mechs destruidos a precio de mercado; los dañados o inutilizados, lo que cuesta repararlos */
function lossValue(ps){
  let v=0;
  for(const u of ps){if(u.tmp||u.kind||!u.mech)continue;
    if(u.dead&&u.gone.CT)v+=MECHS[u.key].c;else{try{v+=repairQuote(u.mech).cost;}catch(e){}}}
  return v;
}
const battleLoss=(c,ps)=>Math.round(lossValue(ps)*(c.bl||0)/100/1000)*1000;
/* Ruptura de contrato: multa (mín. 20.000 C, o el 10 % del pago total, máx. 250.000 C), prohibición de contratar 30 días y −25 en el historial de Dragoons */
function breachContract(c){
  if(!c||!c.cm||!S.mrb)return null;
  const tot=c.types.reduce((a,x)=>a+missionPay(c,x,c.df),0),fine=Math.min(S.cb>0?S.cb:0,clamp(Math.round(tot*.1/1000)*1000,20000,250000));
  S.cb-=fine;S.ban=S.day+30;S.mrb.brk=(S.mrb.brk||0)+1;return fine;
}
/* retenciones sobre el pago de cada misión: 5 % de la comisión (MRBC) y 5 % de gastos, salvo derecho de remuneración */
const retention=(c,pay)=>c&&c.cm?Math.round(pay*(c.rem?.05:.10)/1000)*1000:0;
/* Mantenimiento por horas-hombre (Field Manual, p. 146-158): cada mech necesita 40 + t/5 h por semana y cada técnico da 40 h.
   Los que se quedan sin revisión acumulan semanas (m.nm); en combate, 1D6 + semanas ≥ 9 provoca averías. */
const maintNeed=m=>40+MECHS[m.key].t/5;
function maintCover(){const need=S.mechs.reduce((a,m)=>a+maintNeed(m),0),have=S.techs*40;return {need,have,pct:need>0?Math.min(1,have/need):1};}
function maintWeek(){
  const mc=maintCover();let h=mc.have;
  const L=S.mechs.slice().sort((a,b)=>(b.nm||0)-(a.nm||0));   // los más desatendidos se revisan primero
  for(const m of L){const n=maintNeed(m);if(mc.pct>=1||h>=n){h-=n;m.nm=0;}else m.nm=(m.nm||0)+1;}
}
function breakdownRoll(){
  if(!B||B.turn!==1||window.NOBK)return;
  B.units.filter(u=>u.side==='p'&&!u.kind&&u.mech&&(u.mech.nm||0)>0).forEach(u=>{
    const r=d6()+u.mech.nm;if(r>=9){u.bk=Array.from({length:r-8},()=>d6());blog(`${ln(u)}: sin mantenimiento ${u.mech.nm} semana(s); fallará ${u.bk.length} vez(es) durante la misión.`);}});
}
function breakdownApply(){
  if(!B)return;
  B.units.filter(u=>u.bk&&u.bk.includes(B.turn)&&!u.dead).forEach(u=>{
    const loc=pick(['CT','LT','RT','LA','RA','LL','RL']);u.bk=u.bk.filter(t=>t!==B.turn);
    blog(`${ln(u)}: avería por falta de mantenimiento en ${LOCN[loc]}.`);applyCrit(u,loc);});
}
/* un mech no puede apuntar a un piloto que ya no existe (muerto, despedido o de una historia): se libera antes de desplegar */
function fixPilots(){if(!S)return;S.mechs.forEach(m=>{if(m.pilot&&!S.warriors.some(w=>w.id===m.pilot))m.pilot=null;});}
