/* ================= dados e informe de tiradas ================= */
function dieHTML(v){const P={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}[v]||[];let h='';for(let i=0;i<9;i++)h+=P.includes(i)?'<b></b>':'<u></u>';return `<span class="die" role="img" aria-label="dado ${v}">${h}</span>`;}
const diceH=d=>d.map(dieHTML).join('');
const NS=[2,3,4,5,6,7,8,9,10,11,12];
const SIDEN={front:'frente',rear:'espalda',left:'flanco izquierdo',right:'flanco derecho'};
function locTable(side,roll){const t=side==='left'?LT_L:side==='right'?LT_R:LT_F;
  return `<table class="tt"><tr><th>2d6</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${n}</td>`).join('')}</tr><tr><th>Loc.</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${LS[t[n]]}</td>`).join('')}</tr></table>`;}
function clTable(size,roll){return `<table class="tt"><tr><th>2d6</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${n}</td>`).join('')}</tr><tr><th>Mis.</th>${NS.map(n=>`<td class="${n===roll?'hl':''}">${CL[size][n-2]}</td>`).join('')}</tr></table>`;}
const sumD=a=>a[0]+a[1];
function reportHTML(evs){
  let h='',nest=false;
  const nm=(n,s)=>`<b class="${s}">${esc(n)}</b>`;
  for(const e of evs){
    if(e.k==='sec'){h+=`<h3 class="sec">${esc(e.t)}</h3>`;nest=false;}
    else if(e.k==='init'){nest=false;
      h+=`<div class="ev"><h3>Iniciativa · turno ${e.turn}</h3>${e.tries.map(([a,b],i)=>`<div class="dr"><span class="sub">${i?'Repetición':'Tirada'}</span> Tú ${diceH(a)}<b>${sumD(a)}</b> &nbsp; Enemigo ${diceH(b)}<b>${sumD(b)}</b>${sumD(a)===sumD(b)?' <span class="sub">empate</span>':''}</div>`).join('')}
      ${e.bonus?`<div class="sub">Tu comandante suma +${e.bonus} a tu iniciativa.</div>`:''}<div style="margin-top:6px"><b>${e.first==='p'?'Tu iniciativa es menor: mueves primero.':'La iniciativa enemiga es menor: mueve primero.'}</b></div><div class="sub">Quien pierde la iniciativa mueve primero y el otro reacciona. El fuego se declara y se resuelve de forma simultánea.</div></div>`;}
    else if(e.k==='atk'){nest=e.hit;
      const mods=e.parts.map(([l,v],i)=>i?`${esc(l)} ${v>0?'+':''}${v}`:`${esc(l)} ${v}`).join(' · ');
      h+=`<div class="ev"><div>${nm(e.a,e.as)} → ${nm(e.t,e.ts)} · ${esc(e.w)}${e.wl?' ('+(LS[e.wl]||LOCV[e.wl]||e.wl)+')':''}</div><div class="sub">Necesita <b>${e.need}+</b> en 2d6 (${pct(P2(e.need))}) · ${mods}</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b><span class="badge ${e.hit?'hit':'miss'}">${e.hit?'IMPACTO':'FALLO'}</span></div></div>`;}
    else if(e.k==='cl'){
      h+=`<div class="ev n"><div class="sub">Tabla de misiles · ${esc(e.w)}</div>${e.st?`<div class="dr"><b>Streak: los ${e.n} misiles impactan</b></div>`:`<div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b> → <b>${e.n} de ${e.size} misiles</b></div>${clTable(e.size,e.roll)}`}</div>`;}
    else if(e.k==='loc'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">Tabla de impactos · ${SIDEN[e.side]} · ${nm(e.u,e.us)}</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b> → <b>${LOCN[e.loc]}${e.rear?' (atrás)':''}</b> · ${e.dmg} de daño</div>${locTable(e.side,e.roll)}<div class="sub">${esc(e.note)}</div></div>`;}
    else if(e.k==='loc1'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">Tabla de ${e.table.toLowerCase()} (1d6) · ${nm(e.u,e.us)}</div><div class="dr">${dieHTML(e.die)}→ <b>${LOCN[e.loc]}</b> · ${e.dmg} de daño</div></div>`;}
    else if(e.k==='crit'){const r=e.roll,res=r<8?'sin crítico':r<10?'1 crítico':r<12?'2 críticos':(['H','LA','RA','LL','RL'].includes(e.loc)?`¡${LOCN[e.loc]} arrancado!`:'3 críticos');
      h+=`<div class="ev n"><div class="sub">Tabla de críticos · ${nm(e.n,e.side)} · ${LOCN[e.loc]}</div><div class="dr">${diceH(e.dice)}<b>= ${r}</b> → <b>${res}</b></div><div class="sub">2–7 ninguno · 8–9 uno · 10–11 dos · 12 tres, o parte arrancada</div></div>`;}
    else if(e.k==='chk'){nest=false;
      h+=`<div class="ev"><div>${nm(e.n,e.side)} · ${esc(e.title)}</div><div class="sub">Necesita ${e.need}+ (${pct(P2(e.need))})</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b><span class="badge ${e.ok?'hit':'miss'}">${esc(e.ok?e.okT:e.failT)}</span></div></div>`;}
    else if(e.k==='heat'){nest=false;
      h+=`<div class="ev"><div class="sub">Calor: anterior + generado − disipación</div><table>${e.rows.map(r=>`<tr><td>${nm(r.n,r.side)}</td><td>${r.h0} + ${r.gen} − ${r.dis}</td><td><b class="${r.h1>=14?'bad':r.h1>=8?'warn':''}">${r.h1}</b></td></tr>`).join('')}</table></div>`;}
    else if(e.k==='duel'){nest=false;
      h+=`<div class="ev"><div><b>${esc(e.title)}</b></div><div class="dr"><span class="sub">Tú</span>${diceH(e.a)}<b>${e.ta}</b><span class="sub">(${sumD(e.a)} + ${e.ab} de tu nave)</span></div><div class="dr"><span class="sub">Piratas</span>${diceH(e.b)}<b>${e.tb}</b><span class="sub">(${sumD(e.b)} + ${e.bb})</span></div><div class="dr"><span class="badge ${e.win?'hit':'miss'}">${esc(e.res)}</span></div><div class="sub">${esc(e.text)}</div></div>`;}
    else if(e.k==='sdmg'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">Impacto en el arco de ${ARCN[e.arc]} de ${nm(e.u,e.us)}</div><div class="dr"><b>${e.dmg} de daño</b></div><div class="sub">blindaje ${e.a0}→${e.a1} · estructura ${e.s0}→${e.s1}</div></div>`;}
    else if(e.k==='scrit'){
      h+=`<div class="ev n"><div class="sub">Tabla de daños críticos · ${nm(e.u,e.us)}</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b>${e.res?`<span class="badge miss">${esc(e.res)}</span>`:'<span class="badge hit">sin consecuencias</span>'}</div><div class="sub">9 o más: crítico</div></div>`;}
    else if(e.k==='vloc'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">Tabla de impactos de vehículo · ${SIDEN[e.side]} · ${nm(e.u,e.us)}</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b> → <b>${LOCV[e.loc]}</b> · ${e.dmg} de daño</div>${vlocTable(e.side,e.roll)}<div class="sub">${esc(e.note)}</div>${e.crit?`<div class="sub">Posible crítico (2d6, ${e.star?'6':'8'}+): ${diceH(e.crit.dice)}<b>= ${e.crit.roll}</b>${e.crit.res?` → 1d6: ${dieHTML(e.crit.die)}<span class="badge miss">${esc(e.crit.res)}</span>`:' → <span class="badge hit">sin crítico</span>'}</div>`:''}${e.mot?`<div class="sub">Daño motriz (2d6): ${diceH(e.mot.dice)}<b>= ${e.mot.roll}</b>${e.mot.res?`<span class="badge miss">${esc(e.mot.res)}</span>`:' → <span class="badge hit">sin efecto</span>'}</div>`:''}<div class="sub">✦ = posible crítico con umbral reducido</div></div>`;}
    else if(e.k==='iloc'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">Daño a infantería · ${nm(e.u,e.us)}</div><div class="dr"><b>${e.kills} baja${e.kills===1?'':'s'}</b> <span class="sub">(${e.dmg} de daño ${e.ap?'con arma antipersona ×1,5':'con arma antiblindaje ÷2'}${e.cover?', a cubierto ÷2':''})</span></div><div class="sub">quedan ${e.left} de ${e.n0}</div></div>`;}
    else if(e.k==='bloc'){
      h+=`<div class="${nest?'ev n':'ev'}"><div class="sub">${esc(e.n)}</div><div class="dr"><b>${e.dmg} de daño</b> · FC ${e.c0}→${e.c1} de ${e.max}${e.c1<=0?' <span class="badge miss">DERRUMBE</span>':''}</div></div>`;}
    else if(e.k==='bcol'){
      h+=`<div class="ev n"><div class="dr"><span class="badge miss">¡El edificio se derrumba!</span> <span class="sub">${e.dmg} de daño a quien estuviera dentro</span></div></div>`;}
    else if(e.k==='rpg'){nest=false;
      h+=`<div class="ev"><div><b class="p">${esc(e.n)}</b> · ${esc(e.skill)}</div><div class="sub">Objetivo ${e.tn} · bonificación ${e.mod>=0?'+':''}${e.mod} → necesita ${e.need}+ (${pct(P2(e.need))})</div><div class="dr">${diceH(e.dice)}<b>= ${e.roll}</b><span class="badge ${e.ok?'hit':'miss'}">${e.ok?'ÉXITO':'FALLO'}</span></div></div>`;}
    else if(e.k==='txt'){h+=`<div class="sub" style="margin:2px 0 2px ${nest?'18px':'0'}">${e.t}</div>`;}
  }
  return h;
}
function flushReport(){
  if(!B||B.quick)return;
  const ev=B.ev||[];B.ev=[];
  const over=B.phase==='over';
  const worth=ev.some(e=>e.k!=='txt'&&e.k!=='sec'&&!(e.k==='heat'&&!e.rows.length));
  if(!worth){if(over){if(!B.reported){B.reported=true;showResult(B.over);}}else afterReport();return;}
  B.lastEv=ev;
  modal(`<h2>Tiradas</h2>${reportHTML(ev)}<div class="btns last"><button class="btn pri" data-act="${over?'fin':'rcont'}">${over?'Informe de misión ▶':'Continuar ▶'}</button></div>`,true);
}
function afterReport(){if(!B||B.phase==='over')return;if(B.pendingAI){B.pendingAI=false;aiMoveSide('e');}updUI();draw();}
Object.assign(ACT,{
  fch(){B.ui.fch=(B.ui.fch===false);updUI();},
  wait(d){const n=Math.max(1,Math.min(30,+d.n||1));addDays(n);jlog(`La compañía espera ${n} día${n>1?'s':''} en ${SYS[S.loc].n}.`);save();hubView();topBar();toast(`Han pasado ${n} día${n>1?'s':''}.`);},
  rcont(){closeModal();afterReport();},
  fin(){closeModal();if(B&&!B.reported){B.reported=true;showResult(B.over);}},
  rlast(){if(B&&B.lastEv)modal(`<h2>Últimas tiradas</h2>${reportHTML(B.lastEv)}<div class="btns last"><button class="btn pri" data-act="close">Cerrar</button></div>`);else toast('Todavía no hay tiradas.');},
  retire(){const u=U(B.ui.sel);retire(u);B.ui.sel=null;const r=checkEnd();updUI();draw();if(r){endBattle(r);flushReport();}},
  resfire(){resolveFire();B.ui.sel=null;B.ui.tgt=null;afterFire();updUI();draw();flushReport();},
  resphys(){resolvePhys();B.ui.sel=null;B.ui.tgt=null;afterPhys();updUI();draw();flushReport();},
  abandon(){closeModal();B.units.filter(u=>u.side==='p'&&isAlive(u)).forEach(u=>u.retired=true);endBattle('retreat');flushReport();}
});

