/* ================= Bahía de mechs plegable: por categoría de peso y modelo ================= */
const mbUI=()=>(S.mbUI=S.mbUI||{bay:true,open:{}});
const mbCls=t=>t<=35?[0,TX('Ligeros','Light','Leicht')]:t<=55?[1,TX('Medios','Medium','Mittel')]:t<=75?[2,TX('Pesados','Heavy','Schwer')]:[3,TX('De asalto','Assault','Angriff')];
const mbOpen=(id,small)=>{const o=mbUI().open;return o[id]!==undefined?o[id]:small;};
{const _mb=mechBay;mechBay=function(){
  const html=_mb.apply(this,arguments),MK='<div class="card"><div class="rowh"><div class="who">',parts=html.split(MK),head=parts[0],cards=parts.slice(1).map(x=>MK+x),u=mbUI();
  if(cards.length!==S.mechs.length||S.mechs.length<2)return html;
  const small=S.mechs.length<=12,cl={};
  S.mechs.forEach((m,i)=>{const d=MECHS[m.key],c=mbCls(d.t),id='c'+c[0],md='m'+m.key;((cl[id]=cl[id]||{n:c[1],o:c[0],ms:{}}).ms[md]=cl[id].ms[md]||{n:d.n+' '+d.v,L:[]}).L.push({m,html:cards[i]});});
  const stat=L=>{const dm=L.filter(x=>repairQuote(x.m).work>0).length,here=L.filter(x=>x.m.sys===S.loc).length,np=L.filter(x=>!x.m.pilot).length;return `${L.length} · ${dm?'<b class="warn">'+dm+' '+TX('dañados','damaged','beschädigt')+'</b> · ':''}${np?np+' '+TX('sin piloto','no pilot','ohne Pilot')+' · ':''}${here<L.length?(L.length-here)+' '+TX('fuera','away','weg')+' · ':''}${TX('peso','weight','Gewicht')} ${L.reduce((a,x)=>a+MECHS[x.m.key].t,0)} t`;};
  const btn=(id,op)=>`<button class="btn sm" data-act="mbfold" data-id="${id}" data-d="${small?1:0}" style="padding:0 6px">${op?'▾':'▸'}</button>`;
  const rep=L=>{const ids=L.filter(x=>x.m.sys===S.loc&&repairQuote(x.m).work>0).map(x=>x.m.id);return ids.length?`<button class="btn sm" data-act="mbrep" data-ids="${ids.join(',')}">${TX('Reparar','Repair','Reparieren')} ${ids.length}</button>`:'';};
  const body=Object.keys(cl).sort((a,b)=>cl[a].o-cl[b].o).map(ci=>{const C=cl[ci],all=Object.values(C.ms).flatMap(x=>x.L),op=mbOpen(ci,small);
    return `<div style="border-top:1px solid rgba(128,128,128,.3);padding:4px 0"><div class="rowh"><div>${btn(ci,op)} <b>${C.n}</b> <span class="sub">${stat(all)}</span></div>${rep(all)}</div>${op?Object.keys(C.ms).sort((a,b)=>C.ms[a].n.localeCompare(C.ms[b].n)).map(mi=>{const M=C.ms[mi],mid=ci+mi,mo=mbOpen(mid,small);
      return `<div style="margin-left:18px"><div class="rowh"><div>${btn(mid,mo)} <b>${esc(M.n)}</b> <span class="sub">${stat(M.L)}</span></div>${rep(M.L)}</div>${mo?M.L.map(x=>x.html).join(''):''}</div>`;}).join(''):''}</div>`;}).join('');
  const hi=head.indexOf('</h3>')+5,h0=head.slice(0,hi),rest=head.slice(hi);
  const tools=`<div class="btns" style="margin:2px 0 6px"><button class="btn sm" data-act="mbbay">${u.bay?TX('Colapsar la bahía','Collapse bay','Bucht einklappen'):TX('Expandir la bahía','Expand bay','Bucht ausklappen')}</button><button class="btn sm" data-act="mbfoldall" data-v="0">${TX('Plegar grupos','Fold groups','Gruppen einklappen')}</button><button class="btn sm" data-act="mbfoldall" data-v="1">${TX('Desplegar grupos','Unfold groups','Gruppen ausklappen')}</button></div>`;
  return h0+tools+(u.bay?rest+body:'');
};}
Object.assign(ACT,{
  mbbay(){const u=mbUI();u.bay=!u.bay;hubView();},
  mbfold(d){const o=mbUI().open;o[d.id]=!mbOpen(d.id,d.d==='1');hubView();},
  mbfoldall(d){const o=mbUI().open={},v=d.v==='1';S.mechs.forEach(m=>{const c=mbCls(MECHS[m.key].t)[0];o['c'+c]=v;o['c'+c+'m'+m.key]=v;});hubView();},
  mbrep(d){doRepair(d.ids.split(',').map(Number));}
});
