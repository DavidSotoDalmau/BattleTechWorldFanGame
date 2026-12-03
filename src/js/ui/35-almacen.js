/* ================= almacén: ventana y acciones ================= */
function whModal(){
  const w=wh(),used=whUsedN(),cap=whCap(),val=Math.round(partVal(w)*.4),rows=[];
  const hulks=w.hulks.map(h=>{const q=hulkQuote(h),c=Math.round(stCond(h.st,h.key)*100),mates=w.hulks.filter(x=>x!==h&&x.key===h.key);
    return `<div class="card"><div class="rowh"><div class="who">${mechImg(h.key,44)}<div><b>${esc(mechLabel(h.key))}</b><div class="sub"><span>Chasis al ${c} % de estructura</span>${Object.keys(h.st.gone).length?` · <span>${Object.keys(h.st.gone).length} sección(es) perdida(s)</span>`:''}</div></div></div></div>
    <div class="btns"><button class="btn sm pri" data-act="whrest" data-id="${h.id}">Restaurar · ${fmt(q.cost)} C · ${q.days} d</button><button class="btn sm" data-act="whscrap" data-id="${h.id}">Desguazar</button>${mates.length?`<button class="btn sm" data-act="whmerge" data-a="${h.id}" data-b="${mates[0].id}">Fusionar con otro</button>`:''}</div></div>`;}).join('');
  const parts=[];if(w.arm)parts.push(`<tr><td>Blindaje</td><td>${w.arm} pts</td></tr>`);if(w.isp)parts.push(`<tr><td>Estructura interna</td><td>${w.isp} pts</td></tr>`);if(w.loc)parts.push(`<tr><td>Secciones de chasis</td><td>${w.loc}</td></tr>`);if(w.ieq)parts.push(`<tr><td>Equipo de infantería</td><td>${w.ieq}</td></tr>`);
  for(const [k,n] of Object.entries(w.wep))if(n)parts.push(`<tr><td>${esc(WPN[k].n)}</td><td>${n}</td></tr>`);
  for(const [k,n] of Object.entries(w.cmp))if(n)parts.push(`<tr><td>${CMPN[k]}</td><td>${n}</td></tr>`);
  modal(`<h3>Almacén de la nave</h3><div class="sub">Capacidad: <b>${used}/${cap}</b>. Lo que no cabe se vende al 40 %. Las reparaciones y el taller usan primero las piezas del almacén.</div>${bar(Math.max(0,1-used/cap))}
  <h3 style="margin-top:12px">Chasis</h3>${hulks||'<div class="sub">No hay chasis guardados. Tras una victoria puedes recuperar mechs enemigos en mal estado.</div>'}
  <h3 style="margin-top:12px">Piezas</h3>${parts.length?`<table>${parts.join('')}</table><div class="btns"><button class="btn sm" data-act="whsell">Vender todo · ${fmt(val)} C</button></div>`:'<div class="sub">Sin piezas. Se recuperan armas, blindaje y componentes de los enemigos abatidos.</div>'}
  <div class="btns"><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
Object.assign(ACT,{
  wh(){whModal();},
  whrest(d){hulkRestore(d.id);},
  whscrap(d){hulkScrap(d.id);},
  whmerge(d){hulkMerge(+d.a,+d.b);},
  whsell(){whSellParts();}
});
function whCard(){
  const w=wh(),n=w.hulks.length,pc=Math.round(partVal(w)*.4);
  return `<div class="card rowh"><div><b>Almacén</b><div class="sub">${n} chasis · piezas por valor de ${fmt(pc)} C · espacio ${whUsedN()}/${whCap()}</div></div><button class="btn sm" data-act="wh">Abrir</button></div>`;
}
