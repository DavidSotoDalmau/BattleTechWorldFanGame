/* ================= eventos ================= */
const ACT={
  theme(){const r=document.documentElement,dark=r.dataset.theme==='dark'||(!r.dataset.theme&&matchMedia('(prefers-color-scheme: dark)').matches);r.dataset.theme=dark?'light':'dark';if(B)draw();},
  new(d){const n=($('#cname')||{}).value||'';startCampaign(d.k,n.trim());},
  build(){BUILD={name:(($('#cname')||{}).value||'').trim()||'Los Lobos Grises',cb:18000000,picks:[]};buildView();},
  bpick(d){const left=BUILD.cb-BUILD.picks.reduce((a,k)=>a+MECHS[k].c,0);if(BUILD.picks.length<6&&MECHS[d.k].c<=left)BUILD.picks.push(d.k);buildView();},
  bdrop(d){BUILD.picks.splice(+d.i,1);buildView();},
  bback(){BUILD=null;menuView();},
  bgo(){if(!BUILD.picks.length)return;const left=BUILD.cb-BUILD.picks.reduce((a,k)=>a+MECHS[k].c,0);const b=BUILD;BUILD=null;startCampaign(null,b.name,{mechs:b.picks,cb:left});},
  cont(){S=loadSave();B=null;TAB='co';show();},
  wipe(){try{localStorage.removeItem(SAVE);}catch(e){}S=null;show();},
  menu(){S=null;B=null;menuView();},
  tab(d){TAB=d.k;hubView();$('#view').scrollTop=0;},
  close(){closeModal();},
  bg(d,el,e){if(e.target===el)closeModal();},
  home(){closeModal();B=null;TAB='co';
    if(!S.mechs.length&&S.cb<MECHS.LCT1V.c&&!(typeof cr==='function'&&cr())){modal(`<h2>Campaña terminada</h2><p>Te has quedado sin mechs ni fondos.</p><div class="btns"><button class="btn pri" data-act="wipe2">Menú principal</button></div>`,true);return;}
    show();},
  wipe2(){closeModal();ACT.wipe();},
  mech(d){mechDetail(S.mechs.find(m=>m.id==d.id));},
  mkd(d){mechDetail(S.market[d.i].m);},
  repair(d){doRepair([+d.id]);},
  repall(){doRepair(S.mechs.map(m=>m.id));},
  buy(d){const e=S.market[d.i];if(e.price>S.cb)return toast('Fondos insuficientes.');S.cb-=e.price;S.mechs.push(e.m);S.market.splice(d.i,1);jlog(`Compras ${mechName(e.m)} por ${fmt(e.price)} C.`);save();hubView();},
  sell(d){const m=S.mechs.find(x=>x.id==d.id);if(m&&pcMech()&&pcMech().id===m.id)return toast('No puedes vender el mech de tu comandante.');const _m=m,p=Math.round(MECHS[m.key].c*.5*Math.max(.4,stHp(m.st,m.key)));S.cb+=p;S.mechs=S.mechs.filter(x=>x!==m);jlog(`Vendes ${mechName(m)} por ${fmt(p)} C.`);save();hubView();},
  hirete(){if(S.cb<30000)return toast('Fondos insuficientes.');S.cb-=30000;S.techs++;save();hubView();},
  hire(d){const w=S.recruits.find(x=>x.id==d.id),c=8000*(12-w.g-w.p)+10000;if(c>S.cb)return toast('Fondos insuficientes.');S.cb-=c;S.warriors.push(w);S.recruits=S.recruits.filter(x=>x!==w);jlog(`Contratas a ${w.name}.`);save();hubView();},
  train(d){const w=S.warriors.find(x=>x.id==d.id),s=d.s,lv=w[s]-1,c=XPC[lv];if(lv<0||w.xp<c)return;w.xp-=c;w[s]=lv;save();hubView();},
  acceptc(d){S.active=+d.id;jlog('Aceptas un contrato.');save();hubView();},
  cancelc(){const c=S.contracts.find(x=>x.id===S.active);S.contracts=S.contracts.filter(x=>x!==c);S.active=null;S.rep=Math.max(0,S.rep-5);if(!S.contracts.length)genContracts();save();hubView();},
  newc(){genContracts();addDays(3);save();hubView();topBar();},
  deploy(){
    fixPilots();
    const ready=S.mechs.filter(m=>m.pilot&&!m.wreck);if(!ready.length)return toast('Asigna pilotos a tus mechs primero.');
    {const pm=pcMech();if(!pm||!ready.includes(pm))return toast('Tu mech de comandante debe estar en este sistema y listo para combatir.');const o=[pm,...ready.filter(m=>m!==pm)];window.DEP=new Set(o.slice(0,4).map(m=>m.id));}deployModal();
  },
  dep(d){const id=+d.id;const pm=pcMech();if(pm&&pm.id===id&&DEP.has(id))return toast('Tu comandante pilota este mech: no puede quedarse en reserva.');if(DEP.has(id))DEP.delete(id);else if(DEP.size<6)DEP.add(id);deployModal();},
  go(){if(!DEP.size)return;const ids=[...DEP];closeModal();startBattle(ids);},
  // batalla
  firetog(){if(!B)return;B.fire=!B.fire;window.FIRE=B.fire;B.smoke=null;toast(B.fire?TX('Fuego y humo activados','Fire and smoke on','Feuer und Rauch an'):TX('Fuego y humo desactivados','Fire and smoke off','Feuer und Rauch aus'));updUI();draw();},
  fogtog(){if(!B)return;B.fog=!B.fog;window.FOG=B.fog;toast(B.fog?TX('Niebla de guerra activada','Fog of war on','Kriegsnebel an'):TX('Niebla de guerra desactivada','Fog of war off','Kriegsnebel aus'));updUI();draw();},
  aimcyc(){if(!B)return;const i=AIMLOCS.indexOf(B.ui.aim||'');B.ui.aim=AIMLOCS[(i+1)%AIMLOCS.length];updUI();draw();},
  hd(){if(!B||!B.ui.sel)return;const u=U(B.ui.sel);if(!u)return;if(u.hd){u.hd=false;}else if(canHullDown(u)){u.hd=true;blogl(`${ln(u)} se agacha tras el terreno.`);}updUI();draw();},
  masc(){if(!B||!B.ui.sel)return;const u=U(B.ui.sel);if(!u||u.mv||u.done||!hasMasc(u))return;u.mascOn=!u.mascOn;mvRefresh();updUI();draw();},
  pick(d){if(!B)return;const u=U(+d.id);B.ui.sel=u.id;B.ui.reach=null;B.ui.mode=null;B.ui.tgt=null;B.ui.info=null;mvRefresh();centerOn(u);updUI();draw();},
  mode(d){const u=U(B.ui.sel);if(!u||u.done)return;if(d.m==='jump'&&B.ui.mode!=='jump'&&!(u.mv&&u.hexes>0)){u.mv=false;B.ui.mode='jump';}else B.ui.mode=null;mvRefresh();updUI();draw();},
  still(){const u=U(B.ui.sel);if(!u||u.done)return;finishMove(u);B.ui.reach=null;B.ui.mode=null;updUI();draw();},
  stand(){const u=U(B.ui.sel);standUp(u);updUI();draw();},
  rot(d){const u=U(B.ui.sel);rotate(u,+d.d);if(!u.done)mvRefresh();else B.ui.reach=null;updUI();draw();},
  tors(d){const u=U(B.ui.sel);if(!u||!canAct(u))return;const n=+d.d;u.tw=n===0?0:clamp((u.tw||0)+n,-1,1);
    if(B.phase==='fire'&&B.ui.tgt){const t=U(B.ui.tgt);if(t)B.ui.ws=new Set(planFire(u,t,12).sel);}updUI();draw();},
  retire(){const u=U(B.ui.sel);retire(u);B.ui.sel=null;const r=checkEnd();updUI();draw();if(r)endBattle(r);},
  endmove(){endMove();updUI();draw();},
  tw(d,el){const i=+d.i;if(el.checked)B.ui.ws.add(i);else B.ui.ws.delete(i);updUI();},
  decl(){const a=U(B.ui.sel),t=U(B.ui.tgt);addDecl(a,t,[...B.ui.ws],B.ui.aim);B.ui.aim='';B.ui.tgt=null;updUI();draw();},
  tgtbld(){const ui=B.ui,t=ui.tgt!=null&&U(ui.tgt),a=U(ui.sel);if(!t||!a)return;const k=hk(t.q,t.r);if(!(BLD[B.map.t[k]]&&B.map.bd&&B.map.bd[k]))return;const px=bproxy('b:'+k);ui.tgtU=t.kind==='bld'?ui.tgtU:t.id;ui.tgt=px.id;ui.info=null;
    const ex=B.decl.find(d=>d.a===a.id&&d.t===px.id);ui.ws=new Set(ex?ex.ws:planFire(a,px,12).sel.filter(i=>!B.decl.some(d=>d.a===a.id&&d.t!==px.id&&d.ws.includes(i))));updUI();draw();},
  tgtunit(){const ui=B.ui,a=U(ui.sel),t=ui.tgtU!=null&&U(ui.tgtU);if(!a||!t||!isAlive(t))return;ui.tgt=t.id;ui.info=t.id;const ex=B.decl.find(d=>d.a===a.id&&d.t===t.id);ui.ws=new Set(ex?ex.ws:planFire(a,t,12).sel.filter(i=>!B.decl.some(d=>d.a===a.id&&d.t!==t.id&&d.ws.includes(i))));updUI();draw();},
  undecl1(d){const a=U(B.ui.sel),id=/^\d+$/.test(d.id)?+d.id:d.id;if(a){B.decl=B.decl.filter(x=>!(x.a===a.id&&x.t===id));}B.ui.tgt=null;updUI();draw();},
  undecl(){B.decl=B.decl.filter(d=>d.a!==B.ui.sel);B.pdecl=B.pdecl.filter(d=>d.a!==B.ui.sel);B.ui.tgt=null;updUI();draw();},
  autofire(){aiFireSide('p');updUI();draw();},
  resfire(){resolveFire();B.ui.sel=null;B.ui.tgt=null;afterFire();if(B.phase!=='over'){updUI();draw();}},
  pdecl(d){const a=U(B.ui.sel),t=U(B.ui.tgt);B.pdecl=B.pdecl.filter(x=>x.a!==a.id).concat({a:a.id,t:t.id,type:d.t});updUI();draw();},
  resphys(){resolvePhys();B.ui.sel=null;B.ui.tgt=null;afterPhys();if(B.phase!=='over'){updUI();draw();}},
  zin(){zoomAt(1.25,B.cw/2,B.ch/2);},zout(){zoomAt(.8,B.cw/2,B.ch/2);},ctr(){fitView();draw();},
  bmenu(){modal(`<h3>Menú de batalla</h3>${LANGH()}<div class="btns"><button class="btn dan" data-act="abandon">Retirar a todos</button><button class="btn" data-act="close">Seguir</button></div>`);},
  abandon(){closeModal();B.units.filter(u=>u.side==='p'&&isAlive(u)).forEach(u=>u.retired=true);endBattle('retreat');}
};
function mechName(m){const d=MECHS[m.key];return d.n+' '+d.v;}
function torsoRow(u){return `<div class="btns" style="margin:6px 0"><button class="btn sm" data-act="tors" data-d="-1" ${u.tw<0?'disabled':''}>⟲ Torso</button><button class="btn sm" data-act="tors" data-d="1" ${u.tw>0?'disabled':''}>Torso ⟳</button><button class="btn sm" data-act="tors" data-d="0" ${u.tw?'':'disabled'}>Centrar</button></div><div class="sub">Torso ${u.tw?(u.tw<0?'girado a la izquierda':'girado a la derecha'):'recto'} (gratis, un lado)</div>`;}
function deployModal(){
  fixPilots();
  const c=S.contracts.find(x=>x.id===S.active),mt=MTYPES.find(t=>t.id===c.types[c.done]);
  const mine=S.mechs.filter(m=>m.pilot&&m.sys===S.loc&&!m.wreck);
  modal(`<h3>Desplegar: ${mt.n}</h3><div class="sub">Elige hasta 6 mechs. El enemigo se ajusta a tu fuerza (${DIFF[c.df].n}).</div>
  ${mine.map(m=>{const w=S.warriors.find(x=>x.id===m.pilot),on=DEP.has(m.id);return `<div class="card rowh"><div><b>${mechName(m)}</b><div class="sub">${esc(w.name)} · ${pct(stHp(m.st,m.key))}${w.w?' · '+w.w+' her.':''}</div></div><button class="btn sm ${on?'pri':''}" data-act="dep" data-id="${m.id}">${on?'Desplegado':'Reserva'}</button></div>`;}).join('')}
  <div class="btns"><button class="btn pri" data-act="go">Comenzar misión</button><button class="btn" data-act="close">Cancelar</button></div>`);
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  if(el.tagName==='SELECT'||el.tagName==='INPUT'&&el.type==='checkbox'&&e.type==='click'&&false)return;
  if(el.tagName==='SELECT')return;
  if(el.tagName==='INPUT')return; // los checkboxes se gestionan en change
  const f=ACT[el.dataset.act];if(f)f(el.dataset,el,e);
});
document.addEventListener('change',e=>{
  const el=e.target;if(!el.dataset||!el.dataset.act)return;
  if(el.dataset.act==='assign'){const m=S.mechs.find(x=>x.id==el.dataset.id);const nid=el.value?+el.value:null,old=m.pilot,oth=nid?S.mechs.find(x=>x!==m&&x.pilot===nid):null;if(oth)oth.pilot=old;m.pilot=nid;save();hubView();}
  else if(el.dataset.act==='tw')ACT.tw(el.dataset,el);
  else if(el.dataset.chg&&ACT[el.dataset.act])ACT[el.dataset.act](el.dataset,el);
});

