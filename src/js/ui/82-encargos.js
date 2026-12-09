/* ====== ENCARGOS: pantalla, tablón semanal y resolución por fases ====== */
let ENC=null;
const ENC_DF=['Rutina','Complicado','Muy difícil'],ENC_M=[1,1.5,2.2];
function encOffers(){
  S.enc=S.enc||{};
  if(S.enc.sys!==S.loc||S.day-(S.enc.day||0)>=7||!S.enc.list||!S.enc.list.length){
    const ids=ENC_OPS.map(o=>o.id).sort(()=>Math.random()-.5).slice(0,3);
    S.enc={sys:S.loc,day:S.day,list:ids.map(id=>{const df=Math.random()<.5?0:Math.random()<.7?1:2,op=ENC_OPS.find(o=>o.id===id);return {id:newId(),op:id,df,rew:Math.round(op.base*ENC_M[df]*(.85+Math.random()*.3)/500)*500,cl:pick(CLIENTS)};})};
    save();
  }
  return S.enc.list;
}
const encOp=id=>ENC_OPS.find(o=>o.id===id);
function encActor(o,d){let best=null;for(const w of S.warriors){if(w.w>=4)continue;const p=rpgCheck(w,o[1],d).p;if(!best||p>best.p)best={w,p};}return best?best.w:S.warriors[0];}
function encModal(){
  const L=encOffers(),pc=pcW();
  modal(`<h2>Encargos en ${esc(SYS[S.loc].n)}</h2><p class="sub">Trabajos de varias fases que se resuelven con tus habilidades: elige el enfoque de cada fase y quién actúa. Salen cada semana. Ni hay combate ni mechs.</p>
  ${L.map(e=>{const op=encOp(e.op);return `<div class="card"><div class="rowh"><div><h3>${esc(LT(op.n))}</h3><div class="sub">Cliente: ${esc(e.cl)} · ${op.days} día(s) · 3 fases</div></div><div style="text-align:right"><span class="chip">${ENC_DF[e.df]}</span><div><b>${fmt(e.rew)} C</b></div></div></div><p class="sub" style="margin:6px 0">${esc(LT(op.d))}</p><div class="sub">Habilidades que se usan: ${[...new Set(op.st.flatMap(s=>s.o.map(x=>SKL[x[1]][0])))].map(esc).join(', ')}</div><div class="btns"><button class="btn pri" data-act="encgo" data-id="${e.id}" ${pc&&pc.w>3?'disabled':''}>Aceptar</button></div></div>`;}).join('')}
  <div class="btns last"><button class="btn" data-act="encnew">Buscar más (1 día)</button><button class="btn pri" data-act="close">Cerrar</button></div>`);
}
function encStageView(){
  const op=encOp(ENC.of.op),st=op.st[ENC.i];let body;
  const a=S.warriors.find(w=>w.id===ENC.actor)||S.warriors[0];ENC.actor=a.id;
  if(ENC.pend){const p=ENC.pend,ev=p.ev;
    body=`${reportHTML([ev])}<div class="sub">${esc(LT(ev.ok?st.ok:st.ko))}${!ev.ok&&p.o[3]?' <span class="bad">'+esc(a.name)+' sale herido.</span>':''}</div>
    <div class="btns last">${!ev.ok&&!ENC.used&&(a.edge==null?edgeMax(a):a.edge)>0?`<button class="btn" data-act="encedge">Gastar Suerte y repetir (${a.edge==null?edgeMax(a):a.edge})</button>`:''}<button class="btn pri" data-act="enccont">${ENC.i<2?'Siguiente fase':'Terminar'}</button></div>`;}
  else body=`<label class="l">Quién actúa <select data-act="encact" data-chg="1">${S.warriors.filter(w=>w.w<4).map(w=>`<option value="${w.id}" ${w.id===a.id?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label>
    ${st.o.map((o,i)=>{const c=rpgCheck(a,o[1],o[2]+ENC.of.df);return `<button class="btn" style="width:100%;margin-top:8px;text-align:left" data-act="encopt" data-i="${i}"><b>${esc(LT(o[0]))}</b><div class="sub">${SKL[o[1]][0]} · ${Math.round(c.p*100)} % de éxito${o[3]?' · riesgo de herida':''}</div></button>`;}).join('')}`;
  modal(`<h2>${esc(LT(op.n))}</h2><div class="sub">Fase ${ENC.i+1} de 3 · ${ENC.ok} éxito(s) · ${ENC.ko} fallo(s)</div><p>${esc(LT(st.x))}</p>${body}`,true);
}
function encRoll(o){const a=S.warriors.find(w=>w.id===ENC.actor),c=rpgCheck(a,o[1],o[2]+ENC.of.df);ENC.pend={o,ev:rpgRoll(a,c)};}
function encFinish(){
  const e=ENC.of,op=encOp(e.op),n=ENC.ok,L=[];let pay=0;
  if(n===3){pay=Math.round(e.rew*1.25/500)*500;S.rep=clamp(S.rep+1,0,100);L.push('Trabajo impecable: el cliente añade una prima del 25 % y tu reputación sube.');}
  else if(n===2){pay=e.rew;L.push('El cliente queda satisfecho y paga lo acordado.');}
  else if(n===1){pay=Math.round(e.rew*.4/500)*500;L.push('Cumples a medias: el cliente solo paga el 40 %.');}
  else{S.rep=clamp(S.rep-1,0,100);L.push('El encargo fracasa. No cobras y tu reputación se resiente.');}
  if(pay){S.cb+=pay;L.push(`Cobras ${fmt(pay)} C.`);}
  const part=[...new Set(ENC.log)];S.warriors.forEach(w=>{const x=part.includes(w.id)?4+n*2:0;if(x)w.xp+=x;});
  if(part.length)L.push('Quienes participaron ganan experiencia.');
  if(n<=1&&typeof nemCreate==='function'&&Math.random()<.4)nemCreate('cliente');
  S.enc.list=S.enc.list.filter(x=>x.id!==e.id);
  addDays(op.days);mrbSync();save();topBar();
  modal(`<h3>${esc(LT(op.n))}: ${n}/3</h3>${L.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="btns last"><button class="btn pri" data-act="encend">Aceptar</button></div>`,true);
  ENC=null;
}
Object.assign(ACT,{
  encv(){encModal();},
  encnew(){addDays(1);S.enc=null;encOffers();save();topBar();hubView();encModal();},
  encgo(d){const e=encOffers().find(x=>x.id==d.id);if(!e||B||SB||FC)return;ENC={of:e,i:0,ok:0,ko:0,pend:null,used:false,log:[],actor:null};
    const st=encOp(e.op).st[0];ENC.actor=encActor(st.o[0],st.o[0][2]+e.df).id;encStageView();},
  encact(d,el){ENC.actor=+el.value;encStageView();},
  encopt(d){const st=encOp(ENC.of.op).st[ENC.i],o=st.o[+d.i];ENC.used=false;encRoll(o);encStageView();},
  encedge(){const a=S.warriors.find(w=>w.id===ENC.actor);if(a.edge==null)a.edge=edgeMax(a);if(a.edge<=0)return;a.edge--;ENC.used=true;encRoll(ENC.pend.o);encStageView();},
  enccont(){const a=S.warriors.find(w=>w.id===ENC.actor),p=ENC.pend;
    if(p.ev.ok)ENC.ok++;else{ENC.ko++;if(p.o[3])a.w=Math.min(5,a.w+1);}
    if(!ENC.log.includes(a.id))ENC.log.push(a.id);
    ENC.pend=null;ENC.used=false;ENC.i++;
    if(ENC.i>=3){encFinish();return;}
    const st=encOp(ENC.of.op).st[ENC.i];ENC.actor=encActor(st.o[0],st.o[0][2]+ENC.of.df).id;encStageView();},
  encend(){closeModal();hubView();}
});
