/* ================= pruebas de habilidad en las misiones de mechs: Percepción, Supervivencia y Técnico ================= */
function bestFor(sk,diff){let b=null;for(const w of S.warriors){if(w.w>=3)continue;const c=rpgCheck(w,sk,diff);if(!b||c.need<b.c.need)b={w,c};}return b;}
function skillTest(sk,diff){const b=bestFor(sk,diff);if(!b)return null;const r=rpgRoll(b.w,b.c);b.w.xp=(b.w.xp||0)+(r.ok?2:1);return {w:b.w,sk,r,margin:r.roll-r.need,ok:r.ok};}
const testLine=t=>`<b>${esc(t.w.name)}</b> · ${SKL[t.sk][0]}: ${diceH(t.r.dice)} = ${t.r.roll} <span>(necesita ${t.r.need})</span> → ${t.ok?'<span class="ok">éxito</span>':'<span class="bad">fallo</span>'}`;
function battlePrep(mt,map){
  const rows=[],mechs=B.units.filter(u=>u.side==='p'&&!u.kind),harsh=!mt.urban&&['vol','arc','des','pan'].includes(map.biome);
  B.prepInit=0;
  const pr=skillTest('prc',mt.id==='amb'?1:0);
  if(pr){
    if(pr.ok){B.prepInit=pr.margin>=3?3:2;rows.push({t:pr,x:`Detectas al enemigo antes de que te vea: +${B.prepInit} a la iniciativa del primer turno.`});}
    else{B.prepInit=mt.id==='amb'?-3:-2;rows.push({t:pr,x:`Te pillan desprevenido: ${B.prepInit} a la iniciativa del primer turno.`});}}
  if(harsh||mt.id==='sur'){
    const sv=skillTest('sur',mt.id==='sur'?1:0);
    if(sv){
      if(sv.ok)rows.push({t:sv,x:'Conoces el terreno y mantienes a la compañía a salvo.'});
      else{const n=Math.min(mechs.length,1+(sv.margin<=-3?1:0)+(sv.margin<=-6?1:0)),hit=mechs.slice().sort(()=>Math.random()-.5).slice(0,n),heat=map.biome==='vol'||map.biome==='des';
        hit.forEach(u=>{if(heat)u.heat=Math.max(u.heat,6);else{const ls=Object.keys(u.ar).filter(l=>u.ar[l]>0);if(ls.length){const l=pick(ls);u.ar[l]=Math.max(0,u.ar[l]-6);}}});
        rows.push({t:sv,x:heat?`El ambiente os castiga: ${hit.map(u=>uname(u)).join(', ')} empieza con 6 de calor.`:`El terreno os castiga: ${hit.map(u=>uname(u)).join(', ')} empieza con daños en el blindaje.`});}}}
  B.prep=rows;
  rows.forEach(r=>blog(testLine(r.t)+' — '+r.x));
}
function prepModal(){
  modal(`<h3>Antes del combate</h3><div class="lg">${B.prep.map(r=>`<div class="card">${testLine(r.t)}<div class="sub">${r.x}</div></div>`).join('')}</div><div class="btns"><button class="btn pri" data-act="close">A combatir</button></div>`);
}
