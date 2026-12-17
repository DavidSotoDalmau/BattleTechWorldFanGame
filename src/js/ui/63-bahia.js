/* ================= Bahía de mechs plegable: por categoría de peso y modelo ================= */
const mbUI=()=>(S.mbUI=S.mbUI||{bay:true,open:{}});
const mbCls=t=>t<=35?[0,TX('Ligeros','Light','Leicht')]:t<=55?[1,TX('Medios','Medium','Mittel')]:t<=75?[2,TX('Pesados','Heavy','Schwer')]:[3,TX('De asalto','Assault','Angriff')];
const mbOpen=(id,small)=>{const o=mbUI().open;return o[id]!==undefined?o[id]:small;};
/* ---- «Reparar todo»: mechs, fuerzas de tierra y cazas ---- */
const REPCARD=/<div class="card"><b>\d+ mech\(s\) con daños[\s\S]*?data-act="repall">Reparar todo<\/button><\/div><\/div>/;
function repForces(){
  const ms=S.mechs.filter(m=>m.sys===S.loc&&repairQuote(m).work>0),sp=(S.sup||[]).filter(supNeeds),ae=(S.aero||[]).filter(a=>aeroRepairCost(a)>0);
  const cm=ms.reduce((a,m)=>a+repairQuote(m).cost,0),cs=sp.reduce((a,s)=>a+supRepairCost(s),0),ca=ae.reduce((a,x)=>a+aeroRepairCost(x),0);
  return {ms,sp,ae,cm,cs,ca,cost:cm+cs+ca,n:ms.length+sp.length+ae.length};
}
function repCard(){
  const r=repForces();if(!r.n)return '';
  return `<div class="card"><b>${TX('Hay fuerzas con daños','Forces need repairs','Truppen brauchen Reparatur')}</b><div class="sub">${r.ms.length} mech(s) · ${r.sp.length} ${TX('de tierra (vehículos e infantería)','ground (vehicles and infantry)','Bodentruppen')} · ${r.ae.length} ${TX('caza(s)','fighter(s)','Jäger')}</div><div class="sub">${TX('Reparar todo','Repair all','Alles reparieren')}: ${fmt(r.cost)} C</div><div class="btns"><button class="btn pri" data-act="repall">${TX('Reparar todo','Repair all','Alles reparieren')}</button></div></div>`;
}
ACT.repall=function(){
  const r=repForces();if(!r.n)return;
  if(r.cost>S.cb)return toast(TX('Fondos insuficientes ('+fmt(r.cost)+' C).','Not enough funds ('+fmt(r.cost)+' C).','Nicht genug Geld ('+fmt(r.cost)+' C).'));
  if(r.ms.length&&!S.techs)return toast(TX('Necesitas al menos un técnico para los mechs.','You need at least one technician for the mechs.','Du brauchst mindestens einen Techniker.'));
  let sc=0,ac=0;
  for(const s of r.sp){const stk=whStock(),c=supPlan(s,stk).cost;{const w=wh();w.arm=stk.arm;w.isp=stk.isp;w.ieq=stk.ieq;}S.cb-=c;s.st=null;sc++;}
  for(const a of r.ae){const c=aeroRepairCost(a);S.cb-=c;a.st=null;ac++;}
  if(sc||ac)jlog(TX('Reparaciones: '+sc+' unidad(es) de tierra y '+ac+' caza(s).','Repairs: '+sc+' ground unit(s) and '+ac+' fighter(s).','Reparaturen: '+sc+' Boden, '+ac+' Jäger.'));
  if(r.ms.length)doRepair(r.ms.map(m=>m.id));else{save();topBar();hubView();}
};
{const _vu=viewUnit;viewUnit=function(){const h=_vu.apply(this,arguments),i=h.indexOf('<div id="un-mech">');return i<0?h:h.slice(0,i)+repCard()+h.slice(i);};}
{const _mb=mechBay;mechBay=function(){
  const html=_mb.apply(this,arguments).replace(REPCARD,'');if(html==null)return '';
  return mbGroup(html);};}
function mbGroup(html){
  const MK='<div class="card mech"><div class="rowh"><div class="who">',parts=html.split(MK),head=parts[0],cards=parts.slice(1).map(x=>MK+x),u=mbUI();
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
}
Object.assign(ACT,{
  mbbay(){const u=mbUI();u.bay=!u.bay;hubView();},
  mbfold(d){const o=mbUI().open;o[d.id]=!mbOpen(d.id,d.d==='1');hubView();},
  mbfoldall(d){const o=mbUI().open={},v=d.v==='1';S.mechs.forEach(m=>{const c=mbCls(MECHS[m.key].t)[0];o['c'+c]=v;o['c'+c+'m'+m.key]=v;});hubView();},
  mbrep(d){doRepair(d.ids.split(',').map(Number));}
});
