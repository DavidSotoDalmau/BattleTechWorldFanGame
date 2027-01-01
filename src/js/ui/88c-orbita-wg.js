/* ====== ÓRBITA WORLDGEN EN EL JUEGO (Pulido 94) ======
   Al llegar a un sistema nuevo (botón «Continuar» del diario de viaje) se abre, si está disponible, la órbita de BattleTech WorldGen en un iframe
   (BT_ORBIT_HTML, ver tools/build.js): animación del salto al hiperespacio, aparición en órbita del planeta del sistema (facción = la del mapa estelar,
   semilla = el propio sistema), elección del sitio de aterrizaje y descenso de la DropShip. Al aterrizar devuelve el sitio (tamaño de ciudad según su
   categoría) y queda en S.site; «Salir a la ciudad» (88b-ciudad-wg.js) genera la ciudad con ese tamaño, semilla y facción.
   Sin WebGL/móvil/fichero, o con localStorage bt_orbita='0', el juego sigue como antes. Protocolo: worldgen/src/orbitProtocol.js. */
const OB={on:false,box:null,fr:null,url:null,cb:null,jump:false,travel:false};
const obPref=()=>{try{return localStorage.getItem('bt_orbita');}catch(e){return null;}};
function obOk(){
  try{if(typeof BT_ORBIT_HTML!=='string'||BT_ORBIT_HTML.length<1e5)return false;if(obPref()==='0')return false;if(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent||''))return false;
    if(typeof wgPref==='function'&&wgPref()==='0')return false;if(typeof mdOff==='function'&&mdOff())return false;
    const cv=document.createElement('canvas');return !!(cv.getContext('webgl2')||cv.getContext('webgl'));}catch(e){return false;}
}
const obHasSite=()=>!!(S.site&&S.site.sys===S.loc);
function obSend(m){try{OB.fr&&OB.fr.contentWindow&&OB.fr.contentWindow.postMessage(m,'*');}catch(e){}}
function obStop(){
  if(!OB.on)return;OB.on=false;if(OB.box)OB.box.remove();OB.box=OB.fr=null;if(OB.url){try{URL.revokeObjectURL(OB.url);}catch(e){}OB.url=null;}
}
/* abre la órbita del sistema actual; cb se llama (sin argumentos) cuando el jugador ha aterrizado */
function obStart(jump,cb,travel){
  if(OB.on||!S||!SYS[S.loc]||!obOk())return false;
  try{OB.url=URL.createObjectURL(new Blob([BT_ORBIT_HTML],{type:'text/html'}));}catch(e){return false;}
  const box=document.createElement('div');box.id='obbox';box.className='cf';box.style.display='block';box.style.zIndex=60;
  box.innerHTML='<iframe id="obfr" style="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000" allow="fullscreen"></iframe>';
  document.body.appendChild(box);OB.box=box;OB.fr=box.querySelector('#obfr');OB.on=true;OB.cb=cb||null;OB.jump=!!jump;OB.travel=!!travel;OB.fr.src=OB.url;return true;
}
window.addEventListener('message',e=>{
  const d=e.data;if(!OB.on||!OB.fr||e.source!==OB.fr.contentWindow||!d||d.src!=='btorbit')return;
  if(d.bt==='hello'){let h='atardecer';try{h=wgTod(S.out&&S.out.t||0)==='night'?'noche':'atardecer';}catch(x){}
    if(OB.travel&&obHasSite())obSend({bt:'travel',sys:S.loc,name:SYS[S.loc].n,faction:wgFaction(),hour:h,from:S.site.id,vehicles:obVehicles(),funds:Math.max(0,S.cb|0)});
    else obSend({bt:'init',sys:S.loc,name:SYS[S.loc].n,faction:wgFaction(),jump:OB.jump,hour:h});}
  else if(d.bt==='landed'&&d.site){const s=d.site;
    S.site={sys:S.loc,id:+s.id||0,name:String(s.name||'').slice(0,60),size:['small','medium','large'].includes(s.size)?s.size:'small',seed:Math.max(1,Math.floor(+s.seed)||1),faction:String(s.faction||''),cat:+s.cat||0,catLabel:String(s.catLabel||'')};save();
    const cb=OB.cb;OB.cb=null;obStop();
    if(cb)cb();else{try{hubView();toast(TX('Aterrizaje en ','Landed at ','Gelandet in ')+S.site.name+' · '+S.site.catLabel);}catch(x){}}}
  else if(d.bt==='arrived'&&d.site&&OB.travel){obArrived(d);}
  else if(d.bt==='leave'){OB.cb=null;obStop();}
  else if(d.bt==='error'){console.warn('órbita WorldGen:',d.msg);OB.cb=null;obStop();try{localStorage.setItem('bt_orbita','0');}catch(x){}}
});
/* llegada a un sistema nuevo: tras el diario de viaje, salto y órbita */
{const _rt=ACT.rtrip;ACT.rtrip=function(){_rt.apply(this,arguments);try{if(S&&!obHasSite()&&!S.out?.live)obStart(true);}catch(e){console.warn('órbita',e);}};}
/* «Salir a la ciudad» sin sitio elegido en este sistema: primero la órbita (sin animación de salto), después la ciudad */
{const _c=ACT.city;ACT.city=function(){if(S&&S.warriors&&S.warriors.length&&!(S.out&&S.out.live)&&S.cityDay!==S.day&&!obHasSite()&&obOk()){const self=this,args=arguments;if(obStart(false,()=>_c.apply(self,args)))return;}return _c.apply(this,arguments);};}
Object.assign(ACT,{orbita(){if(!obStart(false))try{toast(TX('La órbita no está disponible aquí.','Orbit view is not available here.','Orbitansicht hier nicht verfügbar.'));}catch(e){}}});

/* ---------- viajes por el planeta (Pulido 95) ----------
   S.vehs = [{type:'car'|'boat'|'vtol', src:'robado'|'comprado'}]; el mech sale de S.mechs. La órbita devuelve {bt:'arrived', site, mode, src, cost, days}. */
const OB_MODE={walk:['a pie','on foot','zu Fuß'],mech:['en mech','by mech','per Mech'],car:['en coche','by car','per Auto'],boat:['en barco','by boat','per Boot'],vtol:['en VTOL','by VTOL','per VTOL']};
function obVehicles(){const v=(S.vehs||[]).filter(x=>x&&['car','boat','vtol'].includes(x.type)).map(x=>({type:x.type,src:x.src||''}));if(S.mechs&&S.mechs.length)v.push({type:'mech',src:'propio'});return v;}
function obAddVeh(type,src){if(!S)return;S.vehs=S.vehs||[];if(S.vehs.length>=20)return;S.vehs.push({type,src});save();try{toast(TX('Vehículo '+(src==='robado'?'robado':'comprado')+': ahora es tuyo ('+({car:'coche',boat:'barco',vtol:'VTOL'})[type]+')','Vehicle '+(src==='robado'?'stolen':'bought')+': it is yours now','Fahrzeug '+(src==='robado'?'gestohlen':'gekauft')+': jetzt gehört es dir'));}catch(e){}}
const obTravelOk=()=>!!(S&&S.site&&S.site.sys===S.loc&&obOk()&&!(S.out&&S.out.live)&&!(typeof gduOn==='function'&&gduOn()));
function obArrived(d){
  const s=d.site,mode=OB_MODE[d.mode]?d.mode:'walk',cost=Math.max(0,Math.floor(+d.cost)||0),days=Math.max(1,Math.min(30,Math.floor(+d.days)||1)),src=String(d.pay||'');
  const okCost=cost===0||(src!=='own'&&S.cb>=cost);if(!okCost){obStop();try{toast(TX('No tienes fondos para ese viaje.','Not enough funds for that trip.','Nicht genug Geld für diese Reise.'));}catch(e){}return;}
  S.cb-=cost;if(src==='buy'&&['car','boat','vtol'].includes(mode)){S.vehs=S.vehs||[];S.vehs.push({type:mode,src:'comprado'});}
  const from=S.site?S.site.name:'';S.site={sys:S.loc,id:+s.id||0,name:String(s.name||'').slice(0,60),size:['small','medium','large'].includes(s.size)?s.size:'small',seed:Math.max(1,Math.floor(+s.seed)||1),faction:String(s.faction||''),cat:+s.cat||0,catLabel:String(s.catLabel||'')};
  if(S.out)S.out.live=false;obStop();try{addDays(days);}catch(e){}save();
  try{hubView();const L=OB_MODE[mode];toast(TX('Has llegado a '+S.site.name+' '+L[0]+' ('+days+' d'+(cost?', -'+cost+' C':'')+')','Arrived at '+S.site.name+' '+L[1]+' ('+days+' d'+(cost?', -'+cost+' C':'')+')','Angekommen in '+S.site.name+' '+L[2]+' ('+days+' T'+(cost?', -'+cost+' C':'')+')'));}catch(e){}
}
Object.assign(ACT,{viajar(){if(!obTravelOk())return;obStart(false,null,true);}});
