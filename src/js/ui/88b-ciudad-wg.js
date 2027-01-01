/* ====== CIUDAD WORLDGEN EN EL JUEGO (Pulido 74) ======
   «Salir a la ciudad» abre, si está disponible, la ciudad realista de BattleTech WorldGen dentro de un iframe (BT_CITY_HTML, ver tools/build.js).
   El juego sigue siendo la autoridad: le manda las marcas (lugares de interés, hitos, trabajos locales, encargos y el lugar del encargo aceptado),
   WorldGen las coloca en edificios reales (worldgen/src/sites.js) y devuelve «activar X». Aquí se traduce a las MISMAS funciones de la ciudad clásica
   (cfUse: escenas de lugar, modales de trabajo y de encargo...). Si no hay WebGL/modelos/WorldGen o el jugador lo prefiere, se usa la ciudad clásica.
   Protocolo: worldgen/src/cityProtocol.js. Preferencia: localStorage bt_wgcity = '0' (clásica). */
const WG={on:false,box:null,fr:null,url:null,paused:false,tick:0,poll:0,slot:-1,tod:'',ready:false,hud:null};
const WG_FAC={FS:'davion',FC:'davion',LA:'steiner',LC:'steiner',DC:'kurita',CC:'liao',ST:'liao',FWL:'marik'};
const WG_ALL=['davion','liao','kurita','steiner','marik'];
const wgPref=()=>{try{return localStorage.getItem('bt_wgcity');}catch(e){return null;}};
function wgOk(){
  try{if(typeof BT_CITY_HTML!=='string'||BT_CITY_HTML.length<1e5)return false;if(wgPref()==='0')return false;if(typeof mdOff==='function'&&mdOff())return false;
    const cv=document.createElement('canvas');return !!(cv.getContext('webgl2')||cv.getContext('webgl'));}catch(e){return false;}
}
/* ¿hay ciudad realista disponible (aunque el jugador la haya desactivado)? */
function wgCan(){const v=wgPref();try{localStorage.removeItem('bt_wgcity');}catch(e){}const ok=wgOk();try{if(v!==null)localStorage.setItem('bt_wgcity',v);}catch(e){}return ok;}
function wgFaction(){
  const st=(S.site&&S.site.sys===S.loc)?S.site:null;if(st&&WG_ALL.indexOf(st.faction)>=0)return st.faction; /* la ciudad elegida en órbita hereda la facción de su planeta */
  const cap=(typeof CAPS!=='undefined')&&CAPS[S.loc];if(cap&&WG_FAC[cap.th])return WG_FAC[cap.th];
  let o=null;try{o=OWN(S.loc);}catch(e){}return WG_FAC[o]||WG_ALL[cfPlaceSeed('f'+S.loc)%WG_ALL.length];
}
const wgSite=()=>(S.site&&S.site.sys===S.loc)?S.site:null; /* Pulido 94: sitio elegido en órbita (88c-orbita-wg.js) */
const wgSeed=()=>{const t=wgSite();return t&&t.seed>0?t.seed:1+cfPlaceSeed('wg'+S.loc)%2000000000;};
const wgSize=()=>{const t=wgSite();return t&&['small','medium','large'].includes(t.size)?t.size:'small';};
const wgTod=t=>{const h=6+t/60;return h<11?'morning':h<17?'noon':h<20?'sunset':'night';};
const wgName=n=>typeof n==='string'?n:LT(n);
/* marcas que el juego ofrece ahora en esta ciudad (mismas fuentes que cfBuildMarks) */
function wgMarks(){
  const o=S.out,slot=cfSlotOf(o.t||0),acc=typeof cfcAcc==='function'?cfcAcc():null,cap=(typeof CAPS!=='undefined'&&CAPS[S.loc])||{lm:[]};
  return {
    poi:poisHere().map(p=>({id:p.id,name:wgName(p.n),ic:p.ic,open:p.s.includes(slot)})),
    lm:(cap.lm||[]).map(l=>({id:l.id,name:wgName(l.n),ic:l.ic,open:effRep()>=l.rep})),
    jobs:(typeof jobsEnsure==='function'?jobsEnsure():[]).map(j=>({id:j.id,k:j.k,name:JK[j.k].n})),
    encs:(typeof encOffers==='function'?encOffers():[]).filter(e=>!acc||e.id!==acc.id).map(e=>({id:e.id,op:e.op,name:LT(encOp(e.op).n)})),
    esites:acc?[{id:acc.id,op:acc.op,name:((typeof CFC_SITE!=='undefined'&&CFC_SITE[acc.op])||['','Lugar del encargo'])[1]+' · '+LT(encOp(acc.op).n)}]:[]};
}
function wgSend(m){try{WG.fr&&WG.fr.contentWindow&&WG.fr.contentWindow.postMessage(m,'*');}catch(e){}}
function wgStart(){
  if(!S||!S.out||!wgOk())return false;if(WG.on)return true;const o=S.out;
  if(o.t==null)o.t=(o.slot||0)*360;o.slot=cfSlotOf(o.t);
  try{WG.url=URL.createObjectURL(new Blob([BT_CITY_HTML],{type:'text/html'}));}catch(e){return false;}
  const box=document.createElement('div');box.id='wgbox';box.className='cf';box.style.display='block';
  box.innerHTML=`<iframe id="wgfr" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000" allow="fullscreen"></iframe>
    <div id="wgtop" style="position:absolute;left:10px;top:10px;background:rgba(10,14,20,.78);border:1px solid #2a3442;border-radius:6px;padding:6px 10px;font:600 13px system-ui,sans-serif;color:#fff;pointer-events:none"></div>
    <button class="btn sm" data-act="wgclassic" style="position:absolute;right:10px;top:48px;z-index:2">${TX('Ciudad clásica','Classic city','Klassische Stadt')}</button>`;
  document.body.appendChild(box);WG.box=box;WG.fr=box.querySelector('#wgfr');WG.hud=box.querySelector('#wgtop');WG.on=true;WG.ready=false;WG.paused=false;WG.slot=o.slot;WG.tod=wgTod(o.t);
  WG.fr.src=WG.url;WG.tick=setInterval(wgTick,1000);WG.poll=setInterval(wgPoll,400);wgHud();return true;
}
function wgStop(){
  if(!WG.on)return;WG.on=false;clearInterval(WG.tick);clearInterval(WG.poll);WG.tick=WG.poll=0;
  try{if(WG.fr&&WG.fr.contentWindow)WG.fr.contentWindow.document.exitPointerLock&&WG.fr.contentWindow.document.exitPointerLock();}catch(e){}
  if(WG.box)WG.box.remove();WG.box=WG.fr=WG.hud=null;if(WG.url){try{URL.revokeObjectURL(WG.url);}catch(e){}WG.url=null;}
}
function wgHud(){if(!WG.hud||!S.out)return;const o=S.out;WG.hud.innerHTML=`${TX('Día','Day','Tag')} ${S.day} · <b>${cfHM(o.t||0)}</b> · ${CFSLOT[cfSlotOf(o.t||0)]} · ${fmt(S.cb)} C`;}
/* reloj del juego: igual que la ciudad clásica (1 minuto de juego por segundo); se detiene con cualquier modal/escena */
function wgTick(){
  if(!WG.on||!S.out||WG.paused||cfBusy())return;const o=S.out;o.t=(o.t||0)+1;const sl=cfSlotOf(o.t);
  if(sl!==o.slot){o.slot=sl;WG.slot=sl;wgSend({bt:'marks',marks:wgMarks()});}
  const td=wgTod(o.t);if(td!==WG.tod){WG.tod=td;wgSend({bt:'tod',key:td});}
  if(o.t>=CFEND){o.live=false;o.slot=3;save();wgStop();modal(`<h2>${TX('Anochece','Nightfall','Es wird Nacht')}</h2><p>${TX('Medianoche en el distrito: vuelves a la nave a descansar.','Midnight in the district: you head back to the ship to rest.','Mitternacht im Distrikt: Du gehst zurück zum Schiff.')}</p><div class="btns last"><button class="btn pri" data-act="cityx">${TX('Volver a la nave','Back to the ship','Zurück zum Schiff')}</button></div>`);return;}
  wgHud();
}
/* cuando se cierra el modal o la escena que abrió una marca, la ciudad sigue (con las marcas al día: trabajos nuevos, contrato aceptado...) */
function wgPoll(){if(!WG.on||!WG.paused||cfBusy())return;WG.paused=false;wgSend({bt:'marks',marks:wgMarks()});wgSend({bt:'pause',on:false});wgHud();}
/* la ciudad avisa de que el jugador usa una marca: se traduce a la lógica de siempre (cfUse) con una marca equivalente */
function wgUse(kind,id){
  const o=S.out;if(!o||!o.live)return;id=String(id);let m=null;const slot=cfSlotOf(o.t||0),cap=(typeof CAPS!=='undefined'&&CAPS[S.loc])||{lm:[]};
  if(kind==='poi'){const p=POIS.find(q=>q.id===id);if(!p)return;m={kind:'poi',id,p,open:p.s.includes(slot),name:wgName(p.n),ic:p.ic};}
  else if(kind==='lm'){const l=(cap.lm||[]).find(q=>q.id===id);if(!l)return;m={kind:'lm',id,cell:{id,lm:l},name:wgName(l.n),ic:l.ic,open:true};}
  else if(kind==='job'){const j=(typeof jobsEnsure==='function'?jobsEnsure():[]).find(q=>String(q.id)===id);if(!j)return;m={kind:'job',id,job:j,name:JK[j.k].n,open:true};}
  else if(kind==='enc'){const e=(typeof encOffers==='function'?encOffers():[]).find(q=>String(q.id)===id);if(!e)return;m={kind:'enc',id,enc:e,name:LT(encOp(e.op).n),open:true};}
  else if(kind==='esite'){const e=typeof cfcAcc==='function'?cfcAcc():null;if(!e||String(e.id)!==id)return;o.t=(o.t||0)+20;save();wgStop();ACT.encgo({id:e.id});return;}
  else return;
  /* la lógica de cfUse trabaja con CF.near: se monta un estado mínimo y se restaura */
  const sv={on:CF.on,menu:CF.menu,car:CF.car,near:CF.near,marks:CF.marks};CF.on=true;CF.menu=false;CF.car=null;CF.near=m;CF.marks=[];
  try{cfUse();}catch(e){console.warn('wgUse',e);}finally{CF.on=sv.on;CF.menu=sv.menu;CF.car=sv.car;CF.near=sv.near;CF.marks=sv.marks;}
  wgHud();
}
window.addEventListener('message',e=>{
  const d=e.data;if(!WG.on||!WG.fr||e.source!==WG.fr.contentWindow||!d||d.src!=='btcity')return;
  if(d.bt==='hijack'){if(d.ok&&typeof obAddVeh==='function')obAddVeh('car','robado');return;}
  if(d.bt==='ready'){WG.ready=true;wgSend({bt:'init',seed:wgSeed(),faction:wgFaction(),tod:WG.tod,size:wgSize(),marks:wgMarks()});}
  else if(d.bt==='activate'){WG.paused=true;try{wgUse(String(d.kind),String(d.id));}catch(x){console.warn(x);}}
  else if(d.bt==='slept'){const pr=Math.max(0,Math.min(+d.price||0,S.cb|0));if(pr){S.cb-=pr;save();}WG.tod=String(d.to||WG.tod);try{toast(String(d.name||'Alojamiento')+(pr?' · '+fmt(pr)+' C':' · gratis'));}catch(x){}}
  else if(d.bt==='leave'){wgStop();ACT.cityx();}
  else if(d.bt==='error'){console.warn('ciudad WorldGen:',d.msg);wgStop();try{localStorage.setItem('bt_wgcity','0');}catch(x){}cfStart();}
});
/* integración: «Salir a la ciudad» usa WorldGen si se puede; cfStop (que llaman trabajos y encargos al aceptar) cierra también esta ciudad */
{const _cw=cityMap;cityMap=function(){if(wgStart())return;_cw.apply(this,arguments);};}
{const _cs=cfStop;cfStop=function(){wgStop();return _cs.apply(this,arguments);};}
Object.assign(ACT,{wgnew(){try{localStorage.removeItem('bt_wgcity');}catch(e){}cfStop();if(!wgStart())cfStart();},wgclassic(){wgStop();try{localStorage.setItem('bt_wgcity','0');}catch(e){}cfStart()||cityMap();}});
