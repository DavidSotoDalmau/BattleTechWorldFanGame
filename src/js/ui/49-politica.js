/* ====== POLÍTICA: reputación por facción, medallas, títulos, feudos y conquista de mundos (reino propio) ======
   La reputación general (S.rep) sigue siendo tu fama profesional; además cada gran Casa o estado lleva su propio marcador
   (-100..100) con aliados y rivales. Esa relación mejora los contratos, abre medallas, títulos nobiliarios y feudos y, con
   tres regimientos (108 mechs en lanzas), permite conquistar un mundo y fundar tu propio estado. */
const REPF=Object.keys(EMPN).concat(['IND']);
const POLRIV={};const POLALLY={FS:['FC','LA'],LA:['FC','FS'],FC:['FS','LA']};
[['FS','DC'],['FS','CC'],['FS','FWL'],['LA','DC'],['LA','FWL'],['FC','DC'],['FC','CC'],['FC','FWL'],['DC','FRR'],['CC','MOC'],['CC','TC'],['TC','MOC'],['FWL','CC']].forEach(([a,b])=>{(POLRIV[a]=POLRIV[a]||[]).push(b);(POLRIV[b]=POLRIV[b]||[]).push(a);});
const polName=c=>c==='IND'?TX('Clientes independientes','Independent clients','Unabhängige Kunden'):c==='REALM'?(S.pol&&S.pol.realm?S.pol.realm.n:S.name):(EMPN[c]||(FAC[c]&&FAC[c].n)||c);
const POLTIER=[[-50,L3('Enemigo','Enemy','Feind')],[-20,L3('Hostil','Hostile','Feindselig')],[10,L3('Desconocido','Unknown','Unbekannt')],[30,L3('Conocido','Known','Bekannt')],[50,L3('Respetado','Respected','Angesehen')],[70,L3('Honrado','Honoured','Geehrt')],[90,L3('Leal','Loyal','Loyal')],[101,L3('Héroe','Hero','Held')]];
const polTier=v=>LT(POLTIER.find(t=>v<t[0])[1]);
const MEDT=[[30,L3('Medalla al Mérito','Merit Medal','Verdienstmedaille')],[55,L3('Cruz del Valor','Cross of Valour','Tapferkeitskreuz')],[80,L3('Estrella de Honor','Star of Honour','Ehrenstern')]];
const TITT=[[60,6,4000,L3('Caballero','Knight','Ritter')],[75,12,12000,L3('Barón','Baron','Baron')],[90,20,30000,L3('Conde','Count','Graf')]];
function pol(){if(!S.pol)S.pol={fr:{IND:10},n:{},medals:[],titles:{},fiefs:[],log:[],m:Math.floor(S.day/30),realm:null};return S.pol;}
const polVal=c=>pol().fr[c]||0;
const polCodeOf=c=>c.fc||Object.keys(EMPN).find(k=>EMPN[k]===c.emp)||'IND';
const polLog=m=>{const P=pol();P.log.unshift(m);P.log=P.log.slice(0,14);jlog(m);};
function polSet(c,x){const P=pol();P.fr[c]=clamp((P.fr[c]||0)+x,-100,100);}
function polRep(code,d,ef){
  if(!REPF.includes(code))return [];
  const lines=[],P=pol();polSet(code,d);
  lines.push(TX('Reputación con '+polName(code)+': '+(d>0?'+':'')+d+' ('+polTier(polVal(code))+').','Reputation with '+polName(code)+': '+(d>0?'+':'')+d+' ('+polTier(polVal(code))+').','Ansehen bei '+polName(code)+': '+(d>0?'+':'')+d+' ('+polTier(polVal(code))+').'));
  if(d>0){(POLALLY[code]||[]).forEach(a=>polSet(a,Math.round(d/3)));(POLRIV[code]||[]).forEach(r=>polSet(r,-Math.round(d/2)));
    if(ef&&REPF.includes(ef)&&ef!==code){polSet(ef,-Math.round(d/2));lines.push(TX('Sus enemigos de '+polName(ef)+' te miran peor.','Their enemies at '+polName(ef)+' think less of you.','Ihre Feinde bei '+polName(ef)+' schätzen dich weniger.'));}}
  return lines;
}
function polGrant(code){
  const P=pol(),v=polVal(code),lines=[],nm=polName(code);
  MEDT.forEach(([thr,name],i)=>{if(v>=thr&&!P.medals.some(m=>m.f===code&&m.t===i)){P.medals.push({f:code,t:i,day:S.day});lines.push(`<span class="ok">🎖 ${TX('Condecoración: '+LT(name)+' de '+nm+'.','Decoration: '+LT(name)+' of '+nm+'.','Auszeichnung: '+LT(name)+' von '+nm+'.')}</span>`);polLog('Condecoración: '+LT(name)+' ('+nm+').');}});
  const n=P.n[code]||0,cur=P.titles[code];let best=-1;TITT.forEach(([thr,need],i)=>{if(v>=thr&&n>=need)best=i;});
  if(best>(cur===undefined?-1:cur)){P.titles[code]=best;lines.push(`<span class="ok">👑 ${TX(nm+' te concede el título de '+LT(TITT[best][3])+' (estipendio '+fmt(TITT[best][2])+' C al mes).',nm+' grants you the title of '+LT(TITT[best][3])+' (stipend '+fmt(TITT[best][2])+' C a month).',nm+' verleiht dir den Titel '+LT(TITT[best][3])+' (Stipendium '+fmt(TITT[best][2])+' C im Monat).')}</span>`);polLog('Título: '+LT(TITT[best][3])+' de '+nm+'.');}
  if((P.titles[code]||-1)>=1&&v>=80&&!P.fiefs.some(f=>f.f===code)){
    const c=SYSK.filter(k=>OWN(k)===code&&POP(k)>0&&POP(k)<3e6&&!(S.conq&&S.conq[k])&&!P.fiefs.some(f=>f.sys===k)).sort((a,b)=>hyp(S.loc,a)-hyp(S.loc,b))[0];
    if(c){P.fiefs.push({sys:c,f:code,day:S.day});lines.push(`<span class="ok">🏰 ${TX(nm+' te concede el feudo de '+SYS[c].n+' (ingresos '+fmt(polFiefInc(c))+' C al mes).',nm+' grants you the fief of '+SYS[c].n+' (income '+fmt(polFiefInc(c))+' C a month).',nm+' belehnt dich mit '+SYS[c].n+' (Einkommen '+fmt(polFiefInc(c))+' C im Monat).')}</span>`);polLog('Feudo: '+SYS[c].n+' ('+nm+').');}}
  return lines;
}
const polFiefInc=k=>Math.round(Math.pow(Math.max(1,POP(k)),.3)*150/100)*100;
const polTaxBase=k=>Math.round(Math.pow(Math.max(1,POP(k)),.32)*180/100)*100;
function polTaxInc(k){return polTaxBase(k);}   // la gestión de colonias (60-colonias.js) lo sustituye por el ingreso neto real
function polAppend(lines){if(!lines.length)return;const lg=document.querySelector('#mroot .lg');if(lg)lg.insertAdjacentHTML('beforeend',lines.map(l=>`<div>${l}</div>`).join(''));}
function polFinish(code,res,c){
  if(!code||!REPF.includes(code))return [];
  const P=pol();
  if(res==='win'){const gain=3+2*(c.df||0)+(c.types?c.types.length:1)+(c.pl?8:0);P.n[code]=(P.n[code]||0)+1;return polRep(code,gain,c.ef).concat(polGrant(code));}
  return polRep(code,-(4+(c.df||0)));
}
/* resultados de misiones */
{const _sr=showResult;showResult=function(res){
  const c0=B&&B.mission?S.contracts.find(x=>x.id===B.mission.contract):null;
  const info=c0&&!c0.plc&&!c0.pl&&!c0.conq?{code:polCodeOf(c0),c:{df:c0.df,types:c0.types,ef:c0.ef}}:null;
  _sr.apply(this,arguments);
  if(info&&!S.contracts.includes(c0))polAppend(polFinish(info.code,res==='win'?'win':'fail',info.c));};}
{const _pw=plWin;plWin=function(){
  const P=S.plan,c=P&&S.contracts.find(x=>x.id===P.cid);
  if(c&&c.conq)return conqWin(c);
  const info=c?{code:polCodeOf(c),c:{df:c.df,types:c.types,ef:c.ef,pl:1}}:null;
  _pw();if(info)polAppend(polFinish(info.code,'win',info.c));};}
{const _pf=plFail;plFail=function(why){
  const P=S.plan,c=P&&S.contracts.find(x=>x.id===P.cid);
  if(c&&c.conq)return conqFail(c,why);
  const info=c?{code:polCodeOf(c),c:{df:c.df}}:null;
  _pf(why);if(info)polAppend(polFinish(info.code,'fail',info.c));};}
/* contratos: la relación con cada facción los mejora */
{const _gc=genContracts;genContracts=function(){
  _gc.apply(this,arguments);
  if(!S)return;
  S.contracts=S.contracts.filter(c=>{if(c.fx||c.id===S.active||c.special||c.story||c.order||c.pl||c.conq)return true;const code=polCodeOf(c);return !(REPF.includes(code)&&polVal(code)<=-30);});
  for(const c of S.contracts){if(c.fx||c.special||c.story||c.order||c.pl||c.conq)continue;c.fx=1;const code=polCodeOf(c);c.fc=code;const v=polVal(code);
    if(v>0)c.est=Math.round(c.est*(1+v/250)/1000)*1000;
    if(v>=30)c.trans=100;
    if(v>=50&&Math.random()<.3){c.elite=1;c.est=Math.round(c.est*1.35/1000)*1000;c.salv=Math.min(90,(c.salv||30)+20);c.trans=100;c.ctx=(c.ctx?c.ctx+' · ':'')+TX('Contrato de confianza de '+polName(code),'Trusted contract from '+polName(code),'Vertrauensvertrag von '+polName(code));}}
};}
/* paga mensual: estipendios, feudos e impuestos del reino; se retiran títulos y feudos si la facción te da la espalda */
function polTick(){
  if(!S)return;const P=pol(),m=Math.floor(S.day/30);
  while(P.m<m){P.m++;let inc=0;
    for(const code in P.titles){if(polVal(code)<30){polLog('Pierdes el título de '+LT(TITT[P.titles[code]][3])+' de '+polName(code)+'.');delete P.titles[code];continue;}inc+=TITT[P.titles[code]][2];}
    P.fiefs=P.fiefs.filter(f=>{if(polVal(f.f)<40){polLog('Pierdes el feudo de '+SYS[f.sys].n+'.');return false;}inc+=polFiefInc(f.sys);return true;});
    if(P.realm)inc+=P.realm.planets.reduce((a,k)=>a+polTaxInc(k),0);
    if(inc>0){S.cb+=inc;polLog('Ingresos políticos: '+fmt(inc)+' C.');}
    for(const code in P.fr){if(P.fr[code]>0&&code!=='IND'&&Math.random()<.3)P.fr[code]--;}}
}
HOOK.on('days',()=>polTick());
/* mundos conquistados: el propietario pasa a ser tu reino */
{const _oa=ownerAt;ownerAt=function(id,key){
  if(typeof S!=='undefined'&&S&&S.conq&&S.conq[id]){const nm=S.pol&&S.pol.realm?S.pol.realm.n:S.name;if(!FAC.REALM||FAC.REALM.n!==nm)FAC.REALM={n:nm,c:'#f4f4f4'};return 'REALM';}
  return _oa(id,key);};}
/* conquista */
const REGM=36,REGN=3;
const polMechs=()=>lcGet().reduce((a,l)=>a+lcMechs(l).length,0);
const polRegs=()=>Math.floor(polMechs()/REGM);
const polOrigin=()=>{const R=S.pol&&S.pol.realm;return S.polFrom&&R&&R.planets.includes(S.polFrom)?S.polFrom:S.loc;};
function conqTargets(){
  const o=polOrigin(),ok=k=>inhab(k)&&OWN(k)!=='REALM'&&FAC[OWN(k)]&&POP(k)>=5e4;
  const L=SYSK.filter(ok).sort((a,b)=>hyp(o,a)-hyp(o,b)).slice(0,8);
  if(ok(S.loc)&&!L.includes(S.loc))L.unshift(S.loc);   // el mundo en el que estás siempre se ofrece
  return L.map(k=>({k,own:OWN(k),pop:POP(k),df:POP(k)<2e5?0:POP(k)<1e6?1:POP(k)<4e6?2:3}));
}
const conqCost=df=>150000*(1+df);
function conqStart(id){
  const t=conqTargets().find(x=>x.k===id);if(!t)return;
  if(polRegs()<REGN)return toast(TX('Necesitas tres regimientos ('+REGN*REGM+' mechs en lanzas).','You need three regiments ('+REGN*REGM+' mechs in lances).','Du brauchst drei Regimenter ('+REGN*REGM+' Mechs in Lanzen).'));
  const cost=conqCost(t.df);if(S.cb<cost)return toast(TX('Fondos insuficientes: la campaña cuesta '+fmt(cost)+' C en suministros.','Not enough funds: the campaign costs '+fmt(cost)+' C in supplies.','Nicht genug Geld: die Kampagne kostet '+fmt(cost)+' C Nachschub.'));
  const here=S.loc;S.cb-=cost;S.loc=id;S.mechs.forEach(m=>{m.sys=id;});addDays(id===here?0:8+2*t.df);
  const c={id:newId(),sys:id,emp:S.pol&&S.pol.realm?S.pol.realm.n:S.name,df:t.df,types:['pl'],done:0,salv:40,foe:isClan(t.own)?'clan':'is',cl:isClan(t.own)?t.own:null,ef:t.own,ctx:TX('Conquista de '+SYS[id].n,'Conquest of '+SYS[id].n,'Eroberung von '+SYS[id].n),gar:Math.round(PGAR[t.df]*(.9+Math.random()*.2)*10)/10,gerr:Math.round((Math.random()*.45-.2)*100)/100,trans:0,tcost:0,est:0,due:S.day+400,pl:1,conq:1,tv2:1,fx:1};
  S.contracts.push(c);S.active=c.id;save();closeModal();ACT.deploy({},{});
}
function conqWin(c){
  const P=S.plan,sys=c.sys,owner=c.ef,first=!pol().realm;
  S.conq=S.conq||{};S.conq[sys]=1;const R=pol();
  if(first)R.realm={n:S.name,planets:[],founded:S.day,cap:sys};R.realm.planets.push(sys);
  const lines=[];
  if(REPF.includes(owner)){polSet(owner,-30);(POLALLY[owner]||[]).forEach(a=>polSet(a,-10));(POLRIV[owner]||[]).forEach(r=>polSet(r,8));lines.push(TX('Tu ataque indigna a '+polName(owner)+' y a sus aliados; sus rivales lo celebran.','Your attack enrages '+polName(owner)+' and its allies; its rivals cheer.','Dein Angriff erzürnt '+polName(owner)+' und seine Verbündeten; die Rivalen jubeln.'));}
  S.rep=Math.min(100,S.rep+10);S.warriors.forEach(w=>{w.xp=(w.xp||0)+15;});
  S.active=null;S.contracts=S.contracts.filter(x=>x!==c);const days=P.turn;plClose();addDays(days);polLog('Conquistas '+SYS[sys].n+'.');save();
  const inc=R.realm.planets.reduce((a,k)=>a+polTaxInc(k),0);
  modal(`<h2>${TX('¡Mundo conquistado!','World conquered!','Welt erobert!')}</h2><p>${first?TX('Has tomado '+esc(SYS[sys].n)+' y fundas tu propio estado: '+esc(R.realm.n)+'.','You take '+esc(SYS[sys].n)+' and found your own state: '+esc(R.realm.n)+'.','Du nimmst '+esc(SYS[sys].n)+' ein und gründest deinen eigenen Staat: '+esc(R.realm.n)+'.'):TX('Has tomado '+esc(SYS[sys].n)+' y tu estado crece.','You take '+esc(SYS[sys].n)+' and your state grows.','Du nimmst '+esc(SYS[sys].n)+' ein und dein Staat wächst.')}</p><div class="lg">${lines.map(l=>`<div>${l}</div>`).join('')}<div>${TX('Impuestos del reino: '+fmt(inc)+' C al mes ('+R.realm.planets.length+' mundo(s)).','Realm taxes: '+fmt(inc)+' C a month ('+R.realm.planets.length+' world(s)).','Steuern des Reichs: '+fmt(inc)+' C im Monat ('+R.realm.planets.length+' Welt(en)).')}</div></div><div class="btns"><button class="btn pri" data-act="home">${TX('Volver a la base','Back to base','Zurück zur Basis')}</button></div>`,true);
}
function conqFail(c,why){
  const P=S.plan;S.active=null;S.contracts=S.contracts.filter(x=>x!==c);S.rep=Math.max(0,S.rep-4);const days=P.turn;plClose();addDays(days);polLog('Conquista fallida.');save();
  modal(`<h2>${TX('Conquista fallida','Conquest failed','Eroberung gescheitert')}</h2><p>${why}</p><p class="sub">${TX('Pierdes los suministros y algo de prestigio; puedes volver a intentarlo.','You lose the supplies and some prestige; you can try again.','Du verlierst den Nachschub und etwas Ansehen; du kannst es erneut versuchen.')}</p><div class="btns"><button class="btn pri" data-act="home">${TX('Volver a la base','Back to base','Zurück zur Basis')}</button></div>`,true);
}
/* interfaz */
/* medallón circular con el logo y un anillo de progreso (reputación −100…100; verde si es positiva, rojo si negativa) */
function repRing(c,v,px){
  const R=36,C=2*Math.PI*R,f=Math.max(0,Math.min(1,(v+100)/200)),col=v<0?'#e0624c':'var(--brass)';
  return `<div class="rr" style="width:${px}px;height:${px}px" title="${v}"><svg viewBox="0 0 80 80" width="${px}" height="${px}"><circle cx="40" cy="40" r="${R}" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="40" cy="40" r="${R}" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C*f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/></svg><span class="rr-in">${facEmblem(c,Math.round(px*.58))}</span><em>${v}</em></div>`;
}
function polModal(){
  const P=pol(),rows=REPF.map(c=>({c,v:polVal(c)})).sort((a,b)=>b.v-a.v).map(({c,v})=>{const t=P.titles[c],md=P.medals.filter(m=>m.f===c).length;
    return `<div class="rp"><div class="rp-ring">${repRing(c,v,84)}</div><b>${esc(polName(c))}</b><span class="sub">${polTier(v)}${t!==undefined?' · '+LT(TITT[t][3]):''}${md?' · 🎖'+md:''}</span></div>`;}).join('');
  const medals=P.medals.map(m=>`<div class="sub">🎖 ${esc(LT(MEDT[m.t][1]))} · ${esc(polName(m.f))}</div>`).join('')||`<div class="sub">${TX('Aún sin condecoraciones.','No decorations yet.','Noch keine Auszeichnungen.')}</div>`;
  const fiefs=P.fiefs.map(f=>`<div class="sub">🏰 ${esc(SYS[f.sys].n)} · ${esc(polName(f.f))} · ${fmt(polFiefInc(f.sys))} C/${TX('mes','month','Monat')}</div>`).join('');
  const n=polMechs(),regs=polRegs(),ready=regs>=REGN;
  const realm=P.realm?`<div class="sub ok">${TX('Reino','Realm','Reich')}: <b>${esc(P.realm.n)}</b> · ${P.realm.planets.map(k=>esc(SYS[k].n)).join(', ')} · ${fmt(P.realm.planets.reduce((a,k)=>a+polTaxInc(k),0))} C/${TX('mes','month','Monat')}</div>`:'';
  const R0=P.realm,orig=polOrigin(),opts=R0?[...new Set([S.loc,...R0.planets])].filter(k=>SYS[k]):[],sel=opts.length>1?`<div class="rowh" style="padding:4px 0"><label class="l">${TX('Mundo de operaciones','Base world','Einsatzwelt')} <select data-act="polfrom" data-chg="1">${opts.map(k=>`<option value="${k}"${k===orig?' selected':''}>${esc(SYS[k].n)}${k===S.loc?' ★':''}</option>`).join('')}</select></label>${orig!==S.loc?`<button class="btn sm" data-act="polgo">${TX('Trasladar la unidad allí','Move the unit there','Einheit dorthin verlegen')}</button>`:`<span class="sub">${TX('★ la unidad está aquí','★ the unit is here','★ die Einheit ist hier')}</span>`}</div>`:'',tg=ready?conqTargets().map(t=>`<div class="rowh" style="padding:3px 0"><div><b>${esc(SYS[t.k].n)}</b> <span class="sub">${esc(polName(t.own))} · ${fmt(t.pop)} ${TX('hab.','pop.','Einw.')} · ${esc(DIFF[t.df].n)} · ${t.k===S.loc?'★ '+TX('estás aquí','you are here','du bist hier'):Math.round(hyp(polOrigin(),t.k))+' al'}</span> <span class="sub">· ${TX('guarnición ~','garrison ~','Garnison ~')}${PGAR[t.df]} ${TX('lanzas eq.','lance-eq.','Lanzen-Äq.')}</span></div><button class="btn sm" data-act="conq" data-id="${t.k}">${TX('Conquistar','Conquer','Erobern')} (${fmt(conqCost(t.df))} C)</button></div>`).join(''):`<div class="sub warn">${TX('Para conquistar un mundo necesitas tres regimientos: '+REGN*REGM+' mechs repartidos en lanzas (Compañía > Gestionar lanzas). Ahora tienes '+n+' ('+regs+' regimiento(s)).','To conquer a world you need three regiments: '+REGN*REGM+' mechs assigned to lances (Company > Manage lances). You now have '+n+' ('+regs+' regiment(s)).','Um eine Welt zu erobern, brauchst du drei Regimenter: '+REGN*REGM+' Mechs in Lanzen (Kompanie > Lanzen verwalten). Jetzt hast du '+n+' ('+regs+' Regiment(er)).')}</div>`;
  modal(`<h2>${TX('Política','Politics','Politik')}</h2><p class="sub">${TX('Tu reputación con cada Casa mejora sus contratos (más paga, mejores condiciones), y con la suficiente te llegan condecoraciones, títulos nobiliarios y feudos. Servir a una Casa enfada a sus rivales.','Your reputation with each House improves its contracts (better pay and terms), and enough of it earns decorations, noble titles and fiefs. Serving a House angers its rivals.','Dein Ansehen bei jedem Haus verbessert dessen Aufträge (mehr Sold, bessere Bedingungen), und genug davon bringt Auszeichnungen, Adelstitel und Lehen. Ein Haus zu dienen erzürnt seine Rivalen.')}</p><div class="rpg">${rows}</div><h3>${TX('Honores','Honours','Ehren')}</h3>${medals}${fiefs}${realm}<h3>${TX('Conquista','Conquest','Eroberung')}</h3>${sel}${tg}<div class="btns last"><button class="btn pri" data-act="close">${TX('Cerrar','Close','Schließen')}</button></div>`);
}
Object.assign(ACT,{pol(){polModal();},conq(d){conqStart(d.id);},
  polfrom(d,el){S.polFrom=el.value;polModal();},
  polgo(){const id=polOrigin();if(id===S.loc)return;const P=typeof planTrip==='function'?planTrip(S.loc,id):null;if(!P)return toast(TX('No hay ruta de salto hasta ese mundo.','No jump route to that world.','Keine Sprungroute.'));if(P.cost>S.cb)return toast(TX('Fondos insuficientes para el viaje ('+fmt(P.cost)+' C).','Not enough funds for the trip ('+fmt(P.cost)+' C).','Nicht genug Geld.'));S.cb-=P.cost;S.loc=id;S.mechs.filter(m=>!m.gar).forEach(m=>{m.sys=id;});addDays(P.days);jlog(TX('La unidad se traslada a '+SYS[id].n+'.','The unit moves to '+SYS[id].n+'.','Die Einheit zieht nach '+SYS[id].n+'.'));save();polModal();}});
HOOK.on('view:company',h=>{
  if(!S)return h;const P=pol(),top=REPF.map(c=>({c,v:polVal(c)})).sort((a,b)=>b.v-a.v)[0];
  return `<div class="card"><div class="rowh"><h3>${TX('Política','Politics','Politik')}</h3><button class="btn" data-act="pol">${TX('Ver relaciones','View relations','Beziehungen')}</button></div><div class="sub">${top&&top.v>0?esc(polName(top.c))+': '+polTier(top.v):TX('Sin relaciones destacadas.','No notable relations.','Keine besonderen Beziehungen.')} · 🎖 ${P.medals.length}${Object.keys(P.titles).length?' · 👑 '+Object.keys(P.titles).length:''}${P.fiefs.length?' · 🏰 '+P.fiefs.length:''}${P.realm?' · '+esc(P.realm.n)+' ('+P.realm.planets.length+')':''}</div></div>`+h;
});
