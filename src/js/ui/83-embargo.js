/* ====== EMBARGO ADUANERO: a veces, al aterrizar, retienen tus naves y congelan tus fondos ======
   Hasta que pagues «tasas y sobornos» con créditos locales (trabajos, ciudad, encargos) o pasen 2–3 semanas. */
const HOLD_WHY=['una inspección de seguridad del puerto','un embargo preventivo por una denuncia de un acreedor','la cuarentena administrativa del espaciopuerto','una investigación de la aduana sobre tus papeles de carga','un conflicto de licencias con el Magistrado del puerto'];
const weekLocked=()=>!!(S&&(S.mechs.length<4||S.hold));
const holdHere=()=>!!(S&&S.hold&&S.hold.sys===S.loc);
function holdChance(dest){
  let p=.14;p*=1-clamp(S.rep||0,0,100)/200;
  const pc=pcW();if(pc){if((pc.tr||[]).includes('contactos'))p*=.6;if(skillLevel(pc,'cal')>=3)p*=.85;if(skillLevel(pc,'adm')>=2||skillLevel(pc,'pro')>=2)p*=.85;}
  if(S.nem&&S.nem.length)p*=1+.25*S.nem.length;
  return p;
}
function holdStart(dest){
  const n=Math.min(8,S.mechs.length),fee=Math.round((60000+14000*n)*(.9+Math.random()*.3)/1000)*1000,len=14+rnd(8);
  S.hold={sys:dest,from:S.day,until:S.day+len,fee,frozen:S.cb,why:pick(HOLD_WHY)};S.cb=0;
  jlog(`Embargo en ${SYS[dest].n}: ${S.hold.why}. Fondos congelados: ${fmt(S.hold.frozen)} C.`);
}
function holdRelease(how){
  const h=S.hold;if(!h)return;S.cb+=h.frozen;S.hold=null;
  jlog(how==='paid'?'Pagas las tasas y las naves quedan liberadas.':'La retención termina y recuperas tus fondos.');
  try{toast(how==='paid'?'Naves liberadas.':'Retención terminada: naves y fondos liberados.');}catch(e){}
}
const holdBlock=()=>{if(holdHere()){toast('Tus naves están retenidas por la aduana. Paga las tasas o espera.');return true;}return false;};
(function(){
  const _tf=travelFinish;
  travelFinish=function(){
    let roll=1;const dest=TRV.dest,from=TRV.from,ac=S.contracts.find(x=>x.id===S.active),ev=_tf();
    if(dest!==from&&!S.hold&&S.day>20&&!(ac&&ac.sys===dest)&&(typeof inhab!=='function'||inhab(dest))&&(roll=Math.random())<.14){
      if(roll>=holdChance(dest)){ev.push({k:'txt',t:'<span class="ok">Tus contactos y tu reputación te libran de un embargo en el puerto.</span>'});return ev;}
      holdStart(dest);
      ev.push({k:'sec',t:'¡Embargo!'});
      ev.push({k:'txt',t:`<b class="bad">Al aterrizar, las autoridades retienen tus naves por ${esc(S.hold.why)}.</b> Tus fondos (${fmt(S.hold.frozen)} C) quedan congelados y entras en la ciudad sin créditos. Para liberarlas hay que pagar <b>${fmt(S.hold.fee)} C</b> en «tasas y sobornos» con créditos locales (trabajos, encargos, la ciudad), o esperar hasta ${S.hold.until-S.day} días.`});
    }
    return ev;
  };
  const _ad=addDays;
  addDays=function(n){
    if(!S||!S.hold)return _ad(n);
    const b=S.cb;_ad(n);
    if(S.hold){if(S.cb<b){S.hold.frozen-=b-S.cb;S.cb=b;}if(S.day>=S.hold.until)holdRelease('time');}
  };
  {const w=ACT.wait;if(w)ACT.wait=function(d,...a){if(+d.n>1&&weekLocked()){toast('Con menos de 4 mechs o durante un embargo solo puedes avanzar día a día.');return;}return w.call(this,d,...a);};}
  const _sb=startBattle;startBattle=function(...a){if(holdBlock())return;return _sb(...a);};
  if(typeof startArena==='function'){const _sa=startArena;startArena=function(...a){if(holdBlock())return;return _sa(...a);};}
  ['tgo','go'].forEach(k=>{const f=ACT[k];if(f)ACT[k]=function(...a){if(holdBlock())return;return f.apply(this,a);};});
  const _ps=poiScene;
  poiScene=function(p){if(p.id==='puerto'&&holdHere()&&Math.random()<.75)return Object.assign({id:'embargo'},SCENES.find(x=>x.id==='embargo'));return _ps(p);};
  const pp=POIS.find(p=>p.id==='puerto');if(pp)pp.sc.push('embargo');
})();
SCENES.push({id:'embargo',t:'Ventanilla de la aduana',tx:'Una cola de funcionarios aburridos decide cuánto cuesta liberar tus naves. Todo se puede hablar, y casi todo tiene un precio.',ok:()=>holdHere(),o:[
 {t:'Negociar las tasas con el funcionario',sk:'neg',d:1,ok:{hold:-.25,tx:'Consigues una rebaja razonable de las tasas.'},ko:{hold:.1,tx:'Se ofende y añade un recargo.'}},
 {t:'Deslizar un sobre discreto',sk:'cal',d:0,ok:{hold:-.15,cb:-8000,tx:'El sobre hace milagros con el papeleo.'},ko:{cb:-8000,rep:-1,tx:'Te cobran el «gesto» y no cambia nada.'}},
 {t:'Encontrar un defecto en el expediente',sk:'adm',d:1,ok:{hold:-.3,tx:'Descubres un error de forma que anula parte de las tasas.'},ko:{tx:'Los papeles están en regla, para tu desgracia.'}},
 {t:'Falsificar un sello de exención',sk:'frg',d:2,ok:{hold:-.4,tx:'El sello pasa sin que nadie lo cuestione.'},ko:{hold:.25,rep:-1,tx:'Descubren la falsificación y duplican el recargo.'}},
 {t:'Marcharse',none:1}]});
function holdCard(){
  if(!S||!S.hold)return '';const h=S.hold,left=Math.max(0,h.until-S.day);
  return `<div class="card" style="border-color:#a1262a"><h3>🔒 Naves retenidas en ${esc(SYS[h.sys].n)}</h3>
  <div class="sub">Motivo: ${esc(h.why)}. No puedes viajar ni aceptar combates con mechs hasta que se levante la retención (en ${left} día(s)) o pagues las tasas.</div>
  <div class="sub">Fondos congelados: <b>${fmt(h.frozen)} C</b> · Créditos locales: <b>${fmt(S.cb)} C</b> · Tasas y sobornos: <b>${fmt(h.fee)} C</b></div>
  <div class="btns"><button class="btn pri" data-act="holdpay" ${S.cb<h.fee?'disabled':''}>Pagar y liberar</button><button class="btn" data-act="city">Salir a la ciudad</button><button class="btn" data-act="jobv">Trabajos locales</button></div></div>`;
}
HOOK.on('view:company',h=>holdCard()+h);
HOOK.on('view:contracts',h=>h.replace('<h2>Contratos</h2>','<h2>Contratos</h2>'+holdCard()));
Object.assign(ACT,{holdpay(){const h=S.hold;if(!h||S.cb<h.fee)return;S.cb-=h.fee;holdRelease('paid');save();topBar();hubView();}});
