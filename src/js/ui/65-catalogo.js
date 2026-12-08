/* ================= Catálogo de mechs: filtros por clase, compra de fábrica y selector inicial =================
   Con ~730 chasis (tools/gen-mechs.py) las listas necesitan filtro; los mechs aparecen en el año de su introducción (MECHS[k].y). */
const mClsOf=t=>t<=35?0:t<=55?1:t<=75?2:3;
const mClsN=()=>[TX('Ligeros','Light','Leicht'),TX('Medios','Medium','Mittel'),TX('Pesados','Heavy','Schwer'),TX('De asalto','Assault','Angriff')];
const CATPG=20;
const catUI=()=>(S.catUI=S.catUI||{cls:-1,clan:0,q:'',pg:0});
const catPrice=k=>Math.round(MECHS[k].c*1.35*(MECHS[k].clan?1.5:1)/10000)*10000;
function catKeys(){
  const u=catUI(),q=u.q.trim().toLowerCase(),cl=dkey()>=305101;
  return Object.keys(MECHS).filter(k=>{const m=MECHS[k];return !m.custom&&mechAvail(k)&&(cl||!m.clan)&&(!u.clan||!!m.clan===(u.clan===2))&&(u.cls<0||mClsOf(m.t)===u.cls)&&(!q||(m.n+' '+m.v).toLowerCase().includes(q));})
    .sort((a,b)=>MECHS[a].n.localeCompare(MECHS[b].n)||MECHS[a].v.localeCompare(MECHS[b].v));
}
function catChips(act,cur,extra){
  return `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0"><button class="btn sm ${cur<0?'pri':''}" data-act="${act}" data-v="-1">${TX('Todos','All','Alle')}</button>${mClsN().map((n,i)=>`<button class="btn sm ${cur===i?'pri':''}" data-act="${act}" data-v="${i}">${n}</button>`).join('')}${extra||''}</div>`;
}
function catSection(){
  const u=catUI(),L=catKeys(),pages=Math.max(1,Math.ceil(L.length/CATPG));u.pg=clamp(u.pg,0,pages-1);
  const cl=dkey()>=305101,tech=cl?`<select data-act="cattech" data-chg="1"><option value="0">${TX('Toda la tecnología','All tech','Alle Technik')}</option><option value="1"${u.clan===1?' selected':''}>${TX('Esfera Interior','Inner Sphere','Innere Sphäre')}</option><option value="2"${u.clan===2?' selected':''}>Clan</option></select>`:'';
  return `<div class="card"><div class="rowh"><h3>${TX('Catálogo de fábrica','Factory catalogue','Werkskatalog')}</h3><span class="sub">${L.length} ${TX('modelos disponibles en','models available in','Modelle verfügbar in')} ${Math.floor(dkey()/100)}</span></div>
  <div class="sub">${TX('Pedidos nuevos a un 35 % sobre el valor (los Clan, un 50 % más). Se entregan al instante en tu sistema actual.','New orders at +35 % over value (Clan +50 % more). Delivered at once in your current system.','Neubestellungen mit 35 % Aufschlag.')}</div>
  ${catChips('catcls',u.cls,tech)}<label class="l">${TX('Buscar','Search','Suchen')} <input type="text" maxlength="24" value="${esc(u.q)}" data-act="catq" data-chg="1" placeholder="Atlas, AS7-D…"></label>
  ${L.slice(u.pg*CATPG,(u.pg+1)*CATPG).map(k=>{const d=MECHS[k],p=catPrice(k);return `<div class="rowh" style="padding:3px 0;border-top:1px solid rgba(128,128,128,.2)"><div><b>${esc(d.n)}</b> <small>${esc(d.v)}</small><div class="sub">${d.t} t · ${TX('mov','mov','Bew.')} ${d.w}/${Math.ceil(d.w*1.5)}${d.j?'/'+d.j:''} · ${d.clan?'Clan · ':''}${esc(engLabel(d))} · ${esc(typeof wsum==='function'?wsum(k):'')}</div></div><button class="btn sm ${p>S.cb?'':'pri'}" data-act="catbuy" data-k="${k}" ${p>S.cb?'disabled':''}>${fmt(p)} C</button></div>`;}).join('')||`<div class="sub">${TX('Ningún modelo con esos filtros.','No models with these filters.','Keine Modelle.')}</div>`}
  <div class="rowh" style="margin-top:6px"><button class="btn sm" data-act="catpg" data-v="-1" ${u.pg?'':'disabled'}>◀</button><span class="sub">${u.pg+1} / ${pages}</span><button class="btn sm" data-act="catpg" data-v="1" ${u.pg<pages-1?'':'disabled'}>▶</button></div></div>`;
}
HOOK.on('view:market',h=>h+catSection());
/* selector de la lanza inicial: filtro por clase (el año lo marca la era elegida) */
const bcOk=k=>{const m=MECHS[k],b=typeof BUILD==='object'&&BUILD?BUILD:null,y=b?+b.era:3025;return (!m.y||m.y<=y)&&(!b||b.cls==null||b.cls<0||mClsOf(m.t)===b.cls);};
{const _bv=buildView;buildView=function(){
  _bv.apply(this,arguments);const v=$('#view'),s=v&&v.querySelector('.stickyt');if(!s||!BUILD)return;
  s.insertAdjacentHTML('afterend',`<div class="sub" style="margin-top:6px">${TX('Filtrar por clase','Filter by class','Nach Klasse filtern')}</div>${catChips('bcls',BUILD.cls==null?-1:BUILD.cls)}`);
};}
Object.assign(ACT,{
  catcls(d){const u=catUI();u.cls=+d.v;u.pg=0;hubView();},
  cattech(d,el){const u=catUI();u.clan=+el.value;u.pg=0;hubView();},
  catq(d,el){const u=catUI();u.q=el.value||'';u.pg=0;hubView();},
  catpg(d){const u=catUI();u.pg+=+d.v;hubView();},
  catbuy(d){const k=d.k,p=catPrice(k);if(!MECHS[k]||!mechAvail(k))return;if(p>S.cb)return toast(TX('Fondos insuficientes.','Not enough funds.','Nicht genug Geld.'));
    S.cb-=p;const m=mkMech(k,false);m.sys=S.loc;S.mechs.push(m);jlog(`Compras ${MECHS[k].n} ${MECHS[k].v} nuevo de fábrica por ${fmt(p)} C.`);save();topBar();hubView();toast(TX('Comprado: ','Bought: ','Gekauft: ')+MECHS[k].n+' '+MECHS[k].v);},
  bcls(d){BUILD.cls=+d.v;buildView();}
});
