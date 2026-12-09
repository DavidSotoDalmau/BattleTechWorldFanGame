/* ====== CITYTECH: APOYO PROPIO (vehículos e infantería) ====== */
function supDef(s){return s.kind==='inf'?INFS[s.key]:VEHS[s.key];}
function supCap(){return fleetBays()*2;}
function supCond(s){
  const d=supDef(s);if(s.kind==='inf')return clamp((s.st&&s.st.n!=null?s.st.n:d.n0)/d.n0,0,1);
  if(!s.st)return 1;let c=0,m=0;for(const k of Object.keys(d.ar)){c+=(s.st.ar[k]||0);m+=d.ar[k];}for(const k of Object.keys(d.is)){c+=(s.st.is[k]||0)*2;m+=d.is[k]*2;}
  return clamp(c/m,0,1);
}
function supRepairCost(s){return supPlan(s,whStock()).cost;}
const supNeeds=s=>supCond(s)<1;
function supMonthly(){return (S.sup||[]).reduce((a,s)=>{const d=supDef(s);return a+(s.kind==='inf'?d.n0*60:d.t*80);},0);}
function supCrew(s){const m=s.m||0;return {name:'Dotación de '+supDef(s).n,g:m>=8?2:m>=3?3:4,p:5,w:0,xp:0,m:0};}
function supSummary(d,kind){
  if(kind==='inf')return `${d.n0} soldados · mov ${d.w}${d.j?'/salto '+d.j:''} · ${d.wp.map(([w])=>WPN[w].n).join(', ')}`;
  const ar=Object.values(d.ar).reduce((a,b)=>a+b,0);
  return `${d.t} t · mov ${d.w} (${d.mv==='hv'?'aerodeslizador':'orugas'}) · blindaje ${ar} · ${d.wp.map(([w])=>WPN[w].n).join(', ')}`;
}
function supOwn(){
  S.sup=S.sup||[];const cap=supCap(),n=S.sup.length;
  return `<p class="sub">Cabida del ${DROPS[S.ds||'LEO'].n}: <b>${n}/${cap}</b>. Mantenimiento: ${fmt(supMonthly())} C/mes.</p>
  <h3>Tu apoyo</h3>${S.sup.map(s=>{const d=supDef(s),cond=supCond(s),rc=supRepairCost(s);return `<div class="card"><div class="rowh"><div><b>${d.n}</b> <span class="sub">${d.v}</span><div class="sub">${s.kind==='inf'?`${s.st&&s.st.n!=null?s.st.n:d.n0}/${d.n0} soldados`:'Estado '+Math.round(cond*100)+' %'} · ${s.m||0} misión(es) · ${supCrew(s).g<4?'veteranos':'regulares'}</div></div></div>
    <div class="btns"><button class="btn sm" data-act="supr" data-id="${s.id}" ${supNeeds(s)&&S.cb>=rc?'':'disabled'}>${s.kind==='inf'?'Reponer bajas':'Reparar'} ${supNeeds(s)?fmt(rc)+' C':'(intacto)'}</button><button class="btn sm dan" data-act="sups" data-id="${s.id}">Vender ${fmt(d.c*.5*Math.max(.4,cond))} C</button></div></div>`;}).join('')||'<div class="sub">Aún no tienes apoyo.</div>'}`;
}
function supMarket(){
  S.sup=S.sup||[];const cap=supCap(),n=S.sup.length;
  const shop=(M,kind)=>Object.entries(M).map(([k,d])=>`<div class="card"><div class="rowh"><div><h3>${d.n} <small>${d.v}</small></h3><div class="sub">${supSummary(d,kind)}</div></div><button class="btn sm pri" data-act="supb" data-k="${k}" data-kd="${kind}" ${S.cb>=d.c&&n<cap?'':'disabled'}>Comprar ${fmt(d.c)} C</button></div></div>`).join('');
  return `<h2 style="margin-top:22px">Apoyo CityTech</h2><p class="sub">Vehículos e infantería para desplegar junto a tus mechs (llevan su dotación, que mejora con la experiencia). Cabida del ${DROPS[S.ds||'LEO'].n}: <b>${n}/${cap}</b>. Lo que compres lo gestionas en <b>Mi unidad</b>.</p>
  <h3>Vehículos</h3>${shop(Object.fromEntries(Object.entries(VEHS).filter(([k,d])=>!d.fix)),'veh')}<h3>Infantería</h3>${shop(Object.fromEntries(Object.entries(INFS).filter(([k,v])=>!v.clan)),'inf')}`;
}
function supInit(){
  S.sup=S.sup||[];const l=S.sup.slice().sort((a,b)=>supCond(b)*kRating(supDef(b),b.kind)-supCond(a)*kRating(supDef(a),a.kind));
  window.DEPS=new Set(l.filter(s=>supCond(s)>.25).slice(0,3).map(s=>s.id));
}
function supDeployH(){
  S.sup=S.sup||[];if(!S.sup.length)return '';if(!window.DEPS)window.DEPS=new Set();
  return `<h3>Apoyo CityTech (hasta 4)</h3>${S.sup.map(s=>{const d=supDef(s),on=DEPS.has(s.id);return `<div class="card rowh"><div><b>${d.n}</b><div class="sub">${d.v} · ${s.kind==='inf'?(s.st&&s.st.n!=null?s.st.n:d.n0)+' soldados':'estado '+Math.round(supCond(s)*100)+' %'}</div></div><button class="btn sm ${on?'pri':''}" data-act="depsup" data-id="${s.id}" ${supCond(s)<=.1?'disabled':''}>${on?'Desplegado':'Reserva'}</button></div>`;}).join('')}`;
}
function supUnits(uid0){
  const out=[];S.sup=S.sup||[];
  [...(window.DEPS||[])].forEach(id=>{const s=S.sup.find(x=>x.id===id);if(!s)return;
    const u=s.kind==='inf'?mkInf(0,'p',s.key,supCrew(s)):mkVeh(0,'p',s.key,supCrew(s));u.sid=s.id;
    if(s.st){if(s.kind==='inf'){if(s.st.n!=null)u.n=s.st.n;}else{u.ar={...s.st.ar};u.is={...s.st.is};u.gone={...(s.st.gone||{})};u.crit=JSON.parse(JSON.stringify(s.st.crit||{}));if(s.st.ammo)u.ammo=s.st.ammo.slice();}}
    out.push(u);});
  return out;
}
function supAfter(u,lines){
  const s=(S.sup||[]).find(x=>x.id===u.sid);if(!s)return;
  if(u.dead||(u.kind==='inf'&&u.n<=0)){S.sup=S.sup.filter(x=>x!==s);lines.push(`<span class="bad">Perdido:</span> ${esc(uname(u))}.`);return;}
  s.st=u.kind==='inf'?{n:u.n}:{ar:u.ar,is:u.is,gone:u.gone,crit:u.crit,ammo:u.ammo};s.m=(s.m||0)+1;
}
Object.assign(ACT,{
  supb(d){const M=d.kd==='inf'?INFS:VEHS,m=M[d.k];S.sup=S.sup||[];if(!m||S.cb<m.c||S.sup.length>=supCap())return toast('No puedes comprarlo: fondos o cabida insuficientes.');
    S.cb-=m.c;S.sup.push({id:newId(),key:d.k,kind:d.kd,sys:S.loc,st:null,m:0});jlog(`Compras ${m.n} por ${fmt(m.c)} C.`);save();hubView();},
  supr(d){const s=S.sup.find(x=>x.id==d.id);if(!s)return;if(!supNeeds(s))return;const stk=whStock(),p=supPlan(s,stk),c=p.cost;if(S.cb<c)return;{const w=wh();w.arm=stk.arm;w.isp=stk.isp;w.ieq=stk.ieq;}S.cb-=c;s.st=null;jlog(`${s.kind==='inf'?'Repones bajas de':'Reparas'} ${supDef(s).n} (${fmt(c)} C).`);save();hubView();},
  sups(d){const s=S.sup.find(x=>x.id==d.id);if(!s)return;const d0=supDef(s);S.cb+=Math.round(d0.c*.5*Math.max(.4,supCond(s)));S.sup=S.sup.filter(x=>x!==s);save();hubView();},
  depsup(d){const id=+d.id;if(!window.DEPS)window.DEPS=new Set();if(DEPS.has(id))DEPS.delete(id);else if(DEPS.size<4)DEPS.add(id);deployModal();}
});
(function(){
  HOOK.on('view:market',h=>h+supMarket());
  HOOK.on('hub:before',()=>{if(S&&S.sup)S.sup.forEach(s=>{s.sys=S.loc;});});
})();

