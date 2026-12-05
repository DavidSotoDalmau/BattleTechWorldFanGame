/* ====== ORDENES PERMANENTES POR MECH ======
   Cada mech que no es el tuyo recuerda su orden (Manual, Agresivo, Defensivo, Apoyo o Retirada): se elige al desplegar o
   con el selector de la ficha de la unidad en combate, y se aplica al empezar cada batalla. */
function ordSelHTML(id,cur,quiet){
  return `<select data-act="${quiet?'bsetord':'dord'}" data-chg="1" data-id="${id}" ${quiet?'data-q="1" ':''}aria-label="${esc(TX('Orden','Order','Befehl'))}">${ORDS.map(o=>`<option value="${o[0]}" ${o[0]===cur?'selected':''}>${esc(LT(o[1]))}</option>`).join('')}</select>`;
}
const ordCadet=()=>{const k=typeof cr==='function'?cr():null;return !!(k&&crRank(k)===0);};
{const _sb=startBattle;startBattle=function(){
  const r=_sb.apply(this,arguments);
  if(B&&B.units&&!ordCadet())for(const u of B.units){
    if(u.side!=='p'||!u.mech||ordPC(u)||!u.mech.sord||u.mech.sord==='man')continue;
    if(!B.units.some(x=>x!==u&&x.side==='p'&&!x.ai&&isAlive(x)))continue;
    u.ai=true;u.ord=u.mech.sord;
  }
  return r;
};}
{const _dm=deployModal;deployModal=function(){
  const r=_dm.apply(this,arguments);
  try{const root=document.getElementById('mroot');
    if(root&&!ordCadet())root.querySelectorAll('[data-act="dep"][data-id]').forEach(b=>{
      const m=S.mechs.find(x=>x.id==b.getAttribute('data-id'));if(!m||(pcMech()&&pcMech().id===m.id))return;
      const sp=document.createElement('span');sp.className='sub';sp.style.marginRight='6px';
      sp.innerHTML=ordSelHTML(m.id,m.sord||'man',false);b.parentNode.insertBefore(sp,b);});
  }catch(e){}
  return r;
};}
{const _ui=unitInfo;unitInfo=function(u,full,noW,part){
  const h=_ui.apply(this,arguments);
  if(part==='head'&&B&&u&&u.side==='p'&&!u.ai&&!ordPC(u)&&!ordCadet()&&!B.over)return h+`<div class="rowh" style="padding:2px 0"><span class="sub">${esc(TX('Orden de esta unidad','Order for this unit','Befehl für diese Einheit'))}</span>${ordSelHTML(u.id,'man',true)}</div>`;
  return h;
};}
{const _bs=ACT.bsetord;ACT.bsetord=function(d,el){
  const quiet=el&&el.getAttribute&&el.getAttribute('data-q')==='1';
  if(quiet)window.__ordQuiet=true;
  try{_bs.call(this,d,el);}finally{window.__ordQuiet=false;}
  const u=B&&U(+d.id);if(u&&u.mech)u.mech.sord=u.ai?(u.ord||'agg'):'man';
  if(quiet&&typeof updUI==='function')updUI();
};}
{const _om=ordModal;ordModal=function(){if(window.__ordQuiet)return;return _om.apply(this,arguments);};}
Object.assign(ACT,{dord(d,el){const m=S.mechs.find(x=>x.id==d.id);if(m){m.sord=el.value==='man'?null:el.value;save();}}});
