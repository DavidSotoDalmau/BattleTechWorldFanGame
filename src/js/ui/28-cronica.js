/* ================= crónica, noticias, epílogo y honor Clan ================= */
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const tlDate=e=>e.yr?String(Math.floor(e.k/100)):MESES[(e.k%100)-1]+' de '+Math.floor(e.k/100);
function viewChron(){
  const k=dkey(),past=TL.filter(e=>e.k<=k).sort((a,b)=>b.k-a.k||TL.indexOf(b)-TL.indexOf(a));
  return `<h2>Crónica</h2><p class="sub"><b>${esc(eraName(k))}</b> · ${dateStr()}. La campaña termina con el fin de la invasión Clan (3060).</p>${past.map(e=>`<div class="card"><div class="sub">${tlDate(e)}</div><h3>${esc(e.t)}</h3><p>${esc(e.b)}</p></div>`).join('')||'<div class="card sub">Aún no hay entradas.</div>'}`;
}
function epilogueHTML(){
  const m=S.mrb,days=S.day;
  return `<div class="card"><h2>Epílogo: el fin de la invasión</h2><p>En 3060 la Fuerza de Tarea Serpent aniquila al Clan Jaguar de Humo en Huntress y el Gran Rechazo pone fin a la invasión Clan. Tu compañía, ${esc(S.name)}, ha vivido ${Math.floor(days/360)} años de guerras e intrigas.</p>
  <table><tr><td>Contratos cumplidos</td><td>${m.ok}</td></tr><tr><td>Contratos incumplidos</td><td>${m.bad}</td></tr><tr><td>Calificación de la Junta</td><td>${EXPN[m.exp]} · fiabilidad ${relLetter(m.rel)}</td></tr><tr><td>Mechs en la compañía</td><td>${S.mechs.length}</td></tr><tr><td>Pilotos</td><td>${S.warriors.length}</td></tr><tr><td>Fondos</td><td>${fmt(S.cb)} C</td></tr></table>
  <p class="sub">Puedes seguir jugando: la campaña continúa en modo libre.</p></div>`;
}
function showNews(){
  const q=S.news.slice();S.news=[];save();
  modal(`<h2>Noticias</h2>${q.map(i=>i==='epi'?'':`<div class="card"><div class="sub">${tlDate(TL[i])}</div><h3>${esc(TL[i].t)}</h3><p>${esc(TL[i].b)}</p></div>`).join('')}${q.includes('epi')?epilogueHTML():''}<div class="btns last"><button class="btn pri" data-act="close">Entendido</button></div>`);
}
function zellCard(c){
  const z=window.ZELL!==false,cn=c.cl&&FAC[c.cl]?FAC[c.cl].n:'Los Clanes';
  return `<div class="card"><h3>Batchall</h3><p class="sub">${esc(cn)} te desafía a su manera. Si <b>aceptas el zellbrigen</b>, reducen su fuerza y sus guerreros se baten en duelos uno a uno; si dos de tus unidades concentran el fuego sobre el mismo enemigo, rompes el honor y te declaran <i>dezgra</i>. Si <b>lo rechazas</b>, pelean con toda su fuerza y sin ataduras.</p><div class="btns"><button class="btn ${z?'pri':''}" data-act="zell" data-v="1">Aceptar zellbrigen</button><button class="btn ${z?'':'pri'}" data-act="zell" data-v="0">Rechazar</button></div></div>`;
}
function sysCtxHTML(id){
  const K=dkey(),w=warOf(id,K),o=OWN(id),nm=a=>FAC[a]?FAC[a].n:a;let h='';
  if(o&&isClan(o))h+=`<div class="sub warn">Ocupado por ${FAC[o].n}.</div>`;
  if(w)h+=`<div class="sub warn">${warName(K)||'Frente activo'}: ${w.dm>0?'se espera un cambio de manos pronto':'cambió de manos hace poco'} (${nm(w.prev)} → ${nm(w.nw)}).</div>`;
  return h;
}
Object.assign(ACT,{zell(d){window.ZELL=d.v==='1';deployModal();}});

