/* ====== CIUDAD JUGABLE · bucle, entrada, interfaz e integración ====== */
const cfEl=id=>document.getElementById(id);
const cfBusy=()=>!!(document.querySelector('#mroot .modal')||(typeof ES!=='undefined'&&ES.on)||(typeof B!=='undefined'&&B)||(typeof FC!=='undefined'&&FC));
function cfStart(){
  if(!S||!S.out)return false;if(!CW||CW.id!==S.loc)CW={id:S.loc,m:cityGen(S.loc),tok:0};
  const o=S.out;if(!cfInit())return false;
  if(o.t==null)o.t=(o.slot||0)*360;o.slot=cfSlotOf(o.t);
  let box=cfEl('cf');
  if(!box){box=document.createElement('div');box.id='cf';box.className='cf';document.body.appendChild(box);}
  box.innerHTML=`<div class="cf-top"><span id="cft"></span><button class="btn sm" data-act="cfmenu">☰ ${TX('Menú · lugares','Menu · places','Menü · Orte')}</button>${typeof wgCan==='function'&&wgCan()?`<button class="btn" data-act="wgnew">${TX('Ciudad realista 3D','Realistic 3D city','Realistische 3D-Stadt')}</button>`:''}</div>
    <canvas id="cfmm" class="cf-mm" width="200" height="200"></canvas><div class="cf-leg"><i class="g"></i>${TX('abierto','open','offen')} <i class="r"></i>${TX('cerrado','closed','zu')} <i class="j">📄</i>${TX('trabajo','job','Job')} <i class="e">!</i>${TX('contrato','contract','Vertrag')}</div>
    <div class="cf-wp" id="cfwp"></div><div class="cf-pr" id="cfpr" data-act="cfuse"></div><div class="cf-hint" id="cfh">${TX('WASD mover · ratón mirar · clic disparar · R recargar · Mayús correr · E interactuar / coche · Esc menú','WASD move · mouse look · click shoot · R reload · Shift run · E interact / car · Esc menu','WASD · Maus · Klick schießen · R nachladen · Umschalt rennen · E benutzen · Esc Menü')}</div>
    <div class="cf-menu" id="cfmenu" style="display:none"></div><div class="cf-msg" id="cfmsg"></div>
    <div class="cf-dp" id="cfdp"><button data-k="up">▲</button><button data-k="left">◀</button><button data-k="down">▼</button><button data-k="right">▶</button><button data-k="e" class="e">E</button><button data-k="f" class="f">🔫</button></div>`;
  box.insertBefore(CF.cv,box.firstChild);CF.box=box;box.style.display='block';
  if(CF.key!==CW.m){cfBuildWorld();cfSpawnPeds();CF.fresh=true;}
  cfBuildMarks();if(CF.fresh||!CFA.cars.length||CFA.cars[0].g.parent!==CF.root)cfaInit();
  if(CF.fresh||CF.sys!==S.loc){const m=CW.m,st=m.nodes[m.start],pt=m.nodes[m.hub.ni!=null?m.hub.ni:m.start];CF.px=st.wx*CFK;CF.pz=st.wz*CFK;const dx=pt.wx*CFK-CF.px,dz=pt.wz*CFK-CF.pz;CF.yaw=(Math.abs(dx)+Math.abs(dz)>1)?Math.atan2(dx,-dz):0;CF.pitch=-.03;CF.fresh=false;CF.sys=S.loc;CF.wp=null;}
  CF.on=true;CF.keys={};CF.near=null;CF.clk=performance.now();cfBind();cfSky();cfRefreshMarks();
  document.addEventListener('keydown',cfKd);document.addEventListener('keyup',cfKu);document.addEventListener('mousemove',cfMm);document.addEventListener('pointerlockchange',cfPl);document.addEventListener('pointerlockerror',cfPe);
  if(!CF.raf)CF.raf=requestAnimationFrame(cfLoop);
  const tch=('ontouchstart' in window||navigator.maxTouchPoints>0);cfEl('cfdp').classList.toggle('on',tch);
  cfEl('cfdp').querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=v=>ev=>{ev.preventDefault();if(k==='e'){if(v)cfUse();}else if(k==='f'){CF.mouse=v;if(v)cfaFire();}else CF.keys[k]=v;};b.addEventListener('pointerdown',on(true));b.addEventListener('pointerup',on(false));b.addEventListener('pointerleave',on(false));b.addEventListener('pointercancel',on(false));});
  cfResize();return true;
}
function cfStop(){
  CF.on=false;document.removeEventListener('keydown',cfKd);document.removeEventListener('keyup',cfKu);document.removeEventListener('mousemove',cfMm);document.removeEventListener('pointerlockchange',cfPl);document.removeEventListener('pointerlockerror',cfPe);
  try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(e){}
  const b=cfEl('cf');if(b)b.remove();CF.box=null;if(CF.raf){cancelAnimationFrame(CF.raf);CF.raf=0;}
}
function cfResize(){if(!CF.cv||!CF.box)return;const w=CF.box.clientWidth||window.innerWidth,h=CF.box.clientHeight||window.innerHeight;CF.r.setSize(w,h,false);CF.cv.style.width='100%';CF.cv.style.height='100%';CF.cam.aspect=w/h;CF.cam.updateProjectionMatrix();}
window.addEventListener('resize',()=>{if(CF.on)cfResize();});
function cfBind(){
  if(CF.bound)return;CF.bound=true;const cv=CF.cv;let lx=0,ly=0,dn=false;
  cv.addEventListener('pointerdown',e=>{if(!CF.on||cfBusy()||CF.menu)return;if(CF.locked||CF.nolock){CF.mouse=true;cfaFire();}lx=e.clientX;ly=e.clientY;dn=true;if(e.pointerType==='mouse'&&!CF.locked&&!CF.nolock){try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{CF.nolock=true;});}catch(_){CF.nolock=true;}}});
  cv.addEventListener('pointermove',e=>{if(!dn||CF.locked)return;const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;CF.yaw+=dx*.005;CF.pitch=Math.max(-1,Math.min(.9,CF.pitch-dy*.004));});
  cv.addEventListener('pointerup',()=>{dn=false;CF.mouse=false;});cv.addEventListener('pointercancel',()=>{dn=false;CF.mouse=false;});
}
const cfMm=e=>{if(!CF.on||!CF.locked||cfBusy())return;CF.yaw+=e.movementX*.0024;CF.pitch=Math.max(-1,Math.min(.9,CF.pitch-e.movementY*.0024));};
const cfPl=()=>{CF.locked=document.pointerLockElement===CF.cv;if(!CF.locked&&CF.on&&!cfBusy()&&!CF.menu&&!CF.nolock&&CF.wasLocked)cfMenu(true);CF.wasLocked=CF.locked;};
const cfPe=()=>{CF.nolock=true;};
const cfKm={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'w',W:'w',s:'s',S:'s',a:'a',A:'a',d:'d',D:'d',Shift:'shift'};
function cfKd(e){if(!CF.on||cfBusy())return;const t=e.target;if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName))return;
  const k=cfKm[e.key];if(k){CF.keys[k]=true;e.preventDefault();return;}
  if(e.key==='r'||e.key==='R'){cfaReload();return;}
  if(e.key==='e'||e.key==='E'||e.key==='Enter'){if(!CF.menu){e.preventDefault();cfUse();}return;}
  if(e.key==='Escape'||e.key==='Tab'||e.key==='m'||e.key==='M'){e.preventDefault();cfMenu(!CF.menu);}}
function cfKu(e){const k=cfKm[e.key];if(k)CF.keys[k]=false;}
function cfMsg(t,ms){const e=cfEl('cfmsg');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(cfMsg.t);cfMsg.t=setTimeout(()=>{const q=cfEl('cfmsg');if(q)q.classList.remove('on');},ms||2200);}
/* ---------- menú: lista de lugares con marcador de ruta ---------- */
function cfMenu(on){
  const m=cfEl('cfmenu');if(!m)return;CF.menu=on;if(!on){m.style.display='none';return;}
  try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(e){}
  const dist=o=>Math.round(Math.hypot(o.x-CF.px,o.z-CF.pz)),ord={esite:-1,poi:0,lm:0,job:1,enc:2},L=[...CF.marks].sort((a,b)=>ord[a.kind]-ord[b.kind]||dist(a)-dist(b));
  const row=(o,i)=>{const ic=o.kind==='poi'?`<i class="dot ${o.open?'g':'r'}"></i>`:o.kind==='job'?'<i class="job">📄</i>':o.kind==='enc'?'<i class="enc">!</i>':o.kind==='esite'?'<i class="enc">🎯</i>':'<i class="dot y">★</i>';
    const sub=o.kind==='poi'?(o.open?TX('abierto','open','offen'):TX('cerrado a esta hora','closed now','jetzt zu')):o.kind==='job'?TX('Trabajo local · ','Local job · ','Lokaler Job · ')+fmt(o.job.rew)+' C':o.kind==='esite'?TX('Contrato aceptado · lugar del encargo · ','Accepted contract · job site · ','Angenommen · Einsatzort · ')+fmt(o.enc.rew)+' C':o.kind==='enc'?TX('Contrato de habilidad · ','Skill contract · ','Fähigkeitsvertrag · ')+fmt(o.enc.rew)+' C':o.open?TX('abierto','open','offen'):TX('requiere prestigio','needs standing','Ansehen nötig');
    return `<button class="cf-row${CF.wp===o?' on':''}" data-act="cfwp" data-i="${CF.marks.indexOf(o)}">${ic}<span><b>${esc(o.name)}</b><small>${sub}</small></span><em>${dist(o)} m</em></button>`;};
  m.innerHTML=`<div class="cf-card"><h3>${esc(SYS[S.loc].n)} · ${cfHM(S.out.t)} · ${CFSLOT[cfSlotOf(S.out.t)]}</h3><p class="sub">${TX('Toca un lugar para marcar la ruta en el minimapa.','Tap a place to mark the route on the minimap.','Tippe einen Ort an, um die Route zu markieren.')}</p>
    <div class="cf-list">${L.map(row).join('')}</div>
    <div class="btns last"><button class="btn pri" data-act="cfmenu0">${TX('Seguir paseando','Keep walking','Weiter')}</button><button class="btn" data-act="cityx">${TX('Volver a la nave','Back to the ship','Zurück zum Schiff')}</button>${typeof wgCan==='function'&&wgCan()?`<button class="btn" data-act="wgnew">${TX('Ciudad realista 3D','Realistic 3D city','Realistische 3D-Stadt')}</button>`:''}</div></div>`;
  m.style.display='flex';
}
/* ---------- interacción ---------- */
function cfUse(){
  if(!CF.on||cfBusy()||CF.menu)return;if(CF.car){cfaExit();return;}if(!CF.near){cfaEnter();return;}const o=CF.near,t=S.out.t||0;
  if(o.kind==='poi'){
    if(!o.open){const hrs=[[0,'06–12'],[1,'12–18'],[2,'18–24']].filter(h=>o.p.s.includes(h[0])).map(h=>h[1]).join(' · ');cfMsg(`${o.name}: ${TX('cerrado a esta hora. Abre','closed now. Opens','jetzt geschlossen. Offen')} ${hrs}`,3000);return;}
    S.out.t=t+40;S.out.slot=cfSlotOf(S.out.t);S.out.vis.push(o.id);save();try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(e){}
    cfRefreshMarks();
    if(o.id==='chatar'&&typeof houseOpen==='function'&&houseOpen())return;if(o.id==='casino'&&typeof csOpen==='function'&&csOpen())return;startScene(poiScene(o.p));return;}
  if(o.kind==='lm'){if(!outLive())return;try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(e){}lmEnter(o.cell);return;}
  try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(e){}
  if(o.kind==='job'){const j=o.job,pc=pcW();
    modal(`<h2>${esc(JK[j.k].n)}</h2><div class="sub">${TX('Cliente','Client','Kunde')}: ${esc(j.cl)} · ${j.days} ${TX('día(s)','day(s)','Tag(e)')} · ${JDIFF[j.df]} · <b>${fmt(j.rew)} C</b></div><p>${jobDesc(j)}</p>${pc&&pc.w>3?'<div class="sub bad">'+TX('Estás demasiado herido para trabajar.','You are too wounded to work.','Du bist zu verletzt.')+'</div>':''}
      <div class="btns last"><button class="btn pri" data-act="cfjob" data-id="${j.id}" ${pc&&pc.w>3?'disabled':''}>${TX('Aceptar trabajo','Take the job','Job annehmen')}</button><button class="btn" data-act="close">${TX('Ahora no','Not now','Jetzt nicht')}</button></div>`);return;}
  if(o.kind==='enc'){const e=o.enc,op=encOp(e.op);
    modal(`<h2>${esc(LT(op.n))}</h2><div class="sub">${TX('Cliente','Client','Kunde')}: ${esc(e.cl)} · ${op.days} ${TX('día(s)','day(s)','Tag(e)')} · ${ENC_DF[e.df]} · <b>${fmt(e.rew)} C</b></div><p>${esc(LT(op.d))}</p><div class="sub">${TX('3 fases que se juegan en primera persona; eliges el enfoque y quién actúa.','3 phases played in first person; you pick the approach and who acts.','3 Phasen in der Ego-Perspektive; du wählst Vorgehen und Handelnden.')}</div>
      <div class="btns last"><button class="btn pri" data-act="cfenc" data-id="${e.id}">${TX('Aceptar contrato','Take the contract','Vertrag annehmen')}</button><button class="btn" data-act="close">${TX('Ahora no','Not now','Jetzt nicht')}</button></div>`);}
}
/* ---------- bucle ---------- */
function cfLoop(){
  CF.raf=requestAnimationFrame(cfLoop);if(!CF.on||!CF.box||!CF.cv.isConnected)return;
  const now=performance.now(),dt=Math.min(.1,(now-CF.clk)/1000);CF.clk=now;
  if(cfBusy()){CF.r.render(CF.sc,CF.cam);return;}
  cfStep(dt);
}
function cfStep(dt){
  const k=CF.keys,o=S.out,cam=CF.cam;
  if(!CF.menu){
    o.t=(o.t||0)+dt*1.0;const sl=cfSlotOf(o.t);if(sl!==o.slot){o.slot=sl;cfRefreshMarks();cfMsg(CFSLOT[sl]+' · '+cfHM(o.t),2500);}
    if(o.t>=CFEND){o.live=false;o.slot=3;save();cfStop();modal(`<h2>${TX('Anochece','Nightfall','Es wird Nacht')}</h2><p>${TX('Medianoche en el distrito: vuelves a la nave a descansar.','Midnight in the district: you head back to the ship to rest.','Mitternacht im Distrikt: Du gehst zurück zum Schiff.')}</p><div class="btns last"><button class="btn pri" data-act="cityx">${TX('Volver a la nave','Back to the ship','Zurück zum Schiff')}</button></div>`,true);return;}
    if(CF.car){cfaDrive(dt);}else{
    if(k.left)CF.yaw-=1.9*dt;if(k.right)CF.yaw+=1.9*dt;
    const run=k.shift?1.8:1,fw=((k.up||k.w)?1:0)-((k.down||k.s)?1:0),st=(k.d?1:0)-(k.a?1:0),tgt=(fw||st)?4.2*run:0;CF.v+=(tgt-CF.v)*Math.min(1,dt*9);
    if(fw||st){const fx=Math.sin(CF.yaw),fz=-Math.cos(CF.yaw),rx=Math.cos(CF.yaw),rz=Math.sin(CF.yaw);let mx=fx*fw+rx*st,mz=fz*fw+rz*st;const l=Math.hypot(mx,mz)||1;mx=mx/l*CF.v*dt;mz=mz/l*CF.v*dt;
      if(cfOKFoot(CF.px+mx,CF.pz+mz)){CF.px+=mx;CF.pz+=mz;}else if(cfOKFoot(CF.px+mx,CF.pz))CF.px+=mx;else if(cfOKFoot(CF.px,CF.pz+mz))CF.pz+=mz;CF.bob+=CF.v*dt*1.8;}}
    /* interacción: el marcador más cercano al alcance */
    let best=null,bd=1e9;for(const m of CF.marks){const d=Math.hypot(m.x-CF.px,m.z-CF.pz);if(d<m.r&&d<bd){bd=d;best=m;}}
    if(CF.car)best=null;CF.near=best;const cp=cfaPrompt(best),pr=cfEl('cfpr');if(pr){if(cp){pr.innerHTML=cp;pr.style.display='block';}else if(best){const tx=best.kind==='poi'||best.kind==='lm'?`${best.ic||'★'} ${esc(best.name)} · ${best.open?TX('abierto','open','offen'):TX('cerrado','closed','zu')}`:best.kind==='job'?`📄 ${esc(best.name)} · ${fmt(best.job.rew)} C`:`❗ ${esc(best.name)} · ${fmt(best.enc.rew)} C`;pr.innerHTML=`<kbd>E</kbd> ${tx}`;pr.style.display='block';}else pr.style.display='none';}
    cfPeds(dt);cfaStep(dt);if(CF.mix)for(const x of CF.mix)x.update(dt);
    if(CF.wp&&Math.hypot(CF.wp.x-CF.px,CF.wp.z-CF.pz)<6)CF.wp=null;
    if(!(CF.sk=(CF.sk||0)+dt)||CF.sk>1){CF.sk=0;cfSky();}
  }
  for(const s of CF.spin)s.rotation.y+=dt*.8;
  const tt=performance.now()/1000;for(const mk of CF.marks){mk.sp.position.y=(mk.y||8)+Math.sin(tt*2+mk.x)*.25;mk.ring.rotation.z=tt;const dd=Math.hypot(mk.x-CF.px,mk.z-CF.pz),sc=Math.max(.75,Math.min(2.6,dd/26))*(mk.kind==='poi'?1.3:1.5);mk.sp.scale.set(sc,sc,1);}
  /* cámara */
  if(!cfaCam(cam)){cam.position.set(CF.px,1.7+cfGy()+Math.sin(CF.bob)*.035,CF.pz);cam.rotation.y=-CF.yaw;cam.rotation.x=CF.pitch;}
  /* luces dinámicas: las 5 farolas más cercanas */
  if(CF.lamps.length){const arr=CF.lamps.map(l=>[(l[0]-CF.px)**2+(l[2]-CF.pz)**2,l]).sort((a,b)=>a[0]-b[0]).slice(0,CF.lpool.length),night=CF.sc.background?(CF.hemi.intensity<.6?1:0):0;CF.lpool.forEach((pl,i)=>{const e=arr[i];if(e){pl.position.set(e[1][0],e[1][1]-.3,e[1][2]);pl.intensity=night*2.2;}else pl.intensity=0;});}
  const t=cfEl('cft');if(t)t.innerHTML=`${TX('Día','Day','Tag')} ${S.day} · <b>${cfHM(o.t)}</b> · ${CFSLOT[cfSlotOf(o.t)]} · ${fmt(S.cb)} C${CF.wp?' · '+TX('Ruta','Route','Route')+' '+Math.round(Math.hypot(CF.wp.x-CF.px,CF.wp.z-CF.pz))+' m':''}`;
  cfMini();CF.r.render(CF.sc,cam);
}
/* ---------- acciones e integración ---------- */
Object.assign(ACT,{
  cfmenu(){cfMenu(!CF.menu);},cfmenu0(){cfMenu(false);},
  cfwp(d){const o=CF.marks[+d.i];if(!o)return;CF.wp=CF.wp===o?null:o;cfMenu(false);},
  cfuse(){cfUse();},
  cfjob(d){closeModal();cfStop();ACT.jobacc({id:d.id});},
  cfenc(d){closeModal();cfStop();ACT.encgo({id:d.id});}
});
{const _cx=ACT.cityx;ACT.cityx=function(){cfStop();return _cx.apply(this,arguments);};}
{const _cw=cityMap;cityMap=function(){if(typeof CF==='object'&&cfStart())return;_cw();};}
