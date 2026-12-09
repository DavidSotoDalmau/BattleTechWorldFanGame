/* ================= MechWarrior: fichas, escenas, negociación y creación ================= */
const attrCost=(v,a)=>Math.round(15*(v-3)*(a==='EDG'?1.5:1));
function sheetHTML(w,recruit){
  const pips=l=>'●'.repeat(l)+'<span style="opacity:.35">'+'●'.repeat(Math.max(0,7-l))+'</span>';
  const edge=w.edge==null?edgeMax(w):w.edge;
  const rowOf=k=>{const l=skillLevel(w,k),cost=k==='gun'?(w.g>0?XPC[w.g-1]:0):k==='pil'?(w.p>0?XPC[w.p-1]:0):(l<7?10*(l+1):0);
    return `<tr><td>${SKL[k][0]} <span class="sub">(${SKL[k][1]})</span></td><td style="letter-spacing:1px;font-size:11px">${pips(l)}</td><td>${recruit?'':cost?`<button class="btn sm" data-act="trsk" data-id="${w.id}" data-k="${k}" ${w.xp<cost?'disabled':''}>+1 · ${cost} XP</button>`:'máx.'}</td></tr>`;};
  const allK=Object.keys(SKL),trK=allK.filter(k=>skillLevel(w,k)>0),otK=allK.filter(k=>skillLevel(w,k)<=0),rows=trK.map(rowOf).join('')+(otK.length?`<tr><td colspan="3" class="sub" style="padding-top:8px"><b>Sin entrenar</b> (pruebas más difíciles; entrénalas con XP):</td></tr>`+otK.map(rowOf).join(''):'');
  return `<div class="dgrid" style="grid-template-columns:repeat(4,1fr);margin:8px 0">${ATTR.map(([a,n])=>{const v=w.at[a],c=attrCost(v,a);return `<div class="card" style="margin:0;padding:6px;text-align:center"><div class="sub" style="font-size:11px">${n}</div><div style="font:800 24px 'Big Shoulders Display',sans-serif;line-height:1.1">${v}</div>${recruit?'':v<9?`<button class="btn sm" style="padding:2px 6px;font-size:11px" data-act="trat" data-id="${w.id}" data-a="${a}" ${w.xp<c?'disabled':''}>+1 · ${c}</button>`:'<span class="sub" style="font-size:11px">máx.</span>'}</div>`;}).join('')}</div>
  <div class="sub">Suerte (puntos para repetir una tirada): ${edge}/${edgeMax(w)} · se recupera 1 al mes</div>
  <table style="margin-top:8px"><tr><th>Habilidad</th><th>Nivel</th><th></th></tr>${rows}</table>
  ${(w.tr||[]).length?`<h3 style="margin-top:10px">Rasgos</h3>${w.tr.map(t=>`<div class="sub"><b>${TRAITS[t].n}.</b> ${TRAITS[t].d}</div>`).join('')}`:''}
  <h3 style="margin-top:10px">Camino de vida</h3>${(w.life||[]).map(l=>`<div class="sub">${esc(l)}</div>`).join('')||'<div class="sub">Sin datos.</div>'}`;
}
function sheetModal(id,recruit){
  const w=(recruit?S.recruits:S.warriors).find(x=>x.id==id);if(!w)return;
  modal(`<div class="who big">${avW(w,76)}<h3>${esc(w.name)}${w.call?' «'+esc(w.call)+'»':''}</h3></div>${w.pc?'<div class="sub"><b>Protagonista · MechWarrior sin edad</b>: dirige la compañía y pilota tu primer mech.</div>':''}<div class="sub">Artillería ${w.g} · Pilotaje ${w.p} · ${w.w} herida(s) · ${w.xp} XP${recruit?' · recluta':''}</div>${sheetHTML(w,recruit)}<div class="btns last"><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
/* --- escenas de rol --- */
const SCENES=[
 {id:'mercado',t:'Mercado del puerto',tx:'Entre puestos de repuestos y rumores, un tendero ofrece piezas de segunda mano.',ok:()=>true,o:[
  {t:'Regatear repuestos',sk:'neg',d:0,ok:{patch:1,tx:'Consigues buenas piezas y reparas parte del blindaje de un mech.'},ko:{cb:-30000,tx:'Te timan: pagas de más por chatarra.'}},
  {t:'Comprar rumores sobre contratos',sk:'cal',d:1,ok:{rumor:1,tx:'Un contacto te susurra una oferta jugosa.'},ko:{cb:-20000,tx:'Pagas por un rumor sin valor.'}},
  {t:'Pasear sin gastar',none:1}]},
 {id:'taberna',t:'Taberna de mercenarios',tx:'Veteranos de mil guerras cuentan batallitas. Alguien busca trabajo.',ok:()=>true,o:[
  {t:'Escuchar con atención',sk:'prc',d:0,ok:{recruit:1,tx:'Detectas a un piloto con talento que busca unidad.'},ko:{tx:'Solo oyes fanfarronadas.'}},
  {t:'Jugar a las cartas',sk:'cal',d:2,ok:{cb:80000,tx:'Te llevas el bote.'},ko:{cb:-50000,tx:'Pierdes la apuesta.'}},
  {t:'Invitar una ronda a los veteranos',sk:'ldr',d:0,ok:{xp:6,tx:'Aprendes de sus historias de guerra.'},ko:{cb:-15000,tx:'Se aprovechan de tu generosidad.'}}]},
 {id:'pelea',t:'Pelea de bar',tx:'Una unidad rival provoca a tus pilotos en plena calle.',ok:()=>true,o:[
  {t:'Imponer respeto',sk:'ldr',d:1,ok:{rep:1,tx:'Se retiran sin más.'},ko:{rep:-1,tx:'Te toman el pelo delante de todos.'}},
  {t:'Resolverlo a puñetazos',sk:'arm',d:0,ok:{xp:5,tx:'Ganas y te ganas su respeto.'},ko:{w:1,tx:'Sales con un buen golpe.'}},
  {t:'Marcharse',none:1}]},
 {id:'aduana',t:'Inspección en el puerto',tx:'Los funcionarios revisan tu DropShip y buscan motivos para cobrar tasas.',ok:()=>true,o:[
  {t:'Negociar las tasas',sk:'neg',d:0,ok:{cb:20000,tx:'Se conforman con una tasa simbólica.'},ko:{cb:-40000,tx:'Te cobran de más.'}},
  {t:'Engrasar a un funcionario',sk:'cal',d:1,ok:{tx:'El problema desaparece sin papeleo.'},ko:{cb:-60000,rep:-1,tx:'Te multan por intento de soborno.'}}]},
 {id:'clinica',t:'Clínica del puerto',tx:'Un médico de la clínica necesita manos. Tus pilotos heridos aprovechan para curarse.',ok:()=>S.warriors.some(w=>w.w>0),o:[
  {t:'Ayudar y tratar a los heridos',sk:'med',d:0,ok:{heal:1,tx:'Reduces las heridas de tu compañero.'},ko:{cb:-25000,tx:'Gastas en material sin resultados.'}},
  {t:'Pagar un tratamiento caro',sk:'neg',d:2,ok:{heal:1,tx:'Consigues buen precio y la curación.'},ko:{cb:-60000,heal:1,tx:'Te curan, pero te cobran una fortuna.'}}]},
 {id:'rival',t:'Desafío en el simulador',tx:'Una unidad rival apuesta que sus pilotos superan a los tuyos en un simulador.',ok:()=>true,o:[
  {t:'Aceptar con un piloto de élite',sk:'pil',d:1,ok:{cb:60000,xp:8,rep:1,tx:'Ganas la apuesta y la fama.'},ko:{cb:-40000,tx:'Pierdes el duelo y el dinero.'}},
  {t:'Apostar a tiro de precisión',sk:'gun',d:1,ok:{cb:60000,xp:8,tx:'Tu puntería decide el duelo.'},ko:{cb:-40000,tx:'Fallas el tiro decisivo.'}},
  {t:'Declinar',none:1}]},
 {id:'academia',t:'Instructor veterano',tx:'Un instructor retirado ofrece entrenar a tus pilotos por un precio.',ok:()=>S.loc===HUB(),o:[
  {t:'Regatear el precio y entrenar',sk:'neg',d:0,ok:{xp:15,tx:'Entrenamiento barato y provechoso.'},ko:{cb:-40000,xp:8,tx:'Pagas bastante por un entrenamiento corto.'}},
  {t:'Entrenar sin regatear',sk:'tac',d:-2,ok:{cb:-30000,xp:14,skill:1,tx:'Aprendes algo nuevo.'},ko:{cb:-30000,xp:6,tx:'Sacas poco partido.'}}]},
 {id:'solaris',t:'Arenas de Solaris',tx:'En Solaris VII los combates de mechs son un espectáculo. Una liga ofrece premio a un combate de exhibición.',ok:()=>S.loc==='solaris',o:[
  {t:'Entrar en la arena',sk:'pil',d:2,ok:{cb:200000,xp:15,rep:1,tx:'Triunfas ante el público.'},ko:{cb:-80000,w:1,tx:'Te derriban en la arena.'}},
  {t:'Apostar desde la grada',sk:'cal',d:1,ok:{cb:70000,tx:'Aciertas el ganador.'},ko:{cb:-50000,tx:'La casa gana.'}}]},
 {id:'refugiados',t:'Refugiados de un mundo conquistado',tx:'Familias huidas de la guerra llegan al puerto con lo puesto.',ok:()=>dkey()>=305003||!!SYSK.length&&!!warOf(S.loc,dkey()),o:[
  {t:'Organizar ayuda',sk:'ldr',d:0,ok:{rep:2,recruit:1,tx:'Ganas aliados, y alguien se ofrece a unirse a tu unidad.'},ko:{cb:-30000,tx:'El esfuerzo se desborda y gastas fondos.'}},
  {t:'Mirar hacia otro lado',none:1}]},
 {id:'hpg',t:'Mensaje del HPG',tx:'ComStar te entrega un mensaje con noticias del frente.',ok:()=>true,o:[
  {t:'Interpretar los movimientos de tropas',sk:'tac',d:0,ok:{rumor:1,tx:'Deduces dónde habrá trabajo bien pagado.'},ko:{tx:'Son solo ruido y propaganda.'}},
  {t:'Sonsacar al operador',sk:'cal',d:1,ok:{rumor:1,tx:'Obtienes datos de primera mano.'},ko:{cb:-20000,tx:'Te cobra por información inútil.'}}]}
];
let SC=null;
function pickScene(){return pick(SCENES.filter(x=>x.ok()));}
function bestActor(sc){let best=null;for(const w of S.warriors){const o=sc.o.filter(x=>!x.none).map(x=>rpgCheck(w,x.sk,x.d).p).reduce((a,b)=>Math.max(a,b),0);if(!best||o>best.p)best={w,p:o};}return best?best.w.id:null;}
function startScene(sc){if(!sc||!S.warriors.length)return;SC={sc,actor:bestActor(sc),pend:null,used:false};sceneModal();}
function applyFx(fx,a){
  const L=[];if(!fx)return L;
  if(fx.tx)L.push(fx.tx);
  if(fx.cb){S.cb+=fx.cb;L.push(`${fx.cb>0?'Ganas':'Pierdes'} ${fmt(Math.abs(fx.cb))} C.`);}
  if(fx.hold&&S.hold){const o=S.hold.fee;S.hold.fee=Math.max(0,Math.round(o*(1+fx.hold)/1000)*1000);L.push(`Las tasas pasan de ${fmt(o)} a ${fmt(S.hold.fee)} C.`);}
  if(fx.rep){S.rep=clamp(S.rep+fx.rep,0,100);L.push(`Reputación ${fx.rep>0?'+':''}${fx.rep}.`);}
  if(fx.xp){S.warriors.forEach(w=>{w.xp+=Math.round(fx.xp/(w===a?1:2));});L.push(`${a.name} gana ${fx.xp} XP (el resto, la mitad).`);}
  if(fx.w){a.w=Math.min(5,a.w+fx.w);L.push(`${a.name} sufre ${fx.w} herida(s).`);}
  if(fx.heal){const t=S.warriors.filter(w=>w.w>0).sort((x,y)=>y.w-x.w)[0];if(t){t.w--;L.push(`${t.name} se recupera de una herida.`);}}
  if(fx.skill){const k=pick(SKEYS);a.sk[k]=Math.min(7,(a.sk[k]||0)+1);L.push(`${a.name} mejora: ${SKL[k][0]}.`);}
  if(fx.recruit){const r=mkWarrior();r.disc=1;S.recruits.push(r);L.push(`${r.name} se ofrece a unirse (oferta en Personal).`);}
  if(fx.rumor&&typeof cacheRumor==='function'&&Math.random()<.22&&cacheRumor(L)){}
  else if(fx.rumor&&S.contracts.length){const c=pick(S.contracts);c.est=Math.round(c.est*1.3/1000)*1000;c.rumor=1;L.push(`La oferta de ${c.emp} en ${SYS[c.sys].n} paga ahora un 30 % más.`);}
  if(fx.patch){{const lp=lootParts();whAdd(lp);partsLines(lp).forEach(t=>L.push(t));}const ms=S.mechs.filter(m=>m.sys===S.loc&&repairQuote(m).work>0);if(ms.length){const m=pick(ms),f=freshState(m.key);for(const l of LOCS){const mx=f.ar[l],cur=m.st.ar[l];if(!m.st.gone[l])m.st.ar[l]=cur+Math.ceil((mx-cur)*.4);const mr=f.ar[l+'r'];if(mr!==undefined&&!m.st.gone[l])m.st.ar[l+'r']=m.st.ar[l+'r']+Math.ceil((mr-m.st.ar[l+'r'])*.4);}L.push(`Reparas parte del blindaje de ${mechName(m)}.`);}}
  if(fx.item){const pool=[...Object.keys(FW).filter(x=>FW[x].c>0).map(x=>['w',x]),...Object.keys(FA).filter(x=>FA[x].c>0).map(x=>['a',x])],[t,it]=pick(pool);S.inv=S.inv||{};S.inv[it]=(S.inv[it]||0)+1;L.push(`Consigues: ${(t==='w'?FW:FA)[it].n} (a la Armería).`);}
  if(fx.job){const ks=typeof fx.job!=='string'?['inf','sab','def','bnt','crg','hos']:[fx.job],jb=jobMake(pick(ks),Math.min(3,1+rnd(3)),1.2,'Contacto anónimo');jobsEnsure();S.jobs.list.push(jb);L.push(`Te ofrecen un trabajo: ${JK[jb.k].n} (míralo en Trabajos locales).`);}
  mrbSync();return L;
}
function sceneModal(){
  const sc=SC.sc,a=S.warriors.find(w=>w.id===SC.actor)||S.warriors[0];SC.actor=a.id;
  let body;
  if(SC.pend){const pd=SC.pend,ev=pd.ev;
    body=`${reportHTML([ev])}${pd.o.none?'':`<div class="sub">${esc(ev.ok?(pd.o.ok.tx||''):(pd.o.ko.tx||''))}</div>`}
    <div class="btns last">${!ev.ok&&!SC.used&&(a.edge==null?edgeMax(a):a.edge)>0?`<button class="btn" data-act="scedge">Gastar Suerte y repetir (${a.edge==null?edgeMax(a):a.edge})</button>`:''}<button class="btn pri" data-act="sccont">Continuar</button></div>`;}
  else body=`<label class="l">Quién actúa <select data-act="scact" data-chg="1">${S.warriors.map(w=>`<option value="${w.id}" ${w.id===a.id?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label>
    ${sc.o.map((o,i)=>{if(o.none)return `<button class="btn" style="width:100%;margin-top:8px" data-act="scopt" data-i="${i}">${esc(o.t)}</button>`;const c=rpgCheck(a,o.sk,o.d);return `<button class="btn" style="width:100%;margin-top:8px;text-align:left" data-act="scopt" data-i="${i}"><b>${esc(o.t)}</b><br><span class="sub">${SKL[o.sk][0]} · necesitas ${c.need}+ (${pct(c.p)}) · ${c.parts}</span></button>`;}).join('')}`;
  modal(`<h2>${esc(sc.t)}</h2>${sc.art||''}<div class="who">${avW(a,48)}<div><div class="sub">${esc(SYS[S.loc].n)}</div><b>${esc(a.name)}</b></div></div><p>${esc(sc.tx)}</p>${body}`,true);
}
function sceneRoll(o){const a=S.warriors.find(w=>w.id===SC.actor);const c=rpgCheck(a,o.sk,o.d);SC.pend={o,ev:rpgRoll(a,c)};}
/* --- negociación de contratos --- */
function negotiate(c){
  const a=roleW('neg')||S.warriors[0];if(!a)return;
  const ck=rpgCheck(a,'neg',c.df),ev=rpgRoll(a,ck);c.neg=true;let tx;
  if(ev.ok){const k=rnd(3);if(k===0){c.est=Math.round(c.est*1.1/1000)*1000;tx=`Consigues un 10 % más de pago (${fmt(c.est)} C por misión).`;}else if(k===1){c.salv=Math.min(90,c.salv+15);tx=`Consigues más derechos de salvamento (${c.salv} %).`;}else{c.trans=Math.min(100,c.trans+50);tx=`El empleador paga más transporte (${c.trans} %).`;}}
  else{c.est=Math.round(c.est*.95/1000)*1000;tx=`El empleador se ofende y recorta el pago un 5 % (${fmt(c.est)} C por misión).`;}
  save();modal(`<h3>Negociación con ${esc(c.emp)}</h3>${reportHTML([ev])}<p>${tx}</p><div class="btns last"><button class="btn pri" data-act="negok">Continuar</button></div>`,true);
}
/* --- creación del comandante (caminos de vida) --- */
let CCP=null;
function ccChar(){
  const c=rpgBlank();
  STAGES.forEach(([st,lab])=>{rpgPath(c,PATHS[st][CCP.paths[st]],lab);const e=CCP.ev[st];if(e)rpgEvent(c,e.roll,e.sk);});
  for(const a in CCP.add)c.at[a]=clamp(c.at[a]+CCP.add[a],2,10);
  c.name=CCP.nm;c.call=(CCP.call||'').trim();return rpgDerive(c,false);
}
function ccView(){
  $('#top').style.display='none';$('#nav').style.display='none';const v=$('#view'),st=v.scrollTop;v.className='';
  const c=ccChar(),used=Object.values(CCP.add).reduce((a,b)=>a+b,0),left=6-used;
  v.innerHTML=`<h2>Tu ficha de MechWarrior</h2><p class="sub">Tú eres el protagonista: un MechWarrior que no envejece, dirige la compañía mercenaria y pilota el primer mech de la lanza. Nunca morirá en combate (si te derriban, sobrevives gravemente herido). Elige un camino de vida en cada etapa y tira los sucesos: tu pasado define atributos, habilidades y rasgos. Después reparte 6 puntos de atributo.</p>
  <div class="card"><label class="l">Nombre <input type="text" id="ccname" data-act="ccnm" data-chg="1" value="${esc(CCP.nm)}" maxlength="24" style="flex:1"></label><label class="l">Indicativo <input type="text" id="cccall" data-act="cccall" data-chg="1" value="${esc(CCP.call||'')}" maxlength="16" placeholder="opcional" style="flex:1"></label>
  ${STAGES.map(([k,lab])=>`<label class="l">${lab} <select data-act="ccpath" data-s="${k}" data-chg="1" style="flex:1">${PATHS[k].map((p,i)=>`<option value="${i}" ${CCP.paths[k]===i?'selected':''}>${p.n}</option>`).join('')}</select></label>`).join('')}
  <div class="btns"><button class="btn" data-act="ccroll">Tirar los sucesos de vida</button></div>
  ${STAGES.map(([k,lab])=>CCP.ev[k]?`<div class="dr" style="margin-top:6px"><span class="sub" style="width:120px">${lab}</span>${diceH(CCP.ev[k].dice)}<span class="sub">${esc(EVT[CCP.ev[k].roll].t)}</span></div>`:'').join('')}</div>
  <div class="card"><h3>Atributos <span class="sub">(${left} puntos por repartir)</span></h3><div class="dgrid" style="grid-template-columns:repeat(4,1fr)">${ATTR.map(([a,n])=>`<div style="text-align:center"><div class="sub" style="font-size:11px">${n}</div><div style="font:800 24px 'Big Shoulders Display',sans-serif">${c.at[a]}</div><div style="display:flex;gap:4px;justify-content:center"><button class="btn sm" style="padding:2px 8px" data-act="ccat" data-a="${a}" data-d="-1" ${CCP.add[a]<=0?'disabled':''}>−</button><button class="btn sm" style="padding:2px 8px" data-act="ccat" data-a="${a}" data-d="1" ${left<=0||c.at[a]>=9?'disabled':''}>+</button></div></div>`).join('')}</div></div>
  <div class="card"><h3>Resultado</h3><div class="sub">Artillería <b>${c.g}</b> · Pilotaje <b>${c.p}</b> (menos es mejor) · Suerte ${c.edge}</div><div style="margin:6px 0">${skChips(c,12)}${c.tr.map(t=>`<span class="chip">${TRAITS[t].n}</span>`).join('')}</div>${c.life.map(l=>`<div class="sub">${esc(l)}</div>`).join('')}</div>
  <div class="btns"><button class="btn pri" data-act="ccgo">Comenzar la campaña</button><button class="btn" data-act="ccback">Volver</button></div>`;
  v.scrollTop=st;
}
Object.assign(ACT,{
  new(d){MV=null;const n=($('#cname')||{}).value||'',e=($('#era')||{}).value||'3025';CCP={pk:d.k,name:n.trim(),custom:null,era:e,nm:'Comandante',paths:{aff:0,ec:0,lc:0,he:0,rl:0},ev:{},add:{BOD:0,DEX:0,RFL:0,INT:0,WIL:0,CHA:0,EDG:0}};ccView();},
  bgo(){if(!BUILD.picks.length)return;MV=null;const left=BUILD.cb-BUILD.picks.reduce((a,k)=>a+MECHS[k].c,0),b=BUILD;BUILD=null;CCP={pk:null,name:b.name,custom:{mechs:b.picks,cb:left},era:b.era,nm:'Comandante',paths:{aff:0,ec:0,lc:0,he:0,rl:0},ev:{},add:{BOD:0,DEX:0,RFL:0,INT:0,WIL:0,CHA:0,EDG:0}};ccView();},
  cccall(d,el){CCP.call=el.value.trim();},
  ccnm(d,el){CCP.nm=el.value.trim()||'Comandante';},
  ccpath(d,el){CCP.paths[d.s]=+el.value;CCP.ev[d.s]=null;ccView();},
  ccroll(){STAGES.forEach(([k])=>{const roll=r2(),dice=LD.slice();CCP.ev[k]={roll,dice,sk:pick(SKEYS)};});ccView();},
  ccat(d){const a=d.a,dl=+d.d,used=Object.values(CCP.add).reduce((x,y)=>x+y,0);if(dl>0&&used>=6)return;if(dl<0&&CCP.add[a]<=0)return;CCP.add[a]+=dl;ccView();},
  ccgo(){const c=ccChar();startCampaign(CCP.pk,CCP.name,CCP.custom,CCP.era,c);CCP=null;const pc=pcW();if(pc){const m=pcMech();modal(`<h3>Bienvenido, ${esc(pc.name)}${pc.call?' «'+esc(pc.call)+'»':''}</h3><div class="sub">Diriges la compañía y pilotas ${m?esc(mechName(m)):'tu mech'}. Tu mech siempre combate y viaja contigo.</div>${sheetHTML(pc,true)}<div class="btns last"><button class="btn pri" data-act="close">A por el primer contrato</button></div>`);}},
  ccback(){CCP=null;menuView();},
  sheet(d){sheetModal(d.id,d.r==='1');},
  trsk(d){const w=S.warriors.find(x=>x.id==d.id),k=d.k;let c;
    if(k==='gun'){if(w.g<=0)return;c=XPC[w.g-1];if(w.xp<c)return;w.xp-=c;w.g--;}else if(k==='pil'){if(w.p<=0)return;c=XPC[w.p-1];if(w.xp<c)return;w.xp-=c;w.p--;}
    else{const l=skillLevel(w,k);c=10*(l+1);if(l>=7||w.xp<c)return;w.xp-=c;w.sk[k]=l+1;}
    save();sheetModal(w.id);},
  trat(d){const w=S.warriors.find(x=>x.id==d.id),a=d.a,v=w.at[a],c=attrCost(v,a);if(v>=9||w.xp<c)return;w.xp-=c;w.at[a]=v+1;save();sheetModal(w.id);},
  role(d,el){if(d.r==='cmd'){hubView();return toast('El comandante eres tú: el protagonista no se puede relevar.');}S.roles=S.roles||{};S.roles[d.r]=el.value?+el.value:null;save();hubView();},
  hire(d){const w=S.recruits.find(x=>x.id==d.id),c=recruitCost(w);if(c>S.cb)return toast('Fondos insuficientes.');S.cb-=c;delete w.disc;S.warriors.push(w);S.recruits=S.recruits.filter(x=>x!==w);autoRoles(false);jlog(`Contratas a ${w.name}.`);save();hubView();},
  city(){if(S.cityDay===S.day)return toast('Ya has salido hoy; descansa un día.');if(!S.warriors.length)return;addDays(1);S.cityDay=S.day;save();topBar();startScene(pickScene());},
  scact(d,el){SC.actor=+el.value;sceneModal();},
  scopt(d){const o=SC.sc.o[+d.i];if(o.none){closeModal();SC=null;return;}sceneRoll(o);sceneModal();},
  scedge(){const a=S.warriors.find(w=>w.id===SC.actor);if(a.edge==null)a.edge=edgeMax(a);if(a.edge<=0)return;a.edge--;SC.used=true;sceneRoll(SC.pend.o);sceneModal();},
  sccont(){const a=S.warriors.find(w=>w.id===SC.actor),pd=SC.pend,fx=pd.ev.ok?pd.o.ok:pd.o.ko,L=applyFx(fx,a);SC=null;save();topBar();
    modal(`<h3>Resultado</h3>${L.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="scend">Aceptar</button></div>`,true);},
  scend(){closeModal();hubView();},
  cneg(d){const c=S.contracts.find(x=>x.id==d.id);if(!c||c.neg)return;negotiate(c);},
  negok(){closeModal();hubView();},
  rtrip(){closeModal();MV=null;hubView();if(Math.random()<.35)setTimeout(()=>{if(S&&!B&&!SB&&!$('#mroot').firstChild)startScene(pickScene());},120);}
});
