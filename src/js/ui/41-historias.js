/* ====== HISTORIAS: módulos de campaña con escenas, decisiones y misiones encadenadas ====== */
const L3=(es,en,de)=>({es,en,de});
const LT=o=>typeof o==='string'?o:(o[LANG]||o.es);
function stG(){S.story=S.story||{done:{},flags:{},cur:null,last:null};return S.story;}
const stDone=id=>!!stG().done[id],stFlag=f=>!!stG().flags[f],stRank=()=>cr()?crRank(cr()):(S.career&&S.career.indep?4:0);
function stOk(m){const g=stG();return !g.done[m.id]&&(!m.car||!!cr())&&(!m.req||m.req());}
function stActor(sk,d){let best=null;for(const w of S.warriors){const p=rpgCheck(w,sk,d).p;if(!best||p>best.p)best={w,p};}return best&&best.w;}
function stApply(br,a){
  const g=stG(),L=[],fx={};for(const k in br)if(k!=='tx'&&k!=='go'&&k!=='flag'&&k!=='pts'&&k!=='mech')fx[k]=br[k];
  if(br.flag)[].concat(br.flag).forEach(f=>{g.flags[f]=1;});
  if(br.pts&&S.career){S.career.pts+=br.pts;L.push(`${LT(L3('Puntos de carrera','Career points','Karrierepunkte'))} +${br.pts}.`);}
  if(br.mech&&MECHS[br.mech]){const m=mkMech(br.mech,true);m.sys=S.loc;S.mechs.push(m);L.push(`${LT(L3('Consigues un mech:','You get a mech:','Du erhältst einen Mech:'))} ${MECHS[br.mech].n} ${MECHS[br.mech].v}.`);}
  const n=fx.item||0;delete fx.item;
  const base=Object.keys(fx).length?applyFx(fx,a||S.warriors[0]):[];
  for(let i=0;i<n;i++)base.push(...applyFx({item:1},a||S.warriors[0]));
  return L.concat(base);
}
function stGo(id,pre){
  const g=stG(),cu=g.cur,m=STORY[cu.mod];let n=m.nodes[id];if(!n)return;
  if(n.sw){const s=n.sw.find(x=>g.flags[x.if]);if(s){id=s.go;n=m.nodes[id];}else if(n.win)return stGo(n.win,pre);}
  cu.node=id;cu.pend=null;cu.lines=(pre||[]).slice();
  if(n.fx)cu.lines.push(...stApply(n.fx,S.warriors.find(w=>w.pc)||S.warriors[0]));
  if(n.ms)stSetup(n);
  if(n.end){g.done[cu.mod]=1;jlog(`${LT(L3('Historia completada:','Story completed:','Geschichte abgeschlossen:'))} ${LT(m.n)}.`);}
  save();topBar();stModal();
}
function stSetup(n){
  const g=stG(),cu=g.cur,m=STORY[cu.mod],ms=n.ms,df=ms.df==null?1:ms.df,k=cr();
  let est=Math.round(compRating()*DIFF[df].f*1200*DIFF[df].p/1000)*1000;if(k)est=Math.round(est*k.share/1000)*1000;
  const c={id:newId(),sys:S.loc,emp:ms.emp?LT(ms.emp):(k?k.emp:LT(L3('Contacto anónimo','Anonymous contact','Anonymer Kontakt'))),df,types:ms.types.slice(),done:0,salv:ms.salv||40,foe:ms.foe||'is',cl:ms.foe==='clan'?(ms.cl||'CJF'):null,ef:ms.ef||(ms.foe==='clan'?(ms.cl||'CJF'):'PIR'),ctx:LT(m.n),trans:100,tv2:1,est,special:1,story:{mod:cu.mod,node:cu.node},arena:ms.arena?{...ms.arena,ty:'story',purse:0,fee:0,bet:0}:undefined,noreq:1,exp:monthIdx(dkey())+24,due:S.day+60};
  S.specials=S.specials||[];S.specials.push(c);S.contracts.unshift(c);if(!S.active||!S.contracts.some(x=>x.id===S.active&&x!==c))S.active=c.id;cu.wait=c.id;
}
function stModal(){
  const g=stG(),cu=g.cur;if(!cu)return;const m=STORY[cu.mod],n=m.nodes[cu.node],pc=S.warriors.find(w=>w.pc)||S.warriors[0];
  const lines=(cu.lines||[]).map(t=>`<div class="sub">${esc(t)}</div>`).join('');
  let body;
  if(cu.pend){const p=cu.pend,o=n.o[p.i],br=p.ev.ok?o.ok:o.ko;
    body=`${reportHTML([p.ev])}<p>${esc(LT(br.tx||''))}</p><div class="btns last"><button class="btn pri" data-act="stnext">${LT(L3('Continuar','Continue','Weiter'))}</button></div>`;}
  else if(n.ms){const ts=n.ms.types.map(t=>MTYPES.find(x=>x.id===t).n).join(', ');
    body=`<div class="card"><b>${LT(L3('Misión','Mission','Mission'))}: ${esc(ts)}</b><div class="sub">${DIFF[n.ms.df==null?1:n.ms.df].n} · ${LT(L3('Está en Contratos; pulsa Desplegar cuando estés listo.','It is in Contracts; press Deploy when ready.','Sie liegt unter Verträge; drücke Einsatz, wenn du bereit bist.'))}</div></div><div class="btns last"><button class="btn pri" data-act="stclose">${LT(L3('Entendido','Understood','Verstanden'))}</button></div>`;}
  else if(n.end)body=`<div class="btns last"><button class="btn pri" data-act="stend">${LT(L3('Cerrar historia','Close story','Geschichte beenden'))}</button></div>`;
  else{
    const opts=n.o.map((o,i)=>({o,i})).filter(x=>(!x.o.if||g.flags[x.o.if])&&(!x.o.not||!g.flags[x.o.not]));
    body=opts.map(({o,i})=>{const dis=o.cost&&S.cb<o.cost;
      if(o.sk){const a=stActor(o.sk,o.d),c=rpgCheck(a,o.sk,o.d);return `<button class="btn" style="width:100%;margin-top:8px;text-align:left" data-act="stopt" data-i="${i}"><b>${esc(LT(o.t))}</b><br><span class="sub">${esc(a.name)} · ${SKL[o.sk][0]} · ${LT(L3('necesitas','need','nötig'))} ${c.need}+ (${pct(c.p)})</span></button>`;}
      return `<button class="btn" style="width:100%;margin-top:8px;text-align:left" data-act="stopt" data-i="${i}" ${dis?'disabled':''}><b>${esc(LT(o.t))}</b>${o.cost?`<br><span class="sub">${fmt(o.cost)} C</span>`:''}</button>`;}).join('');}
  modal(`<h2>${esc(LT(m.n))}</h2><div class="who">${avW(pc,48)}<div><b>${esc(pc.name)}</b></div></div><p>${esc(LT(n.x))}</p>${lines}${body}`,true);
}
function stAfter(){
  const g=S&&S.story;if(!g||!g.cur||!g.cur.wait||!g.last||g.last.cid!==g.cur.wait)return;
  const c=S.contracts.find(x=>x.id===g.cur.wait),won=g.last.res==='win';
  if(won&&c)return;
  const m=STORY[g.cur.mod],n=m.nodes[g.cur.node],wid=g.cur.wait;
  g.cur.wait=null;g.cur.res=won?1:0;g.last=null;S.specials=(S.specials||[]).filter(x=>x.id!==wid);save();
  setTimeout(()=>{if(S&&S.story&&S.story.cur&&!B&&!$('#mroot').firstChild)stGo(won?n.win:n.lose);},120);
}
HOOK.on('battle:result',res=>{try{const c=S.contracts.find(x=>x.id===B.mission.contract);if(c&&c.story)stG().last={res,cid:c.id};}catch(e){}return false;});
HOOK.on('view:company',h=>{
  if(!S||B||typeof STORY==='undefined')return h;const g=stG(),cu=g.cur;let b='';
  if(cu){const m=STORY[cu.mod],lost=cu.wait&&!S.contracts.some(x=>x.id===cu.wait);
    b=`<div class="sub">${esc(LT(m.n))}${cu.wait?' · '+LT(L3('esperando el resultado de la misión','waiting for the mission result','wartet auf das Missionsergebnis')):''}</div><div class="btns"><button class="btn pri" data-act="${lost?'stlost':'stcont'}">${lost?LT(L3('La misión se rescindió: continuar','Mission cancelled: continue','Mission abgebrochen: weiter')):LT(L3('Continuar la historia','Continue the story','Geschichte fortsetzen'))}</button></div>`;}
  else{const n=Object.values(STORY).filter(stOk).length;
    b=`<div class="sub">${LT(n?L3('Las historias llegan como rumores: sal a la ciudad y escucha. Quizá alguien te cuente algo.','Stories arrive as rumours: go into town and listen. Someone may tell you something.','Geschichten kommen als Gerüchte: Geh in die Stadt und hör zu. Vielleicht erzählt dir jemand etwas.'):L3('Has completado todas las historias disponibles.','You have completed all available stories.','Du hast alle verfügbaren Geschichten abgeschlossen.'))}</div>`;}
  const done=Object.keys(g.done).map(k=>STORY[k]&&`<span class="chip">${esc(LT(STORY[k].n))}</span>`).join('');
  return h.replace('<h3 class="bayh">',`<div class="card"><h3>${LT(L3('Historias','Stories','Geschichten'))}</h3>${b}${done?`<div style="margin-top:6px">${done}</div>`:''}</div><h3 class="bayh">`);
});
{const _h=ACT.home;ACT.home=function(d,el){_h(d,el);stAfter();};}
Object.assign(ACT,{
  stbegin(d){const m=STORY[d.id];if(!m||!stOk(m)||stG().cur)return;stG().cur={mod:m.id,node:m.start,wait:null,pend:null,lines:[]};stGo(m.start);},
  stcont(){const cu=stG().cur;if(!cu)return;
    {const n0=STORY[cu.mod].nodes[cu.node];if(n0.ms&&!cu.wait&&!cu.pend){const r=cu.res==null?0:cu.res;cu.res=null;stGo(r?n0.win:n0.lose);return;}}if(cu.wait){return toast(LT(L3('Tienes una misión de esta historia en Contratos. Despliega para continuar.','You have a mission of this story under Contracts. Deploy to continue.','Eine Mission dieser Geschichte liegt unter Verträge. Starte den Einsatz.')));}stModal();},
  stlost(){const g=stG(),cu=g.cur;if(!cu)return;const m=STORY[cu.mod],n=m.nodes[cu.node],wid=cu.wait;cu.wait=null;cu.res=null;g.last=null;S.specials=(S.specials||[]).filter(x=>x.id!==wid);stGo(n.lose);},
  stopt(d){const g=stG(),cu=g.cur,m=STORY[cu.mod],n=m.nodes[cu.node],i=+d.i,o=n.o[i];if(!o)return;
    if(o.sk){const a=stActor(o.sk,o.d);cu.pend={i,ev:rpgRoll(a,rpgCheck(a,o.sk,o.d)),a:a.id};stModal();return;}
    if(o.cost){if(S.cb<o.cost)return;S.cb-=o.cost;}
    const a=S.warriors.find(w=>w.pc)||S.warriors[0],L=stApply(o,a);stGo(o.go,[...(o.tx?[LT(o.tx)]:[]),...L]);},
  stnext(){const g=stG(),cu=g.cur,m=STORY[cu.mod],n=m.nodes[cu.node],p=cu.pend,o=n.o[p.i],br=p.ev.ok?o.ok:o.ko,a=S.warriors.find(w=>w.id===p.a)||S.warriors[0];
    stGo(br.go,stApply(br,a));},
  stclose(){closeModal();hubView();},
  stend(){const g=stG();g.cur=null;closeModal();hubView();}
});

/* --- rumores: las historias se ofrecen al salir a la ciudad --- */
function stRumorScene(){
  const g=stG();if(g.cur)return null;const av=Object.values(STORY).filter(m=>stOk(m)&&m.ru);if(!av.length)return null;
  const m=pick(av);
  return {id:'rumor_'+m.id,ok:()=>true,t:LT(L3('Un rumor','A rumour','Ein Gerücht')),tx:LT(m.ru),o:[
    {t:LT(L3('Acercarte y preguntar','Step closer and ask','Näher kommen und nachfragen')),sk:'cal',d:0,
     ok:{story:m.id,tx:LT(L3('Te cuentan lo suficiente para empezar a tirar del hilo.','They tell you enough to start pulling the thread.','Man erzählt dir genug, um den Faden aufzunehmen.'))},
     ko:{tx:LT(L3('Nadie quiere hablar contigo. El rumor se enfría, pero seguirá circulando.','Nobody wants to talk to you. The rumour cools, but it will keep circulating.','Niemand will mit dir reden. Das Gerücht verebbt, kursiert aber weiter.'))}},
    {t:LT(L3('Dejarlo correr','Let it go','Es auf sich beruhen lassen')),none:1}]};
}
{const _ps=poiScene;poiScene=function(p){if(Math.random()<.3){const r=stRumorScene();if(r)return r;}return _ps(p);};}
{const _afx=applyFx;applyFx=function(fx,a){const L=_afx(fx,a);if(fx&&fx.story&&STORY[fx.story]&&stOk(STORY[fx.story])&&!stG().cur){window.__stGo=fx.story;L.push(LT(L3('Sigues la pista…','You follow the lead…','Du folgst der Spur…')));}return L;};}
{const _se=ACT.scend;ACT.scend=function(d,el){_se(d,el);if(window.__stGo){const id=window.__stGo;window.__stGo=null;setTimeout(()=>{if(S&&!B&&!$('#mroot').firstChild)ACT.stbegin({id});},80);}};}
