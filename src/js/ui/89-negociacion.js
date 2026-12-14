/* ================= negociación por pool de puntos (Field Manual: Mercenaries, pp. 151-158) =================
   Pool = puntos de Dragoons Rating ± 10 % por punto de diferencia entre negociadores (la tirada de tu negociador pesa).
   Se gastan en mejorar derechos sobre la oferta del contratante; ceder en otros devuelve puntos; lo que sobra es prima de firma. */
const NEGS=['none','exch','shared','full'],NEGV={none:15,exch:5,shared:0,full:-10},NEGB={full:1,shared:5,exch:3,none:2},NEGSV={none:10,exch:30,shared:50,full:80};
const NEGN={none:['Ninguno','None','Keine'],exch:['Intercambio','Exchange','Tausch'],shared:['Compartido','Shared','Geteilt'],full:['Completo','Full','Voll']};
const negLvl=s=>s>=60?'full':s>=40?'shared':s>=30?'exch':'none';
/* el empleador ofrece negociadores de distinta habilidad (+1 = peor negociador del empleador = más pool para ti) */
const NEGMOD={LA:1,TC:1,MOC:1,OA:1,MH:1,HL:1,FWL:-1,FC:-1,CS:-1};
function negEmpMod(c){if(c.emp==='ComStar')return NEGMOD.CS;for(const k in EMPN)if(EMPN[k]===c.emp)return NEGMOD[k]||0;return 0;}
let NEG=null;
function negStart(c){
  const a=(typeof roleW==='function'&&roleW('neg'))||S.warriors[0];let ev=null,f=1;
  if(a){try{ev=rpgRoll(a,rpgCheck(a,'neg',c.df));f=ev.ok?1.2:.9;}catch(e){}}
  const base=Math.max(10,dgRating().pts),mod=negEmpMod(c),pool=Math.max(5,Math.round(base*f*(1+.1*mod)));
  NEG={id:c.id,P0:pool,ev,mod,f,off:{lv:negLvl(c.salv),sup:c.sup||0,bl:c.bl||0,tr:c.trans,xm:0,dm:0,rem:0},cur:{lv:negLvl(c.salv),sup:c.sup||0,bl:c.bl||0,tr:c.trans,xm:0,dm:0,rem:0}};
  c.neg=true;negModal();
}
/* puntos netos gastados respecto a la oferta (positivo = gastados) */
function negSpent(o=NEG.off,u=NEG.cur){
  let s=0;const dl=NEGV[o.lv]-NEGV[u.lv];s+=dl>0?dl*NEGB[o.lv]:dl;
  const ds=u.sup-o.sup;s+=ds>0?Math.ceil(ds/5):-Math.floor(-ds/4);
  const db=u.bl-o.bl;s+=db>0?db:db;
  const dt=u.tr-o.tr;s+=dt>0?dt:-Math.floor(-dt/2);
  s+=u.xm*5;
  s+=(u.rem||0)*10;
  s+=u.dm>0?u.dm*5:u.dm*2;   // dm en décimas: +0,1 cuesta 5; −0,1 devuelve 2
  return s;
}
const negLeft=()=>NEG.P0-negSpent();
function negPay(c,u=NEG.cur){const t=c.types.reduce((a,x)=>{const k={...c,xm:u.xm,dm:u.dm/10};return a+missionPay(k,x,c.df);},0);return t;}
function negBonus(c){const l=negLeft();return l>0?Math.min(25,Math.ceil(l/2)):0;}
function negModal(){
  const c=S.contracts.find(x=>x.id===NEG.id);if(!c)return;const u=NEG.cur,left=negLeft(),bp=negBonus(c);
  const row=(lab,val,k,dl,note)=>`<div class="card rowh"><div><b>${lab}</b><div class="sub">${val}${note?' · '+note:''}</div></div><div class="btns"><button class="btn sm" data-act="negx" data-k="${k}" data-d="-1">−</button><button class="btn sm" data-act="negx" data-k="${k}" data-d="1">+</button></div></div>`;
  const total=negPay(c),tot0=negPay(c,NEG.off);
  modal(`<h3>Negociar con ${esc(c.emp)}</h3>
  ${NEG.ev?reportHTML([NEG.ev]):''}
  <div class="sub ${left<0?'bad':''}">${TX('Pool inicial '+NEG.P0+' · quedan '+left+' puntos','Starting pool '+NEG.P0+' · '+left+' points left','Start-Pool '+NEG.P0+' · '+left+' Punkte übrig')} (Dragoons ${dgRating().l}${NEG.ev?(NEG.ev.ok?TX(' · tu negociador acierta: +20 %',' · your negotiator succeeds: +20 %',' · dein Verhandler hat Erfolg: +20 %'):TX(' · tu negociador falla: −10 %',' · your negotiator fails: −10 %',' · dein Verhandler scheitert: −10 %')):''}${NEG.mod?TX(' · negociador del empleador '+(NEG.mod>0?'peor':'mejor')+': '+(NEG.mod>0?'+':'')+NEG.mod*10+' %',' · employer negotiator '+(NEG.mod>0?'weaker':'stronger')+': '+(NEG.mod>0?'+':'')+NEG.mod*10+' %',' · Verhandler des Auftraggebers '+(NEG.mod>0?'schwächer':'stärker')+': '+(NEG.mod>0?'+':'')+NEG.mod*10+' %'):''}).</div>
  ${row(TX('Salvamento','Salvage','Bergung'),LT(L3(...NEGN[u.lv])),'lv',0,TX('oferta: ','offer: ','Angebot: ')+LT(L3(...NEGN[NEG.off.lv])))}
  ${row(TX('Apoyo (mantenimiento)','Support (upkeep)','Unterstützung (Wartung)'),u.sup+' %','sup',0,TX('oferta ','offer ','Angebot ')+NEG.off.sup+' %')}
  ${row(TX('Compensación de pérdidas','Battle-loss compensation','Verlustausgleich'),u.bl+' %','bl',0,TX('oferta ','offer ','Angebot ')+NEG.off.bl+' %')}
  ${row(TX('Transporte pagado','Transport paid','Transport bezahlt'),u.tr+' %','tr',0,TX('oferta ','offer ','Angebot ')+NEG.off.tr+' %')}
  ${row(TX('Duración por misión','Length per mission','Dauer pro Mission'),(u.xm>0?'+':'')+u.xm+TX(' mes(es)',' month(s)',' Monat(e)'),'xm',0,TX('pago ↑ cuanto más largo','pay rises with length','Zahlung steigt mit der Dauer'))}
  <div class="card rowh"><div><b>${TX('Remuneración','Remuneration','Aufwandsentschädigung')}</b><div class="sub">${u.rem?TX('incluida: sin retención de gastos (5 %)','included: no overhead deduction (5 %)','inklusive: kein Abzug für Nebenkosten (5 %)'):TX('no incluida: te retienen el 5 % de gastos','not included: 5 % overhead deducted','nicht enthalten: 5 % Nebenkosten abgezogen')} · ${TX('cuesta 10 puntos','costs 10 points','kostet 10 Punkte')}</div></div><div class="btns"><button class="btn sm ${u.rem?'pri':''}" data-act="negx" data-k="rem" data-d="1">${u.rem?'✓':'+'}</button></div></div>
  ${row(TX('Multiplicador de pago','Pay multiplier','Zahlungsfaktor'),(u.dm>=0?'+':'')+(u.dm/10).toFixed(1),'dm',0,TX('+0,1 cuesta 5 puntos; −0,1 devuelve 2','+0.1 costs 5 points; −0.1 returns 2','+0,1 kostet 5 Punkte; −0,1 gibt 2 zurück'))}
  <div class="sub">${TX('Pago total del contrato: '+fmt(total)+' C (oferta inicial '+fmt(tot0)+' C). Prima de firma por los puntos sobrantes: '+bp+' % = '+fmt(Math.round(total*bp/100/1000)*1000)+' C, pagada al firmar.','Total contract pay: '+fmt(total)+' C (initial offer '+fmt(tot0)+' C). Signing bonus for leftover points: '+bp+' % = '+fmt(Math.round(total*bp/100/1000)*1000)+' C, paid on signing.','Gesamtzahlung: '+fmt(total)+' C (Erstangebot '+fmt(tot0)+' C). Unterschriftsprämie für übrige Punkte: '+bp+' % = '+fmt(Math.round(total*bp/100/1000)*1000)+' C, bei Unterzeichnung gezahlt.')}</div>
  <div class="btns"><button class="btn pri" data-act="negsign" ${left<0?'disabled':''}>Firmar</button><button class="btn" data-act="negreset">Volver a la oferta</button><button class="btn" data-act="negcancel">Cancelar</button></div>`);
}
function negStep(k,d){
  const u=NEG.cur,nu={...u};
  if(k==='lv'){const i=NEGS.indexOf(u.lv)+(d>0?1:-1);if(i<0||i>3)return;nu.lv=NEGS[i];}
  else if(k==='sup'){nu.sup=clamp(u.sup+5*d,0,100);}
  else if(k==='bl'){nu.bl=clamp(u.bl+5*d,0,50);}
  else if(k==='tr'){nu.tr=clamp(u.tr+5*d,0,100);}
  else if(k==='xm'){nu.xm=clamp(u.xm+d,-3,3);}
  else if(k==='dm'){nu.dm=clamp(u.dm+d,-5,10);}
  else if(k==='rem'){nu.rem=u.rem?0:1;}
  if(JSON.stringify(nu)===JSON.stringify(u))return;
  if(negSpent(NEG.off,nu)>NEG.P0&&negSpent(NEG.off,nu)>negSpent(NEG.off,u))return toast('No te quedan puntos de negociación para eso.');
  NEG.cur=nu;negModal();
}
function negSign(){
  const c=S.contracts.find(x=>x.id===NEG.id);if(!c||negLeft()<0)return;const u=NEG.cur,sc0=c.est/c.cm,bp=negBonus(c),total=negPay(c);
  c.salv=u.lv===NEG.off.lv?c.salv:NEGSV[u.lv];c.sup=u.sup;c.bl=u.bl;c.trans=u.tr;c.xm=u.xm;c.dm=u.dm/10;c.rem=u.rem?1:0;
  c.cm=contractEst(c,DIFF[c.df].p);c.est=Math.round(c.cm*sc0/1000)*1000;c.sgn=true;
  const bonus=Math.round(total*bp/100/1000)*1000;if(bonus>0){S.cb+=bonus;jlog(`Firmas el contrato con ${c.emp}: prima de firma de ${fmt(bonus)} C (${bp} % del pago total).`);}
  NEG=null;save();closeModal();hubView();
  if(bonus>0)toast(`Contrato negociado. Prima de firma: ${fmt(bonus)} C.`);
}
Object.assign(ACT,{
  negx(d){if(NEG)negStep(d.k,+d.d);},
  negreset(){if(NEG){NEG.cur={...NEG.off};negModal();}},
  negcancel(){NEG=null;closeModal();hubView();},
  negsign(){if(NEG)negSign();}
});
{const _ac=ACT.acceptc;ACT.acceptc=function(d){if(S.ban>S.day)return toast(`La MRBC te ha prohibido contratar hasta dentro de ${S.ban-S.day} días por romper un contrato.`);return _ac.apply(this,arguments);};}
{const _cn=ACT.cneg;ACT.cneg=function(d){const c=S.contracts.find(x=>x.id==d.id);if(!c||c.neg)return;if(c.cm&&!c.special&&!c.story)return negStart(c);return _cn.apply(this,arguments);};}
