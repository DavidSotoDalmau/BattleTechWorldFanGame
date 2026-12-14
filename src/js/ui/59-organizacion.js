/* ================= Organización: lanza → compañía → batallón → regimiento =================
   Cada grupo tiene sus propios mechs, vehículos, infantería y cazas. Las bajas dejan una vacante
   (con la clase del material perdido) que se cubre con material equivalente: mech del mismo peso,
   vehículo del mismo tipo y peso, infantería del mismo tipo, caza del mismo peso.
   S.org={roots:[nodo],open:{id:1},sel:id|null}  nodo={id,lv:0..3,name,kids:[],u:[{t,id,key,cls}],vac:[{t,key,cls}]} */
const OSZ=[4,3,3,3];
const NATO=['Alfa','Bravo','Charlie','Delta','Eco','Foxtrot','Golf','Hotel','India','Juliett','Kilo','Lima','Mike','Noviembre','Oscar','Papa','Quebec','Romeo','Sierra','Tango'];
const oLvN=()=>[TX('Lanza','Lance','Lanze'),TX('Compañía','Company','Kompanie'),TX('Batallón','Battalion','Bataillon'),TX('Regimiento','Regiment','Regiment')];
const oWcN=()=>[TX('ligero','light','leicht'),TX('medio','medium','mittel'),TX('pesado','heavy','schwer'),TX('de asalto','assault','Sturm')];
const wcl=(t,a,b,c)=>t<=a?0:t<=b?1:t<=c?2:3;
function oCls(t,key,kind){
  if(t==='m'){const d=MECHS[key];return d?'M'+wcl(d.t,35,55,75):'M?';}
  if(t==='s'){if(kind==='inf')return 'I'+key;const d=VEHS[key];return d?'V'+d.mv+wcl(d.t,20,40,60):'V?';}
  const d=AFT[key];return d?'A'+wcl(d.t,40,60,80):'A?';
}
const oRef=(t,o)=>({t,id:o.id,key:o.key,cls:oCls(t,o.key,o.kind)});
const oObj=(t,id)=>t==='m'?S.mechs.find(x=>x.id===id):t==='s'?(S.sup||[]).find(x=>x.id===id):(S.aero||[]).find(x=>x.id===id);
const oKey=(t,id)=>t+':'+id;
function oLabel(t,o){
  if(t==='m')return `${mechName(o)} <span class="sub">${MECHS[o.key].t} t</span>`;
  if(t==='s'){const d=supDef(o);return `${esc(d.n)} <span class="sub">${o.kind==='inf'?(o.st&&o.st.n!=null?o.st.n:d.n0)+' '+TX('soldados','troopers','Soldaten'):d.t+' t'}</span>`;}
  const d=AFT[o.key];return `${esc(d.n)} <span class="sub">${d.t} t</span>`;
}
function oClsTxt(c){
  if(c[0]==='M')return TX('mech','mech','Mech')+' '+oWcN()[+c[1]];
  if(c[0]==='A')return TX('caza','fighter','Jäger')+' '+oWcN()[+c[1]];
  if(c[0]==='I')return TX('infantería','infantry','Infanterie')+' '+(INFS[c.slice(1)]?INFS[c.slice(1)].n:'');
  return TX('vehículo','vehicle','Fahrzeug')+' '+(c[1]==='h'?TX('aerodeslizador','hover','Hover'):TX('orugas','tracked','Kette'))+' '+oWcN()[+c[c.length-1]];
}
/* ---- árbol ---- */
function oInit(){S.org=S.org||{roots:[],open:{},sel:null};S.org.open=S.org.open||{};return S.org;}
function oNode(lv,name){return {id:newId(),lv,name,kids:[],u:[],vac:[]};}
function oWalk(list,f,par){for(const n of list){f(n,par);oWalk(n.kids,f,n);}}
function oFlat(){const L=[];oWalk(S.org.roots,(n,p)=>L.push({n,p}));return L;}
const oVirt=()=>({id:0,lv:4,name:'',kids:S.org.roots,u:[],vac:[]});
function oNodeById(id){id=+id;if(!id)return oVirt();let r=null;oWalk(S.org.roots,n=>{if(n.id===id)r=n;});return r;}
function oParentList(n){if(S.org.roots.includes(n))return S.org.roots;let r=null;oWalk(S.org.roots,x=>{if(x.kids.includes(n))r=x.kids;});return r;}
function oColl(n,t){const L=[];oWalk([n],x=>x.u.forEach(r=>{if(!t||r.t===t)L.push(r);}));return L;}
function oAssigned(){const s=new Set();oWalk(S.org.roots,n=>n.u.forEach(r=>s.add(oKey(r.t,r.id))));return s;}
function oUnref(t,id){oWalk(S.org.roots,n=>{n.u=n.u.filter(r=>!(r.t===t&&r.id===id));});}
/* sincroniza: las unidades que ya no existen pasan a ser vacantes; los pilotos de caza ganan experiencia por misión */
/* las fuerzas estáticas (torretas, depósitos, instalaciones…) nunca forman parte de tu fuerza ni se despliegan */
const supFixed=s=>s.kind!=='inf'&&!!(VEHS[s.key]&&VEHS[s.key].fix);
function supPurge(){if(!S||!S.sup)return;const bad=S.sup.filter(supFixed);if(!bad.length)return;const ids=new Set(bad.map(s=>s.id));S.sup=S.sup.filter(s=>!ids.has(s.id));
  if(window.DEPS)ids.forEach(i=>DEPS.delete(i));if(S.org)oWalk(S.org.roots,n=>{n.u=n.u.filter(r=>!(r.t==='s'&&ids.has(r.id)));});jlog(`Se descartan ${bad.length} emplazamiento(s) fijo(s) de tu apoyo: las fuerzas estáticas no se despliegan.`);}
function oSync(){
  supPurge();oInit();
  oWalk(S.org.roots,n=>{n.vac=n.vac||[];n.u=n.u.filter(r=>{if(oObj(r.t,r.id))return true;n.vac.push({t:r.t,key:r.key,cls:r.cls});return false;});});
  const seen=new Set();oWalk(S.org.roots,n=>{n.u=n.u.filter(r=>{const k=oKey(r.t,r.id);if(seen.has(k))return false;seen.add(k);return true;});});
  for(const a of S.aero||[]){const p=a.pil;if(!p)continue;const dm=(a.m||0)-(p.mx||0);if(dm>0){p.xp=(p.xp||0)+dm*6;}p.mx=a.m||0;}
  if(S.org.sel&&!oNodeById(S.org.sel))S.org.sel=null;
}
function oFree(t){const a=oAssigned();return (t==='m'?S.mechs:t==='s'?(S.sup||[]):(S.aero||[])).filter(o=>!a.has(oKey(t,o.id)));}
function oCond(t,o){return t==='m'?stHp(o.st,o.key):t==='s'?supCond(o):aeroCond(o);}
/* ---- experiencia ---- */
const oUp=(p,s)=>{const lv=p[s]-1;return lv>=0&&XPC[lv]!=null&&(p.xp||0)>=XPC[lv];};
function oTrain(p){let n=0,spent=0;
  for(let i=0;i<16;i++){const ks=p.g>p.p?['g','p']:p.p>p.g?['p','g']:['g','p'];let did=false;
    for(const s of ks){if(oUp(p,s)){const lv=p[s]-1,c=XPC[lv];p.xp-=c;p[s]=lv;n++;spent+=c;did=true;break;}}
    if(!did)break;}
  return {n,spent};
}
function oPilots(n){const set=new Set();oWalk([n],x=>x.u.forEach(r=>{const o=oObj(r.t,r.id);if(!o)return;if(r.t==='m'){const w=S.warriors.find(q=>q.id===o.pilot);if(w)set.add(w);}else if(r.t==='a'&&o.pil)set.add(o.pil);}));return set;}
function oTrainNode(n){let a=0,b=0,c=0;const all=n.id===0?new Set([...S.warriors,...(S.aero||[]).map(x=>x.pil).filter(Boolean),...(S.apool||[])]):oPilots(n);
  for(const p of all){const r=oTrain(p);if(r.n){a+=r.n;b+=r.spent;c++;}}return {steps:a,xp:b,pilots:c};}
/* ---- asignación automática de pilotos ---- */
const oScore=w=>w.g+w.p;
const oSort=(a,b)=>oScore(a)-oScore(b)||(b.xp||0)-(a.xp||0);
function oAssign(n,optimize){
  const ms=(n.id===0?S.mechs:oColl(n,'m').map(r=>oObj('m',r.id)).filter(Boolean));
  const pc=pcW(),res={m:0,a:0,left:0};
  if(!optimize){
    const free=S.warriors.filter(w=>!w.pc&&!S.mechs.some(m=>m.pilot===w.id)).sort(oSort);
    const tg=ms.filter(m=>!m.pilot).sort((a,b)=>MECHS[b.key].t-MECHS[a.key].t);
    for(const m of tg){const w=free.shift();if(w){m.pilot=w.id;res.m++;}else res.left++;}
  }else{
    const inSet=new Set(ms),busy=new Set(S.mechs.filter(m=>!inSet.has(m)&&m.pilot).map(m=>m.pilot));
    const tg=ms.filter(m=>!(pc&&m.pilot===pc.id)).sort((a,b)=>MECHS[b.key].t-MECHS[a.key].t||a.id-b.id);
    const pool=S.warriors.filter(w=>!w.pc&&!busy.has(w.id)).sort(oSort);
    for(const m of tg){const w=pool.shift();const nid=w?w.id:null;if(nid!==m.pilot)res.m++;m.pilot=nid;if(!w)res.left++;}
  }
  const as=(n.id===0?(S.aero||[]):oColl(n,'a').map(r=>oObj('a',r.id)).filter(Boolean)).filter(a=>!a.pil);
  S.apool=S.apool||[];for(const a of as){if(S.apool.length){a.pil=S.apool.sort(oSort).shift();res.a++;}else res.left++;}
  return res;
}
/* ---- reposición de bajas ---- */
function oPick(v,relax){
  const L=oFree(v.t).filter(o=>{const c=oCls(v.t,o.key,o.kind);if(c===v.cls)return true;
    return relax&&v.t==='s'&&v.cls[0]==='I'&&c[0]==='I'&&supDef(o).v===(INFS[v.cls.slice(1)]||{}).v;});
  L.sort((a,b)=>((b.key===v.key)-(a.key===v.key))*10+(oCond(v.t,b)-oCond(v.t,a)));
  return L[0]||null;
}
function oBuy(v,log){
  if(v.t==='m'){
    const c=S.market.map((e,i)=>({e,i})).filter(x=>oCls('m',x.e.m.key)===v.cls&&x.e.price<=S.cb).sort((a,b)=>((b.e.m.key===v.key)-(a.e.m.key===v.key))*1e9+(a.e.price-b.e.price))[0];
    if(!c)return null;S.cb-=c.e.price;c.e.m.sys=S.loc;S.mechs.push(c.e.m);S.market.splice(c.i,1);log.cost+=c.e.price;jlog(`Compras ${mechName(c.e.m)} por ${fmt(c.e.price)} C (reposición).`);return c.e.m;
  }
  if(v.t==='s'){
    if((S.sup||[]).length>=supCap())return null;
    const inf=v.cls[0]==='I',tab=inf?Object.fromEntries(Object.entries(INFS).filter(([k,d])=>!d.clan)):Object.fromEntries(Object.entries(VEHS).filter(([k,d])=>!d.fix));
    const c=Object.entries(tab).filter(([k,d])=>oCls('s',k,inf?'inf':'veh')===v.cls&&d.c<=S.cb).sort((a,b)=>((b[0]===v.key)-(a[0]===v.key))*1e9+(a[1].c-b[1].c))[0];
    if(!c)return null;S.cb-=c[1].c;const s={id:newId(),key:c[0],kind:inf?'inf':'veh',sys:S.loc,st:null,m:0};S.sup.push(s);log.cost+=c[1].c;jlog(`Compras ${c[1].n} por ${fmt(c[1].c)} C (reposición).`);return s;
  }
  if((S.aero||[]).length>=aeroCap())return null;
  const yr=aeroYear(),c=Object.entries(AFT).filter(([k,d])=>d.y<=yr&&oCls('a',k)===v.cls&&d.c<=S.cb).sort((a,b)=>((b[0]===v.key)-(a[0]===v.key))*1e9+(a[1].c-b[1].c))[0];
  if(!c)return null;S.cb-=c[1].c;S.apool=S.apool||[];const a={id:newId(),key:c[0],pil:S.apool.length?S.apool.shift():aeroPilotNew(),st:null,m:0};S.aero.push(a);log.cost+=c[1].c;jlog(`Compras ${c[1].n} por ${fmt(c[1].c)} C (reposición).`);return a;
}
function oReplace(n,buy){
  const log={res:0,buy:0,miss:0,cost:0};
  oWalk([n],x=>{const rest=[];for(const v of x.vac){
    let o=oPick(v,false)||oPick(v,true),bought=false;
    if(!o&&buy){o=oBuy(v,log);bought=!!o;}
    if(o){x.u.push(oRef(v.t,o));bought?log.buy++:log.res++;}else{rest.push(v);log.miss++;}}
    x.vac=rest;});
  oAssign(n,false);
  return log;
}
/* ---- auto-organización de toda la fuerza ---- */
function oBuild(){
  oInit();
  const ms=S.mechs.slice().sort((a,b)=>MECHS[b.key].t-MECHS[a.key].t||a.id-b.id),pm=pcMech();
  if(pm){ms.splice(ms.indexOf(pm),1);ms.unshift(pm);}
  const cnt=[0,0,0,0],names=lv=>{const i=cnt[lv]++;return lv===0?`${oLvN()[0]} ${i+1}`:lv===1?`${oLvN()[1]} ${NATO[i%20]}${i>=20?' '+(1+Math.floor(i/20)):''}`:`${i+1}.º ${oLvN()[lv]}`;};
  let nodes=[];
  for(let i=0;i<Math.max(1,ms.length);i+=4){const l=oNode(0,names(0));ms.slice(i,i+4).forEach(m=>l.u.push(oRef('m',m)));nodes.push(l);}
  const leaves=nodes.slice();
  for(let lv=1;lv<=3&&nodes.length>1;lv++){const up=[];for(let i=0;i<nodes.length;i+=OSZ[lv]){const p=oNode(lv,names(lv));p.kids=nodes.slice(i,i+OSZ[lv]);up.push(p);}nodes=up;}
  const rr=(list,t)=>list.forEach((o,i)=>leaves[i%leaves.length].u.push(oRef(t,o)));
  rr((S.sup||[]).filter(s=>s.kind!=='inf').sort((a,b)=>(VEHS[b.key]?VEHS[b.key].t:0)-(VEHS[a.key]?VEHS[a.key].t:0)),'s');
  rr((S.sup||[]).filter(s=>s.kind==='inf'),'s');
  rr((S.aero||[]).slice().sort((a,b)=>AFT[b.key].t-AFT[a.key].t),'a');
  S.org.roots=nodes;S.org.built=1;S.org.open={};S.org.col2=1;S.org.sel=null;
}
/* ---- fuerza de despliegue desde un grupo ---- */
function oDeploySets(n){
  const pm=pcMech(),ready=oColl(n,'m').map(r=>oObj('m',r.id)).filter(m=>m&&m.pilot&&!m.wreck&&m.sys===S.loc);
  ready.sort((a,b)=>((b===pm)-(a===pm))*1e6+(MECHS[b.key].t*stHp(b.st,b.key)-MECHS[a.key].t*stHp(a.st,a.key)));
  const ids=ready.map(m=>m.id);if(pm&&!ids.includes(pm.id))ids.unshift(pm.id);
  const sup=oColl(n,'s').map(r=>oObj('s',r.id)).filter(s=>s&&supCond(s)>.1).slice(0,4).map(s=>s.id);
  const air=oColl(n,'a').map(r=>oObj('a',r.id)).filter(a=>a&&aeroFlyable(a)).sort((a,b)=>aeroCond(b)-aeroCond(a)).map(a=>a.id);
  return {mechs:ids.slice(0,6),sup,air,extra:Math.max(0,ready.length-6)};
}
{const _d=ACT.deploy;ACT.deploy=function(d,el){try{supPurge();}catch(e){}const r=_d.apply(this,arguments);
  try{if(S&&S.org&&S.org.sel){const n=oNodeById(S.org.sel);if(n&&document.querySelector('[data-act="dep"],[data-act="depsup"]')){const x=oDeploySets(n);if(x.mechs.length){window.DEP=new Set(x.mechs);window.DEPS=new Set(x.sup);window.DEPA=new Set(x.air.slice(0,AIRMAX));deployModal();}}}}catch(e){}
  return r;};}
/* ---- vista ---- */
function oStats(n){
  const s={m:0,v:0,i:0,a:0,vac:0,nop:0,xp:0};
  oWalk([n],x=>{s.vac+=x.vac.length;for(const r of x.u){const o=oObj(r.t,r.id);if(!o)continue;
    if(r.t==='m'){s.m++;const w=S.warriors.find(q=>q.id===o.pilot);if(!w)s.nop++;}
    else if(r.t==='s'){o.kind==='inf'?s.i++:s.v++;}else{s.a++;if(!o.pil)s.nop++;}}});
  for(const p of oPilots(n))if(oUp(p,'g')||oUp(p,'p'))s.xp++;
  return s;
}
const oSum=s=>`${s.m} mechs · ${s.v} ${TX('vehículos','vehicles','Fahrzeuge')} · ${s.i} ${TX('inf.','inf.','Inf.')} · ${s.a} ${TX('cazas','fighters','Jäger')}`;
function oOpts(selId){return `<option value="">— ${TX('Reserva','Reserve','Reserve')} —</option>`+oFlat().map(({n})=>`<option value="${n.id}" ${n.id===selId?'selected':''}>${'· '.repeat(3-n.lv)}${esc(n.name)} (${oLvN()[n.lv]})</option>`).join('');}
function oRow(r,n){
  const o=oObj(r.t,r.id);if(!o)return '';let pil='',btn='';
  if(r.t==='m'){const w=S.warriors.find(q=>q.id===o.pilot);pil=w?`${esc(w.name)}${w.pc?' ★':''} <span class="sub">${w.g}/${w.p} · ${w.xp||0} XP</span>`:`<span class="warn">${TX('sin piloto','no pilot','kein Pilot')}</span>`;if(w&&(oUp(w,'g')||oUp(w,'p')))btn=`<button class="btn sm pri" data-act="orup" data-k="w" data-id="${w.id}">↑</button>`;}
  else if(r.t==='a'){const p=o.pil;pil=p?`${esc(p.name)} <span class="sub">${p.g}/${p.p} · ${p.xp||0} XP</span>`:`<span class="warn">${TX('sin piloto','no pilot','kein Pilot')}</span>`;if(p&&(oUp(p,'g')||oUp(p,'p')))btn=`<button class="btn sm pri" data-act="orup" data-k="a" data-id="${o.id}">↑</button>`;}
  else{const c=supCrew(o);pil=`<span class="sub">${TX('dotación','crew','Besatzung')} ${c.g}/${c.p}</span>`;}
  return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:3px 0;border-bottom:1px solid rgba(128,128,128,.2);font-size:13px"><span style="flex:1 1 220px">${oLabel(r.t,o)}</span><span style="flex:1 1 170px">${pil}</span>${btn}<select data-act="ormove" data-chg="1" data-t="${r.t}" data-id="${r.id}" style="max-width:150px">${oOpts(n?n.id:0)}</select></div>`;
}
function oNodeHTML(n){
  const open=!!S.org.open[n.id],s=oStats(n),sel=S.org.sel===n.id,free=open?['m','s','a'].map(t=>[t,oFree(t)]):[];
  const addOpts=free.map(([t,L])=>L.length?`<optgroup label="${t==='m'?'Mechs':t==='s'?TX('Vehículos e infantería','Vehicles and infantry','Fahrzeuge und Infanterie'):TX('Cazas','Fighters','Jäger')}">${L.slice(0,80).map(o=>`<option value="${t}:${o.id}">${t==='m'?esc(mechName(o)):t==='s'?esc(supDef(o).n):esc(AFT[o.key].n)}</option>`).join('')}</optgroup>`:'').join('');
  let h=`<div class="card" style="margin-left:${(3-n.lv)*0}px;border-left:3px solid ${sel?'var(--brass,#c9a24a)':'rgba(128,128,128,.35)'}"><div class="rowh"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn sm" data-act="ortog" data-id="${n.id}">${open?'▾':'▸'}</button><input value="${esc(n.name)}" data-act="orname" data-chg="1" data-id="${n.id}" style="width:150px;font-weight:700"><span class="chip">${oLvN()[n.lv]}</span><span class="sub">${oSum(s)}${s.vac?` · <b class="warn">${s.vac} ${TX('baja(s)','loss(es)','Verlust(e)')}</b>`:''}${s.nop?` · <span class="warn">${s.nop} ${TX('sin piloto','unpiloted','ohne Pilot')}</span>`:''}${s.xp?` · <b>${s.xp} ${TX('pueden subir de nivel','can level up','können aufsteigen')}</b>`:''}</span></div></div>`;
  if(open){
    h+=`<div class="btns"><button class="btn sm ${s.xp?'pri':''}" data-act="ortrain" data-id="${n.id}" ${s.xp?'':'disabled'}>${TX('Subir de nivel (1 clic)','Level up (1 click)','Aufstufen (1 Klick)')}</button><button class="btn sm" data-act="orpil" data-id="${n.id}">${TX('Auto-asignar pilotos','Auto-assign pilots','Piloten automatisch zuweisen')}</button><button class="btn sm" data-act="orpil" data-id="${n.id}" data-o="1">${TX('Optimizar pilotos','Optimise pilots','Piloten optimieren')}</button><button class="btn sm" data-act="orrep" data-id="${n.id}" ${s.vac?'':'disabled'}>${TX('Reponer bajas (reserva)','Replace losses (reserve)','Verluste ersetzen (Reserve)')}</button><button class="btn sm" data-act="orrep" data-id="${n.id}" data-buy="1" ${s.vac?'':'disabled'}>${TX('Reponer comprando','Replace by buying','Durch Kauf ersetzen')}</button><button class="btn sm ${sel?'pri':''}" data-act="orsel" data-id="${n.id}">${sel?TX('Fuerza de despliegue ✓','Deployment force ✓','Einsatztruppe ✓'):TX('Usar para desplegar','Use to deploy','Für Einsatz nutzen')}</button>${n.lv>0?`<button class="btn sm" data-act="oradd" data-id="${n.id}">+ ${oLvN()[n.lv-1]}</button>`:''}<button class="btn sm dan" data-act="ordel" data-id="${n.id}">${TX('Disolver','Disband','Auflösen')}</button></div>`;
    if(n.lv===0){const lc=lcGet().find(x=>x.id===n.id);if(lc){const ps=lcMechs(lc).map(m=>S.warriors.find(w=>w.id===m.pilot)).filter(Boolean);
      h+=`<div class="rowh"><span class="sub">${TX('Comandante','Commander','Kommandeur')}</span><select data-act="lccmd" data-chg="1" data-id="${n.id}">${ps.map(w=>`<option value="${w.id}"${lc.cmd===w.id?' selected':''}>${esc(w.name)}</option>`).join('')||'<option value="">—</option>'}</select><span class="sub">${TX('Control','Control','Steuerung')}</span><select data-act="lcmode" data-chg="1" data-id="${n.id}"><option value="auto"${lc.mode==='auto'?' selected':''}>${TX('Auto (sigue órdenes)','Auto (follows orders)','Auto (folgt Befehlen)')}</option><option value="manual"${lc.mode==='manual'?' selected':''}>${TX('Manual (la diriges tú)','Manual (you direct it)','Manuell (du führst)')}</option></select></div>`;}}
    h+=n.kids.map(oNodeHTML).join('');
    h+=n.vac.map(v=>`<div class="sub warn" style="padding:2px 0">⚠ ${TX('Baja','Loss','Verlust')}: ${oClsTxt(v.cls)}${v.key&&MECHS[v.key]&&v.t==='m'?' ('+esc(MECHS[v.key].n)+')':''}</div>`).join('');
    const rows=n.u.map(r=>oRow(r,n)).join('');
    h+=rows?`<div style="margin-top:6px">${rows}</div>`:(n.kids.length?'':`<div class="sub">${TX('Sin unidades asignadas.','No units assigned.','Keine Einheiten zugewiesen.')}</div>`);
    if(addOpts)h+=`<label class="l">${TX('Añadir desde la reserva','Add from reserve','Aus Reserve hinzufügen')} <select data-act="oradu" data-chg="1" data-id="${n.id}"><option value="">—</option>${addOpts}</select></label>`;
  }
  return h+'</div>';
}
function orgView(){
  oSync();if(!S.org.col2){S.org.open={};S.org.col2=1;}const root=oVirt(),s=oStats(root),fr=['m','s','a'].map(t=>oFree(t).length),n0=S.warriors.length+(S.aero||[]).length;
  const tot=oStats({id:0,lv:4,kids:S.org.roots,u:[],vac:[]});
  const selN=S.org.sel?oNodeById(S.org.sel):null;
  let h=`<h3 class="bayh">${TX('Organización','Organisation','Organisation')} <small>${oSum(tot)}${tot.vac?` · ${tot.vac} ${TX('bajas','losses','Verluste')}`:''}</small></h3>
  <p class="sub">${TX('Agrupa tu fuerza en lanzas, compañías, batallones y regimientos. Cada grupo lleva sus propios mechs, vehículos, infantería y cazas; las bajas quedan como vacantes y se cubren con material equivalente (mismo peso/tipo).','Group your force into lances, companies, battalions and regiments. Each group has its own mechs, vehicles, infantry and fighters; losses become vacancies filled with equivalent equipment (same weight/type).','Gliedere deine Truppe in Lanzen, Kompanien, Bataillone und Regimenter. Jede Gruppe hat eigene Mechs, Fahrzeuge, Infanterie und Jäger; Verluste werden mit gleichwertigem Material ersetzt.')}</p>
  <div class="btns"><button class="btn pri" data-act="orauto">${TX('Auto-organizar toda la fuerza','Auto-organise whole force','Gesamte Truppe automatisch gliedern')}</button><button class="btn ${s.xp?'pri':''}" data-act="ortrain" data-id="0">${TX('Subir de nivel a todos','Level up everyone','Alle aufstufen')}${s.xp?' ('+s.xp+')':''}</button><button class="btn" data-act="orpil" data-id="0">${TX('Auto-asignar pilotos','Auto-assign pilots','Piloten automatisch zuweisen')}</button><button class="btn" data-act="orpil" data-id="0" data-o="1">${TX('Optimizar pilotos','Optimise pilots','Piloten optimieren')}</button><button class="btn" data-act="orrep" data-id="0" ${tot.vac?'':'disabled'}>${TX('Reponer todas las bajas','Replace all losses','Alle Verluste ersetzen')}</button><button class="btn" data-act="orrep" data-id="0" data-buy="1" ${tot.vac?'':'disabled'}>${TX('Reponer comprando','Replace by buying','Durch Kauf ersetzen')}</button></div>
  <div class="btns"><button class="btn sm" data-act="orfold" data-v="0">${TX('Colapsar todo','Collapse all','Alles einklappen')}</button><button class="btn sm" data-act="orfold" data-v="1">${TX('Expandir un nivel','Expand one level','Eine Ebene öffnen')}</button></div>
  <div class="btns">${[0,1,2,3].map(l=>`<button class="btn sm" data-act="orroot" data-lv="${l}">+ ${oLvN()[l]}</button>`).join('')}</div>
  ${selN?`<div class="sub">${TX('Fuerza de despliegue','Deployment force','Einsatztruppe')}: <b>${esc(selN.name)}</b> <button class="btn sm" data-act="orsel" data-id="${selN.id}">${TX('Quitar','Clear','Entfernen')}</button></div>`:''}
  ${S.org.roots.map(oNodeHTML).join('')||`<div class="card sub">${TX('Aún no hay grupos. Pulsa «Auto-organizar» o crea uno.','No groups yet. Press “Auto-organise” or create one.','Noch keine Gruppen. «Automatisch gliedern» drücken oder eine anlegen.')}</div>`}`;
  if(fr[0]+fr[1]+fr[2]){
    const rows=[...oFree('m').map(o=>oRow(oRef('m',o),null)),...oFree('s').map(o=>oRow(oRef('s',o),null)),...oFree('a').map(o=>oRow(oRef('a',o),null))];
    h+=`<div class="card"><div class="rowh"><b>${TX('Reserva sin asignar','Unassigned reserve','Nicht zugewiesene Reserve')}</b><span class="sub">${fr[0]} mechs · ${fr[1]} ${TX('apoyo','support','Unterstützung')} · ${fr[2]} ${TX('cazas','fighters','Jäger')}</span></div><div>${rows.slice(0,60).join('')}${rows.length>60?`<div class="sub">… +${rows.length-60}</div>`:''}</div></div>`;
  }
  return h;
}
{const _vu=viewUnit;viewUnit=function(){const h=_vu.apply(this,arguments),i=h.indexOf('<div id="un-mech">');return i<0?h:h.slice(0,i)+`<div id="un-org">${orgView()}</div>`+h.slice(i);};}
/* ---- acciones ---- */
const oDone=()=>{save();hubView();};
Object.assign(ACT,{
  orauto(){oSync();if(oAssigned().size){modal(`<h3>${TX('Auto-organizar','Auto-organise','Automatisch gliedern')}</h3><p>${TX('Se rehará toda la estructura con tu fuerza actual (los mechs más pesados en las primeras lanzas). Las asignaciones actuales se perderán.','The whole structure will be rebuilt from your current force (heaviest mechs in the first lances). Current assignments will be lost.','Die gesamte Struktur wird neu aufgebaut. Aktuelle Zuweisungen gehen verloren.')}</p><div class="btns"><button class="btn pri" data-act="orauto2">${TX('Rehacer','Rebuild','Neu aufbauen')}</button><button class="btn" data-act="close">${TX('Cancelar','Cancel','Abbrechen')}</button></div>`,false,true);}else ACT.orauto2();},
  orauto2(){closeModal();oBuild();oDone();},
  orfold(d){oInit();S.org.open={};if(d.v==='1')S.org.roots.forEach(n=>S.org.open[n.id]=1);oDone();},
  ortog(d){oInit();const id=+d.id;S.org.open[id]=S.org.open[id]?0:1;oDone();},
  orname(d,el){const n=oNodeById(d.id);if(n&&n.id){n.name=String(el.value||'').trim().slice(0,40)||n.name;save();}},
  orroot(d){oInit();const lv=+d.lv,c=S.org.roots.filter(n=>n.lv===lv).length+1;const n=oNode(lv,lv===1?`${oLvN()[1]} ${NATO[(c-1)%20]}`:lv===0?`${oLvN()[0]} ${c}`:`${c}.º ${oLvN()[lv]}`);S.org.roots.push(n);S.org.built=1;S.org.open[n.id]=1;oDone();},
  oradd(d){const p=oNodeById(d.id);if(!p||!p.id||p.lv<1)return;const lv=p.lv-1,c=p.kids.length+1;const n=oNode(lv,`${p.name} · ${oLvN()[lv]} ${c}`);p.kids.push(n);S.org.open[p.id]=1;S.org.open[n.id]=1;oDone();},
  ordel(d){const n=oNodeById(d.id);if(!n||!n.id)return;const L=oParentList(n);if(L)L.splice(L.indexOf(n),1);if(S.org.sel===n.id)S.org.sel=null;oDone();},
  orsel(d){oInit();S.org.sel=S.org.sel===+d.id?null:+d.id;if(S.org.sel){const x=oDeploySets(oNodeById(S.org.sel));jlog(`${oNodeById(S.org.sel).name}: ${x.mechs.length} mechs${x.extra?` (+${x.extra} de relevo)`:''} y ${x.sup.length} de apoyo para desplegar.`);}oDone();},
  ormove(d,el){oSync();const t=d.t,id=+d.id,o=oObj(t,id);if(!o)return;oUnref(t,id);if(el.value){const n=oNodeById(el.value);if(n&&n.id)n.u.push(oRef(t,o));}oDone();},
  oradu(d,el){oSync();if(!el.value)return;const [t,id]=el.value.split(':'),o=oObj(t,+id),n=oNodeById(d.id);if(!o||!n||!n.id)return;oUnref(t,+id);n.u.push(oRef(t,o));oDone();},
  orup(d){oSync();const p=d.k==='w'?S.warriors.find(w=>w.id==d.id):((S.aero||[]).find(a=>a.id==d.id)||{}).pil;if(!p)return;oTrain(p);oDone();},
  ortrain(d){oSync();const n=oNodeById(d.id);if(!n)return;const r=oTrainNode(n);jlog(r.steps?`Entrenamiento: ${r.steps} mejora(s) en ${r.pilots} piloto(s) (${r.xp} XP).`:'Entrenamiento: nadie tiene experiencia suficiente.');if(!r.steps)return toast('Nadie tiene experiencia suficiente para subir de nivel.');save();hubView();toast(`${r.steps} ${TX('mejora(s) de pilotaje/artillería en','upgrade(s) of piloting/gunnery for','Verbesserung(en) bei')} ${r.pilots} ${TX('piloto(s)','pilot(s)','Pilot(en)')} · ${r.xp} XP.`);},
  orpil(d){oSync();const n=oNodeById(d.id);if(!n)return;const r=oAssign(n,!!d.o);save();hubView();toast(`${r.m+r.a} ${TX('asignación(es) de piloto','pilot assignment(s)','Pilotenzuweisung(en)')}${r.left?` · ${r.left} ${TX('unidades siguen sin piloto (contrata más)','units still without a pilot (hire more)','Einheiten weiterhin ohne Pilot')}`:''}.`);},
  orrep(d){oSync();const n=oNodeById(d.id);if(!n)return;const r=oReplace(n,!!d.buy);save();hubView();toast(`${r.res} ${TX('repuestas de la reserva','replaced from reserve','aus der Reserve ersetzt')}${r.buy?` · ${r.buy} ${TX('compradas','bought','gekauft')} (${fmt(r.cost)} C)`:''}${r.miss?` · ${r.miss} ${TX('sin equivalente disponible','without an equivalent','ohne Gegenstück')}`:''}.`);}
});
/* selector de grupo dentro del propio despliegue */
{const _dm=deployModal;deployModal=function(){const r=_dm.apply(this,arguments);
  try{oSync();const L=oFlat();if(!L.length)return r;const m=document.querySelector('#mroot .modal');if(!m)return r;
    const cur=S.org.sel,opts=`<option value="">— ${TX('Elegir a mano','Pick manually','Manuell wählen')} —</option>`+L.map(({n})=>{const s=oStats(n);return `<option value="${n.id}" ${n.id===cur?'selected':''}>${'· '.repeat(3-n.lv)}${esc(n.name)} (${oLvN()[n.lv]} · ${s.m} mechs)</option>`;}).join('');
    const box=document.createElement('label');box.className='l';box.innerHTML=`${TX('Desplegar mi lanza / grupo','Deploy my lance / group','Meine Lanze / Gruppe einsetzen')} <select data-act="ordepsel" data-chg="1">${opts}</select>`;
    const h=m.querySelector('.sub')||m.querySelector('h3');if(h)h.insertAdjacentElement('afterend',box);}catch(e){}
  return r;};}
ACT.ordepsel=function(d,el){oInit();S.org.sel=el.value?+el.value:null;
  if(document.querySelector('#mroot [data-act="aergo"]')&&typeof AQ!=='undefined'&&AQ){if(S.org.sel){const x=oDeploySets(oNodeById(S.org.sel));if(x.air.length)AQ.ids=x.air.slice(0,4);}save();return aeroSquadModal();}
  if(S.org.sel){const x=oDeploySets(oNodeById(S.org.sel));if(x.mechs.length){window.DEP=new Set(x.mechs);window.DEPS=new Set(x.sup);}window.DEPA=new Set(x.air.slice(0,AIRMAX));}save();deployModal();};
/* misiones aéreas: el escuadrón sale del grupo elegido */
{const _asm=aeroSquadModal;aeroSquadModal=function(){const r=_asm.apply(this,arguments);
  try{oSync();const L=oFlat();const m=document.querySelector('#mroot .modal');if(!L.length||!m)return r;
    const opts=`<option value="">— ${TX('Elegir a mano','Pick manually','Manuell wählen')} —</option>`+L.filter(({n})=>oStats(n).a>0).map(({n})=>`<option value="${n.id}" ${n.id===S.org.sel?'selected':''}>${'· '.repeat(3-n.lv)}${esc(n.name)} (${oLvN()[n.lv]} · ${oStats(n).a} ${TX('cazas','fighters','Jäger')})</option>`).join('');
    const box=document.createElement('label');box.className='l';box.innerHTML=`${TX('Escuadrón de mi grupo','Squadron from my group','Staffel meiner Gruppe')} <select data-act="ordepsel" data-chg="1">${opts}</select>`;
    const h=m.querySelector('.sub')||m.querySelector('h3');if(h)h.insertAdjacentElement('afterend',box);}catch(e){}
  return r;};}
{const _ac=ACT.aeracc;ACT.aeracc=function(d){const r=_ac.apply(this,arguments);
  try{if(S.org&&S.org.sel&&AQ){const n=oNodeById(S.org.sel);if(n){const x=oDeploySets(n);if(x.air.length){AQ.ids=x.air.slice(0,4);aeroSquadModal();}}}}catch(e){}return r;};}

/* ---- las lanzas de la campaña planetaria salen de la organización general ----
   cada nodo de nivel «lanza» es una lanza; su estado (comandante, modo, órdenes, posición) vive en n.lc */
const OLC=new WeakMap();
function oMigrate(){
  oInit();if(S.org.built||S.org.roots.length)return;
  if(S.lances&&S.lances.length){   // partida antigua con lanzas propias: se conservan como grupos de la organización
    const ids={m:new Set(S.mechs.map(m=>m.id))};
    for(const l of S.lances){const n={id:l.id,lv:0,name:l.n,kids:[],u:[],vac:[],lc:{cmd:l.cmd||null,mode:l.mode||'auto',order:l.order||{t:'hold'},at:l.at||null,prev:l.prev||null}};
      for(const id of l.mechs||[]){const m=S.mechs.find(x=>x.id===id);if(m)n.u.push(oRef('m',m));}S.org.roots.push(n);}
    S.org.built=1;return;}
  if(S.mechs.length||S.sup&&S.sup.length||S.aero&&S.aero.length)oBuild();
}
lcGet=function(){
  oSync();oMigrate();const L=[];
  oWalk(S.org.roots,n=>{if(n.lv!==0)return;n.lc=n.lc||{cmd:null,mode:'auto',order:{t:'hold'},at:null,prev:null};
    let p=OLC.get(n);if(!p){p=new Proxy(n,{get(t,k){
      if(k==='id')return t.id;if(k==='n')return t.name;
      if(k==='mechs')return t.u.filter(r=>r.t==='m'&&oObj('m',r.id)).map(r=>r.id);
      if(k==='cmd'){const ps=t.u.filter(r=>r.t==='m').map(r=>(oObj('m',r.id)||{}).pilot).filter(Boolean);if(!ps.includes(t.lc.cmd))t.lc.cmd=ps.length?ps.slice().sort((a,b)=>pScore(b)-pScore(a))[0]:null;return t.lc.cmd;}
      return t.lc[k];},
      set(t,k,v){if(k==='mechs'||k==='id'||k==='n')return true;t.lc[k]=v;return true;}});OLC.set(n,p);}
    L.push(p);});
  return L;
};
ACT.lances=function(){TAB='un';hubView();const e=document.getElementById('un-org');if(e)e.scrollIntoView({behavior:'smooth',block:'start'});};
ACT.lccmd=function(d,el){const l=lcGet().find(x=>x.id==d.id);if(l&&el.value)l.cmd=+el.value;save();};
