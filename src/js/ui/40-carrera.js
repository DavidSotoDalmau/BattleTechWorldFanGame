/* ====== MODO CARRERA: de recién graduado a mercenario independiente ====== */
const CRANK=[['Cadete',0],['Alférez',6],['Teniente',16],['Capitán',32],['Mayor',56]];
const CKIND={
  merc:'Unidad mercenaria pequeña: sueldo modesto, pero te quedas con buena parte del pago de cada misión.',
  house:'Regimiento regular de una Gran Casa: te prestan una lanza completa y el sueldo es alto, pero el pago por misión es bajo.',
  mil:'Milicia planetaria: mech viejo y misiones más tranquilas. Sueldo bajo, pago por misión razonable.'};
let CAR=null;
const cr=()=>S&&S.career&&!S.career.indep?S.career:null;
/* un rango alcanzado no se pierde por perder combates, mechs o contratos (los puntos tienen suelo): solo un consejo de guerra puede degradar */
function crPts(k,v){k.top=Math.max(k.top||0,crRank(k));return Math.max(CRANK[k.top][1],v);}
function crRank(c){let r=0;CRANK.forEach((x,i)=>{if(c.pts>=x[1])r=i;});return r;}
function careerSal(c){return Math.round(c.sal*(1+.2*crRank(c))/100)*100;}
function careerPay(){const c=cr();if(!c)return;const s=careerSal(c);S.cb+=s;jlog(`Sueldo de ${c.emp}: +${fmt(s)} C.`);}
function careerPrice(){const c=cr(),m=pcMech();if(!c||!m)return 0;return Math.round(MECHS[m.key].c*(.45-.03*crRank(c))/1000)*1000;}
function careerNeed(){return careerPrice()+400000;}
function careerOffers(){
  const H=['Casa Davion','Casa Steiner','Casa Kurita','Casa Liao','Casa Marik'];
  const MN=['Los Cuervos de Hierro','Escuadrón Cobalto','Los Perros de Rhodes','Lanceros del Alba','Compañía Halcón Gris'];
  const pl=SYSK.filter(k=>inhab(k)&&POP(k)>=1e6);
  return [
    {k:'merc',emp:pick(MN),mechs:pick([['PXH1','WSP1A'],['SHD2H','STG3R'],['WVR6R','LCT1V']]),sal:5000,share:.35},
    {k:'house',emp:'Regimiento de '+pick(H),mechs:['SHD2H','WVR6R','PXH1','WSP1A'],sal:7500,share:.22},
    {k:'mil',emp:'Milicia de '+(pl.length?SYS[pick(pl)].n:'Galatea'),mechs:[pick(['HBK4G','LCT1V','STG3R'])],sal:3000,share:.4}];
}
function careerView(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view');v.className='';
  v.innerHTML=`<h2>Ofertas de trabajo</h2><p class="sub">Te has graduado. Ninguna unidad te va a regalar nada: elige dónde empezar. Ganarás un sueldo y una parte del pago de cada misión; con los ascensos mejora todo. Cuando reúnas los ahorros necesarios podrás dejar el servicio y fundar tu propia compañía mercenaria.</p>
  ${CAR.offers.map((o,i)=>`<div class="card"><div class="rowh"><h3>${esc(o.emp)}</h3><span class="chip">${o.mechs.length===1?'1 mech':o.mechs.length+' mechs'}</span></div><p class="sub">${CKIND[o.k]}</p>
  <div class="sub">Sueldo <b>${fmt(o.sal)}</b> C al mes · parte del pago de cada misión <b>${Math.round(o.share*100)}&nbsp;%</b></div>
  <div class="sub">${o.mechs.map(k=>esc(MECHS[k].n+' '+MECHS[k].v)).join(', ')}</div>
  <div class="btns"><button class="btn pri" data-act="carjob" data-i="${i}">Firmar con esta unidad</button></div></div>`).join('')}
  <div class="btns"><button class="btn" data-act="carback">Volver</button></div>`;
}
function startCareer(i){
  const o=CAR.offers[i],ch=CAR.ch,era=CCP.era;
  startCampaign(null,o.emp,{mechs:o.mechs,cb:60000},era,ch);
  S.career={emp:o.emp,k:o.k,sal:o.sal,share:o.share,pts:0,wins:0,indep:false,start:S.day};
  S.mechs.forEach(m=>{m.loan=true;});S.warriors.forEach(w=>{if(!w.pc)w.loan=1;});
  if(o.k==='mil'){const u=mkMech(o.mechs[0],true);S.mechs[0].st=u.st;}
  S.rep=o.k==='house'?45:40;S.mrb={rel:S.rep,exp:expLevel(),rev:0,ok:0,bad:0};
  genContracts();jlog(`Te incorporas a ${o.emp} como cadete.`);CCP=null;CAR=null;save();show();
  const pc=pcW();modal(`<h3>Bienvenido a ${esc(o.emp)}, ${esc(pc.name)}</h3><p class="sub">Tienes 60.000 C de ahorros y un mech prestado. La unidad paga el mantenimiento y las reparaciones de su material. Cumple las órdenes que aparecen en Contratos, gana ascensos y ahorra para independizarte.</p><div class="btns last"><button class="btn pri" data-act="close">A sus órdenes</button></div>`,true);
}
function careerAfter(res,ct,lines,ps){
  const k=cr();if(!k)return;const r0=crRank(k);
  if(res==='win'){k.pts+=1;k.wins=(k.wins||0)+1;if(!S.contracts.includes(ct))k.pts+=2;}else k.pts=crPts(k,k.pts-2);
  ps.filter(u=>u.dead&&!u.kind&&u.mech&&u.mech.loan).forEach(u=>{const f=Math.round(MECHS[u.key].c*.03/1000)*1000;S.cb-=f;k.pts=crPts(k,k.pts-3);S.rep=Math.max(0,S.rep-4);lines.push(`<span class="bad">Mech de la unidad perdido: ${esc(MECHS[u.key].n)}. ${esc(k.emp)} te descuenta ${fmt(f)} C y anota el incidente.</span>`);});
  if(!pcMech()&&S.pcId){k.spare=1;lines.push(`${esc(k.emp)} te deja elegir un mech de reserva según tu rango (hasta ${spareCap(k)} t). Lo eliges al volver a la base.`);}
  if(res!=='win'&&r0>=1){const lz=ps.filter(u=>!u.kind),lost=lz.filter(u=>u.dead).length;
    if(lz.length>=2&&lost>=Math.ceil(lz.length*2/3)){k.court={sev:Math.max(0,1+(lost>=lz.length?1:0)-(ct&&ct.df>=2?1:0)),lost,of:lz.length,rank:crRank(k),day:S.day,m:ct?ct.emp:k.emp};
      lines.push(`<span class="bad">${LT(L3('Desastre total: el mando convoca un consejo de guerra. Podrás defenderte a tu regreso a la base.','Total disaster: command convenes a court-martial. You will be able to defend yourself back at base.','Totale Katastrophe: Das Kommando beruft ein Kriegsgericht ein. Du kannst dich nach der Rückkehr verteidigen.'))}</span>`);}}
  const r1=crRank(k);k.top=Math.max(k.top||0,r1);if(r1>r0){S.rep=Math.min(100,S.rep+3);lines.push(`<span class="ok">Ascenso. Ahora eres ${CRANK[r1][0]}. Tu sueldo sube.</span>`);}
}
const _crGC=genContracts;
genContracts=function(){_crGC();const k=cr();if(k)S.contracts.forEach(c=>{if(c.special||c.story)return;c.emp=k.emp;c.noreq=1;c.trans=100;c.est=Math.round(c.est*k.share/1000)*1000;});};
const _crRP=repairPlan;
repairPlan=function(m,stk){const q=_crRP(m,stk);if(m.loan&&cr())q.cost=0;return q;};
/* en servicio: la lanza de la unidad te acompaña. Cadete: tú mandas solo tu mech y el resto lo lleva la IA; con el primer ascenso mandas toda la lanza */
const CRTMP=['WSP1A','STG3R','COM2D','HBK4G','PXH1','WVR6R','LCT1V','SHD2H'],CRNM=['Halcón','Zorro','Cierzo','Brasa','Nieve','Roca','Lince','Bruma'];
{const _sbc=startBattle;startBattle=function(ids,quick){
  const c=S.contracts.find(x=>x.id===S.active),k=cr(),pm=pcMech();
  if(!k||!c||c.arena||!pm)return _sbc(ids,quick);
  const rk=crRank(k),sel=S.mechs.filter(m=>ids.includes(m.id)),real=[];
  let list=[pm.id],ai=new Set();
  if(rk===0){S.mechs.filter(m=>m!==pm&&m.loan&&m.pilot&&m.sys===S.loc&&m.st&&m.st.ar.CT>0).slice(0,3).forEach(m=>{list.push(m.id);ai.add(m.id);real.push(m);});}
  else{list=sel.map(m=>m.id);if(!list.includes(pm.id))list.unshift(pm.id);}
  const total=rk===0?3:rk===1?3:4,tmp=[],pool=CRTMP.filter(x=>MECHS[x]).sort(()=>Math.random()-.5);
  while(list.length<total&&pool.length){const key=pool.pop(),m=mkMech(key,false);m.id='tmp'+(tmp.length+1);m.tmp=1;m.sys=S.loc;m.loan=true;S.mechs.push(m);tmp.push(m);list.push(m.id);if(rk===0)ai.add(m.id);}
  let r;try{r=_sbc(list,quick);}finally{S.mechs=S.mechs.filter(m=>!m.tmp);}
  if(!B)return r;
  const nm=CRNM.slice().sort(()=>Math.random()-.5);
  B.units.filter(u=>u.side==='p'&&u.mech&&u.mech.tmp).forEach(u=>{u.mech=null;u.tmp=1;u.pilot={name:nm.pop()||'Piloto',g:4,p:5,w:0,m:0,xp:0,sk:{},id:-1};});
  B.units.filter(u=>u.side==='p'&&!u.kind&&((u.mech&&ai.has(u.mech.id))||(u.tmp&&rk===0))).forEach(u=>{u.ai=true;});
  const al=B.units.filter(u=>u.ai);
  if(al.length)blog(LT(L3('<b>Tu lanza:</b> como cadete solo mandas tu mech; la IA lleva a '+al.map(u=>esc(uname(u))).join(', ')+'.','<b>Your lance:</b> as a cadet you command only your own mech; the AI flies '+al.map(u=>esc(uname(u))).join(', ')+'.','<b>Deine Lanze:</b> Als Kadett befehligst du nur deinen eigenen Mech; die KI steuert '+al.map(u=>esc(uname(u))).join(', ')+'.')));
  else if(tmp.length)blog(LT(L3('<b>Tu lanza:</b> la unidad te asigna compañeros de lanza; ahora los mandas tú.','<b>Your lance:</b> the unit assigns you lance-mates; you command them now.','<b>Deine Lanze:</b> Die Einheit teilt dir Lanzenkameraden zu; du befehligst sie jetzt.')));
  return r;};}
/* mech de reserva: el peso máximo que puedes elegir sube con el rango */
const SPARECAP=[25,35,50,65,80],spareCap=k=>SPARECAP[Math.min(4,crRank(k))];
function spareList(k){const cap=spareCap(k);return Object.keys(MECHS).filter(x=>!MECHS[x].clan&&!MECHS[x].custom&&mechAvail(x)&&MECHS[x].t>=20&&MECHS[x].t<=cap).sort((a,b)=>MECHS[b].t-MECHS[a].t||MECHS[a].n.localeCompare(MECHS[b].n));}
function spareModal(){
  const k=cr();if(!k||!k.spare||pcMech()||!S.pcId)return;const cap=spareCap(k);
  modal(`<h3>${LT(L3('Elige tu mech de reserva','Choose your reserve mech','Wähle deinen Reserve-Mech'))}</h3><p class="sub">${esc(k.emp)}: ${LT(L3('como '+CRANK[crRank(k)][0]+' puedes elegir un mech de hasta '+cap+' t. Con más rango podrás elegir más pesado.','as '+CRANK[crRank(k)][0]+' you may pick a mech up to '+cap+' t. With higher rank you can pick heavier ones.','als '+CRANK[crRank(k)][0]+' darfst du einen Mech bis '+cap+' t wählen. Mit höherem Rang kannst du schwerere wählen.'))}</p>
  <div style="max-height:48vh;overflow:auto">${spareList(k).map(x=>`<div class="card rowh" style="align-items:center"><div class="who">${mechImg(x,44)}<div><b>${esc(MECHS[x].n)} ${esc(MECHS[x].v)}</b><div class="sub">${MECHS[x].t} t · mov ${MECHS[x].w}${MECHS[x].j?'/saltos '+MECHS[x].j:''}</div></div></div><button class="btn sm pri" data-act="sparepick" data-k="${x}">${LT(L3('Elegir','Choose','Wählen'))}</button></div>`).join('')}</div>`,true);
}
ACT.sparenow=function(){spareModal();};
ACT.sparepick=function(d){const k=cr();if(!k||!k.spare||pcMech()||!MECHS[d.k]||MECHS[d.k].t>spareCap(k))return;
  const m=mkMech(d.k,true);m.loan=true;m.pilot=S.pcId;m.sys=S.loc;S.mechs.push(m);k.spare=0;jlog(`${k.emp} te asigna un mech de reserva: ${MECHS[d.k].n}.`);save();closeModal();TAB='co';show();};
{const _h2=ACT.home;ACT.home=function(d,el){_h2(d,el);setTimeout(()=>{if(S&&!B&&!$('#mroot').firstChild)spareModal();},120);};}

/* ===== consejo de guerra: solo tras un desastre total; tres jueces votan y tú eliges cómo defenderte (Táctica, Liderazgo o echar la culpa al mando) ===== */
function courtModal(){const k=cr();if(!k||!k.court)return;const c=k.court,w=pcW();if(!w)return;
  const ck=sk=>{const d=sk==='neg'?1:0,x=rpgCheck(w,sk,d);return Math.round(x.p*100);};
  modal(`<h3>${LT(L3('Consejo de guerra','Court-martial','Kriegsgericht'))}</h3>
  <p class="sub">${LT(L3(`Se te acusa de negligencia en el mando: perdiste ${c.lost} de ${c.of} mechs en la última misión para ${esc(c.m)}. Tres oficiales decidirán por mayoría. Si te declaran culpable por unanimidad, perderás un rango; si es por mayoría simple, solo recibirás una amonestación.`,`You are charged with negligent command: you lost ${c.lost} of ${c.of} mechs in your last mission for ${esc(c.m)}. Three officers decide by majority. A unanimous guilty verdict costs you a rank; a simple majority only means a reprimand.`,`Dir wird Führungsversagen vorgeworfen: Du hast ${c.lost} von ${c.of} Mechs im letzten Einsatz für ${esc(c.m)} verloren. Drei Offiziere entscheiden per Mehrheit. Ein einstimmiges Schuldig kostet dich einen Rang; eine einfache Mehrheit nur einen Verweis.`))}</p>
  <p class="sub">${LT(L3('Tu defensa:','Your defence:','Deine Verteidigung:'))} ${esc(w.name)}</p>
  <div class="btns" style="flex-direction:column;align-items:stretch">
   <button class="btn pri" data-act="courtdef" data-t="tac">${LT(L3('Presentar el informe táctico','Present the tactical report','Taktikbericht vorlegen'))} · ${ck('tac')} %</button>
   <button class="btn" data-act="courtdef" data-t="ldr">${LT(L3('Apelar a tu hoja de servicios y tus tropas','Appeal to your service record and troops','Auf Dienstakte und Truppe verweisen'))} · ${ck('ldr')} %</button>
   <button class="btn" data-act="courtdef" data-t="neg">${LT(L3('Culpar a órdenes confusas del mando (arriesgado)','Blame confusing orders from command (risky)','Verworrene Befehle des Kommandos verantwortlich machen (riskant)'))} · ${ck('neg')} %</button>
   <button class="btn" data-act="courtdef" data-t="none">${LT(L3('Aceptar el juicio sin defenderte','Accept judgment without defending','Urteil ohne Verteidigung hinnehmen'))}</button>
  </div>`);}
ACT.courtdef=function(d){const k=cr(),w=pcW();if(!k||!k.court||!w)return;const c=k.court,t=d.t;
  let bonus=0,defL='',r=null;
  if(t==='none'){bonus=-2;defL=LT(L3('No presentas defensa.','You offer no defence.','Du bietest keine Verteidigung an.'));}
  else{const chk=rpgCheck(w,t,t==='neg'?1:0);r=rpgRoll(w,chk);const mg=r.roll-r.need;
    if(t==='neg')bonus=r.ok?3:-2;else bonus=r.ok?1+Math.min(3,Math.floor(mg/2)):-1;
    defL=`${LT(L3('Defensa','Defence','Verteidigung'))} (${r.skill}): ${r.dice.join('+')} = ${r.roll} / ${r.need} → <b class="${r.ok?'ok':'bad'}">${r.ok?LT(L3('convincente','convincing','überzeugend')):LT(L3('fallida','failed','gescheitert'))}</b>`;}
  const rec=Math.min(3,Math.floor((k.wins||0)/3))+(S.rep>=70?1:0)-(S.rep<30?1:0);
  const judges=[[LT(L3('Presidente','Chair','Vorsitz')),0],[LT(L3('Fiscal militar','Military prosecutor','Militärstaatsanwalt')),-1],[LT(L3('Vocal','Member','Beisitzer')),1]];
  let acq=0;const jl=judges.map(([n,b])=>{const a=r2(),dice=LD.slice(),tot=a+bonus+rec+b,ok=tot>=7+c.sev;if(ok)acq++;return `${n}: ${dice.join('+')} ${bonus+rec+b>=0?'+':''}${bonus+rec+b} = ${tot} (${LT(L3('exige','needs','nötig'))} ${7+c.sev}) → <b class="${ok?'ok':'bad'}">${ok?LT(L3('absuelve','acquits','Freispruch')):LT(L3('culpable','guilty','schuldig'))}</b>`;});
  const gu=3-acq;let res;
  if(gu<=1){S.rep=Math.min(100,S.rep+2);res=`<span class="ok">${LT(L3('Absuelto. Conservas tu rango y el mando reconoce tu actuación.','Acquitted. You keep your rank and command recognises your conduct.','Freispruch. Du behältst deinen Rang und das Kommando erkennt dein Verhalten an.'))}</span>`;}
  else if(gu===2){S.rep=Math.max(0,S.rep-3);res=`<span class="bad">${LT(L3('Amonestación por mayoría. Conservas tu rango, pero queda en tu expediente (−3 de reputación).','Reprimand by majority. You keep your rank but it goes on your record (−3 reputation).','Verweis per Mehrheit. Du behältst den Rang, es kommt in die Akte (−3 Ruf).'))}</span>`;}
  else{const r0=crRank(k);if(r0>=1){k.top=r0-1;k.pts=CRANK[r0-1][1];}S.rep=Math.max(0,S.rep-5);res=`<span class="bad">${LT(L3('Culpable por unanimidad. Pierdes un rango: ahora eres ','Guilty unanimously. You lose a rank: you are now ','Einstimmig schuldig. Du verlierst einen Rang: Du bist jetzt '))}<b>${CRANK[crRank(k)][0]}</b>. (−5 ${LT(L3('reputación','reputation','Ruf'))})</span>`;}
  jlog(`${LT(L3('Consejo de guerra','Court-martial','Kriegsgericht'))}: ${gu<=1?LT(L3('absuelto','acquitted','freigesprochen')):gu===2?LT(L3('amonestado','reprimanded','verwarnt')):LT(L3('degradado','demoted','degradiert'))}.`);
  k.court=null;save();
  modal(`<h3>${LT(L3('Veredicto','Verdict','Urteil'))}</h3><p class="sub">${defL}</p>${jl.map(x=>`<p class="sub">${x}</p>`).join('')}<p>${res}</p><div class="btns"><button class="btn pri" data-act="close">OK</button></div>`);};
{const _h3=ACT.home;ACT.home=function(d,el){_h3(d,el);setTimeout(()=>{const k=cr();if(S&&!B&&k&&k.court&&!$('#mroot').firstChild)courtModal();},260);};}
HOOK.on('view:company',h=>{const k=cr();if(!k||!k.court)return h;return h.replace('<h3 class="bayh">',`<div class="card"><div class="rowh"><h3>${LT(L3('Consejo de guerra pendiente','Court-martial pending','Kriegsgericht ausstehend'))}</h3><button class="btn pri" data-act="courtopen">${LT(L3('Comparecer','Appear','Erscheinen'))}</button></div></div><h3 class="bayh">`);});
ACT.courtopen=function(){courtModal();};
HOOK.on('view:company',h=>{
  const k=cr();if(!k)return h;
  if(k.spare&&!pcMech())h=`<div class="card"><div class="rowh"><h3>${LT(L3('Sin mech','No mech','Kein Mech'))}</h3><button class="btn pri" data-act="sparenow">${LT(L3('Elegir mech de reserva','Choose reserve mech','Reserve-Mech wählen'))}</button></div></div>`+h;
  const r=crRank(k),nx=CRANK[r+1],need=careerNeed(),pc=Math.min(100,Math.round(S.cb/need*100));
  const bar=(p)=>`<div style="height:6px;border-radius:3px;background:var(--line);margin:4px 0 8px"><i style="display:block;height:100%;width:${p}%;border-radius:3px;background:var(--brass)"></i></div>`;
  const card=`<div class="card"><div class="rowh"><h3>Carrera: ${CRANK[r][0]}</h3><span class="chip">${esc(k.emp)}</span></div>
  <div class="sub">${r===0?'Mando: solo tu mech. El resto de la lanza lo lleva la IA hasta tu primer ascenso.':'Mando: toda la lanza bajo tus órdenes.'}</div>
  <div class="sub">Sueldo <b>${fmt(careerSal(k))}</b> C al mes · parte del pago de cada misión <b>${Math.round(k.share*100)}&nbsp;%</b></div>
  ${nx?`<div class="sub">Ascenso a ${nx[0]}: ${k.pts} de ${nx[1]} puntos</div>${bar(Math.min(100,Math.round((k.pts-CRANK[r][1])/(nx[1]-CRANK[r][1])*100)))}`:'<div class="sub ok">Has alcanzado el máximo rango.</div>'}
  <div class="sub">Ahorros ${fmt(S.cb)} C de ${fmt(need)} C necesarios para fundar tu compañía</div>${bar(pc)}
  <div class="btns"><button class="btn pri" data-act="carfound" ${S.cb>=need?'':'disabled'}>Dejar el servicio y fundar mi compañía</button></div></div>`;
  return h.replace('<h3 class="bayh">',card+'<h3 class="bayh">');
});
{const _cv=ccView;ccView=function(){_cv();if(CCP&&CCP.career){const v=$('#view'),p=v.querySelector('p.sub');if(p)p.textContent='Eres un recién graduado de la academia. Elige tu camino de vida, reparte tus atributos y busca trabajo. Nunca morirás en combate (si te derriban, sobrevives gravemente herido).';const b=v.querySelector('[data-act=ccgo]');if(b)b.textContent='Buscar trabajo';}};}
Object.assign(ACT,{
  career(){const e=($('#era')||{}).value||'3025';MV=null;CCP={pk:null,name:'',custom:null,era:e,nm:'Cadete',paths:{aff:0,ec:0,lc:0,he:0,rl:0},ev:{},add:{BOD:0,DEX:0,RFL:0,INT:0,WIL:0,CHA:0,EDG:0},career:1};ccView();},
  carback(){CAR=null;ccView();},
  carjob(d){startCareer(+d.i);},
  carfound(){const m=pcMech(),pr=careerPrice();if(!m)return;
    modal(`<h3>Fundar tu propia compañía</h3><p class="sub">${esc(S.career.emp)} te vende tu mech, ${esc(MECHS[m.key].n)}, por ${fmt(pr)} C. El resto de mechs y pilotos prestados se quedan en la unidad. Te quedarás con ${fmt(S.cb-pr)} C para empezar.</p>
    <label class="l">Nombre de la compañía <input type="text" id="cfname" value="Los Lobos Grises" maxlength="28"></label>
    <div class="btns last"><button class="btn pri" data-act="carfound2">Fundar compañía</button><button class="btn" data-act="close">Todavía no</button></div>`,true);},
  carfound2(){const c=cr(),m=pcMech();if(!c||!m)return;const pr=careerPrice();if(S.cb<pr)return;
    const nm=(($('#cfname')||{}).value||'Los Lobos Grises').trim()||'Los Lobos Grises';
    S.cb-=pr;m.loan=false;
    S.mechs=S.mechs.filter(x=>!x.loan);S.warriors=S.warriors.filter(w=>!w.loan);
    S.mechs.forEach(x=>{if(!S.warriors.some(w=>w.id===x.pilot))x.pilot=null;});
    if(S.active){const a=S.contracts.find(x=>x.id===S.active);if(a&&!a.story){S.contracts=S.contracts.filter(x=>x!==a);S.active=null;}}
    S.career.indep=true;S.name=nm;S.mrb={rel:S.rep,exp:expLevel(),rev:0,ok:0,bad:0};
    genContracts();genMarket();jlog(`Dejas ${c.emp} y fundas ${nm}.`);save();closeModal();TAB='co';show();
    modal(`<h3>${esc(nm)} existe</h3><p class="sub">Ya eres mercenario independiente. Contrata pilotos, compra mechs y acepta contratos con la Junta.</p><div class="btns last"><button class="btn pri" data-act="close">Adelante</button></div>`,true);}
});
{const _sell=ACT.sell;ACT.sell=function(d,el){const m=S.mechs.find(x=>x.id==d.id);if(m&&m.loan&&cr())return toast('Ese mech es propiedad de la unidad.');return _sell(d,el);};}
{const _cg=ACT.ccgo;ACT.ccgo=function(d,el){if(CCP&&CCP.career){CAR={ch:ccChar(),offers:careerOffers()};careerView();return;}return _cg(d,el);};}
