/* ====== Contratos de habilidad en el mapa: NPC → briefing → localización con baliza → ejecutar allí ====== */
const CFC_SITE={
  hack:['🖥️','Oficina de la compañía rival'],subasta:['🔨','Almacén de subastas'],sabot:['🔍','Instalación sabotada'],contra:['📦','Muelle de carga'],
  minas:['💣','Campo de minas (granja)'],desertor:['🕵️','Último avistamiento del desertor'],escolta:['🛡️','Punto de recogida del diplomático'],persec:['🚗','Punto de partida de la persecución'],
  rescate:['⛑️','Zona del rescate'],milicia:['🎯','Campo de instrucción'],torre:['📡','Torre de comunicaciones'],orbita:['🛰️','Terminal de enlace orbital'],bestia:['🐄','Pastos de la granja']};
const cfcAcc=()=>{const L=(S.enc&&S.enc.list)||[];return S.enc&&S.enc.acc?L.find(e=>e.id===S.enc.acc):null;};
function cfcSpot(e,npc){
  if((e.op==='minas'||e.op==='bestia')&&typeof CFG!=='undefined'&&CFG.farmer){const f={x:CFG.farmer[0],z:CFG.farmer[1]},a=cfPlaceSeed(e.id)%628/100;
    let x=f.x+Math.cos(a)*(e.op==='minas'?14:20),z=f.z+Math.sin(a)*(e.op==='minas'?14:20);if(!cfOK(x,z)){x=f.x+4;z=f.z+4;}return {x,z};}
  const m=CW.m,ms=CF.orgOn?null:cfMain(m),sp=(CF.orgOn?cfSpots(m):m.cells.filter(c=>(c.rd||c.t==='plaza'||c.t==='park')&&ms.has(c.i))).map(c=>{const [x,z]=cfWorld(c);return {x,z};}).filter(p=>cfOK(p.x,p.z));
  const far=sp.filter(p=>Math.hypot(p.x-npc.x,p.z-npc.z)>110);const L=far.length?far:sp;return L[cfPlaceSeed('s'+e.id)%L.length];
}
function cfcBuildSite(e){
  const npc=CF.marks.find(o=>o.kind==='enc'&&o.enc&&o.enc.id===e.id)||{x:CF.px,z:CF.pz};
  const p=cfcSpot(e,npc),th=CFC_SITE[e.op]||['❗','Lugar del encargo'],nm=LT(encOp(e.op).n);
  const o=cfAddMark({kind:'esite',id:'s'+e.id,enc:e,x:p.x,z:p.z,y:11,open:true,name:th[1]+' · '+nm,ic:th[0],r:5.5});
  const col='#ffd23f',g=new THREE.Group();
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,60,16,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false,fog:false}));beam.position.y=30;g.add(beam);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.2,.25,32),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.35}));base.position.y=.14;g.add(base);
  const post=new THREE.Mesh(new THREE.BoxGeometry(.25,3.4,.25),cfM('#333',{roughness:.8}));post.position.set(0,1.7,0);g.add(post);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(4.4,1.1),new THREE.MeshBasicMaterial({map:cfLabelTex(th[1],th[0],col),transparent:true,side:THREE.DoubleSide}));sg.position.set(0,4.1,0);g.add(sg);
  g.position.set(p.x,0,p.z);CF.root.add(g);o.site=g;return o;
}
function cfcApply(){
  CF.marks.filter(o=>o.kind==='esite').forEach(o=>{CF.root.remove(o.sp);CF.root.remove(o.ring);if(o.site)CF.root.remove(o.site);});
  CF.marks=CF.marks.filter(o=>o.kind!=='esite');
  const e=cfcAcc();if(!e)return null;
  /* el cliente ya no ofrece el contrato */
  CF.marks.filter(o=>o.kind==='enc'&&o.enc&&o.enc.id===e.id).forEach(o=>{CF.root.remove(o.sp);CF.root.remove(o.ring);if(o.guy)CF.root.remove(o.guy);});
  CF.marks=CF.marks.filter(o=>!(o.kind==='enc'&&o.enc&&o.enc.id===e.id));
  return cfcBuildSite(e);
}
{const _b=cfBuildMarks;cfBuildMarks=function(){_b.apply(this,arguments);try{cfcApply();}catch(x){console.warn('cfc',x);}};}
/* animación de la baliza */
{const _s=cfaStep;cfaStep=function(dt){_s.apply(this,arguments);const t=performance.now()/1000;for(const o of CF.marks)if(o.kind==='esite'&&o.site){o.site.children[0].material.opacity=.16+.1*Math.sin(t*3);}};}
/* iconos */
{const _i=cfIconTex;cfIconTex=function(kind,open){if(kind!=='esite')return _i(kind,open);
  return br3Tex(128,128,(g)=>{g.clearRect(0,0,128,128);g.fillStyle='#ff5a1f';g.beginPath();g.moveTo(64,10);g.lineTo(118,64);g.lineTo(64,118);g.lineTo(10,64);g.closePath();g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(64,64,22,0,7);g.fill();g.fillStyle='#ff5a1f';g.beginPath();g.arc(64,64,11,0,7);g.fill();});};}
{const _g=cfGlyph;cfGlyph=function(g,o){if(o.kind!=='esite')return _g(g,o);g.fillStyle='#ff5a1f';g.beginPath();g.moveTo(0,-9);g.lineTo(9,0);g.lineTo(0,9);g.lineTo(-9,0);g.closePath();g.fill();g.lineWidth=1.8;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,0,3.2,0,7);g.fill();};}
/* briefing detallado */
function cfcBrief(e){
  const op=encOp(e.op),th=CFC_SITE[e.op]||['❗',''],pc=pcW();
  const sk=[...new Set(op.st.flatMap(s=>s.o.map(o=>o[1])))];
  const best=(k,d)=>{let b=null;for(const w of S.warriors){if(w.w>=4)continue;const p=rpgCheck(w,k,d).p;if(!b||p>b.p)b={w,p};}return b;};
  const risk=op.st.some(s=>s.o.some(o=>o[3]))?TX('Hay opciones con riesgo de salir herido.','Some options risk injury.','Manche Optionen bergen Verletzungsrisiko.'):TX('Sin riesgo serio de heridas.','No serious injury risk.','Kein ernstes Verletzungsrisiko.');
  return `<h2>${th[0]} ${esc(LT(op.n))}</h2><div class="sub">${TX('Cliente','Client','Kunde')}: <b>${esc(e.cl)}</b> · ${op.days} ${TX('día(s)','day(s)','Tag(e)')} · ${ENC_DF[e.df]} · <b>${fmt(e.rew)} C</b></div>
  <p>${esc(LT(op.d))}</p>
  <div class="sub"><b>${TX('Plan de trabajo','Work plan','Arbeitsplan')}</b></div>
  ${op.st.map((s,i)=>`<div class="sub">${i+1}. ${esc(LT(s.x))}</div>`).join('')}
  <div class="sub" style="margin-top:6px"><b>${TX('Habilidades útiles (tu mejor candidato)','Useful skills (your best candidate)','Nützliche Fähigkeiten')}</b></div>
  ${sk.map(k=>{const b=best(k,e.df);return `<div class="sub">${SKL[k][0]}${b?` · ${esc(b.w.name)} ≈ ${Math.round(b.p*100)} %`:''}</div>`;}).join('')}
  <div class="sub" style="margin-top:6px">${risk} ${TX('Paga completa con 2 éxitos; +25 % si no fallas ninguna fase.','Full pay with 2 successes; +25% for a clean run.','Volle Bezahlung bei 2 Erfolgen; +25 % ohne Fehler.')}</div>
  <div class="sub">📍 ${TX('Al aceptar te daré la localización: tendrás que ir allí y ejecutar el encargo.','On accepting, I will give you the location: you must go there and carry out the job.','Nach Annahme nenne ich den Ort: dort führst du den Auftrag aus.')}</div>
  <div class="btns last"><button class="btn pri" data-act="cfenc" data-id="${e.id}" ${pc&&pc.w>3?'disabled':''}>${TX('Aceptar contrato','Take the contract','Vertrag annehmen')}</button><button class="btn" data-act="close">${TX('Ahora no','Not now','Jetzt nicht')}</button></div>`;
}
ACT.cfenc=function(d){closeModal();const e=encOffers().find(x=>x.id==d.id);if(!e)return;
  S.enc.acc=e.id;save();const o=cfcApply();
  if(o){CF.wp=o;const dist=Math.round(Math.hypot(o.x-CF.px,o.z-CF.pz));
    cfMsg(TX('Contrato aceptado. Destino marcado: ','Contract accepted. Destination marked: ','Vertrag angenommen. Ziel: ')+o.name+' · '+dist+' m',6000);}
  try{cfRefreshMarks();cfMini();}catch(x){}};
/* cfUse: el cliente muestra el briefing; el lugar lanza la escena; el cliente de un contrato aceptado recuerda dónde ir */
{const _u=cfUse;cfUse=function(){
  if(!CF.on||cfBusy()||CF.menu||CF.car||!CF.near)return _u.apply(this,arguments);const o=CF.near;
  if(o.kind==='enc'){try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(x){}
    if(cfcAcc()){cfMsg(TX('Ya tienes un contrato aceptado: termínalo antes de coger otro.','You already hold a contract: finish it first.','Du hast schon einen Vertrag.'),3500);return;}
    modal(cfcBrief(o.enc));return;}
  if(o.kind==='esite'){try{if(document.pointerLockElement===CF.cv)document.exitPointerLock();}catch(x){}
    S.out.t=(S.out.t||0)+20;save();const id=o.enc.id;CFC.ret={x:o.x,z:o.z};ES.cityReq={x:o.x,z:o.z};cfStop();try{ACT.encgo({id});}finally{ES.cityReq=null;}return;}
  return _u.apply(this,arguments);};}
/* al terminar el encargo se libera el contrato aceptado */
{const _f=encFinish;encFinish=function(){const id=ENC&&ENC.of&&ENC.of.id;const r=_f.apply(this,arguments);if(S.enc&&S.enc.acc===id){S.enc.acc=null;save();}return r;};}

/* ====== la escena se monta DENTRO del mundo de la ciudad: mismo renderer, mismo cielo, mismas calles ====== */
const CFC={ret:null};
{const _i=es3Init;es3Init=function(){
  if(!ES.cityReq||!CF.r||!CF.sc)return _i.apply(this,arguments);
  try{const q=ES.cityReq,room=new THREE.Group();room.position.set(q.x,.14,q.z);CF.sc.add(room);
    const pr=Object.create(CF.r);pr.render=(sc,cam)=>CF.r.render(CF.sc,cam);pr.dispose=pr.forceContextLoss=()=>{};
    const cam=new THREE.PerspectiveCamera(70,1.6,.05,600);room.add(cam);
    const hid=[];for(const c of CF.root.children){if(!(c.isGroup||c.isSprite||(c.geometry&&c.geometry.type==='RingGeometry')))continue;
      if(Math.hypot(c.position.x-q.x,c.position.z-(q.z-6))<26){if(c.visible!==false){c.visible=false;hid.push(c);}}}
    for(const o of CF.marks||[])for(const k of ['sp','ring','guy','site']){const c=o[k];if(c&&c.visible!==false&&Math.hypot(c.position.x-q.x,c.position.z-(q.z-6))<26&&!hid.includes(c)){c.visible=false;hid.push(c);}}
    const imh=[];/* arboles instanciados: ocultar los cercanos a la sala */
    for(const im of CF.treeIM||[]){const ar=im.instanceMatrix.array,sv=ar.slice(),n=im.count;let ch=0;
      for(let i=0;i<n;i++){const o=i*16,x=ar[o+12],z=ar[o+14];if(Math.hypot(x-q.x,z-(q.z-6))<30){for(let k=0;k<12;k++)ar[o+k]=0;ch++;}}
      if(ch){im.instanceMatrix.needsUpdate=true;imh.push([im,sv]);}}
    CF.r.domElement.classList.add('es3cv');
    Object.assign(ES,{r:pr,cv:CF.r.domElement,sc:room,cam,hs:{},pick:[],anim:[],mix:[],clk:performance.now(),yaw:0,pitch:-.05,vy:0,cx:0,cz:3.6,focus:null,go:null,hov:null,pad:{},solid:[],walk:false,keys:{},city:{room,hid,imh}});
    cam.position.set(0,1.62,3.6);if(!CF.esB){CF.esB=1;es3Bind(ES.cv);}return true;
  }catch(e){console.warn('cfc room',e);ES.r=null;ES.city=null;return false;}};}
{const _o=es3Open;es3Open=function(e){const had=!!ES.cityReq,ge=GFX3.env;if(had)GFX3.env=null;let ok;try{ok=_o.apply(this,arguments);}finally{GFX3.env=ge;}
  if(ok&&ES.city){/* las luces propias de la sala no deben inundar la calle */
    ES.sc.traverse(o=>{if(o.isHemisphereLight)o.intensity*=.3;else if(o.isDirectionalLight)o.intensity*=.4;});}
  return ok;};}
{const _d=es3Dispose;es3Dispose=function(){const c=ES.city;if(!c)return _d.apply(this,arguments);
  cancelAnimationFrame(ES.raf);ES.raf=0;clearTimeout(ES.gt);
  ES.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});
  if(c.room.parent)c.room.parent.remove(c.room);c.hid.forEach(g=>g.visible=true);(c.imh||[]).forEach(([im,sv])=>{im.instanceMatrix.array.set(sv);im.instanceMatrix.needsUpdate=true;});
  try{CF.r.domElement.classList.remove('es3cv');}catch(x){}
  ES.city=null;ES.r=null;ES.sc=null;ES.cv=null;ES.on=false;};}
/* al terminar, se vuelve a la calle, junto al lugar del encargo */
{const _e=ACT.encend;ACT.encend=function(){const r=CFC.ret;CFC.ret=null;
  if(r&&S.out&&S.out.live&&typeof cityMap==='function'){closeModal();CF.px=r.x;CF.pz=r.z+5;CF.yaw=Math.PI;CF.pitch=-.03;cityMap();return;}
  return _e.apply(this,arguments);};}

/* ====== fachada con puerta corredera para las salas interiores ====== */
const CFC_INDOOR=['subasta','hack','sabot'];
{const _o=es3Open;es3Open=function(e){const r=_o.apply(this,arguments);if(r&&ES.city&&CFC_INDOOR.includes(e.op)&&ES.bnd)cfcFacade(e);return r;};}
function cfcFacade(e){
  const b=ES.bnd.slice(),w=b[1]-b[0]+3,zf=b[3]+1.1,col={hack:'#35e0ff',subasta:'#ffcf4a',sabot:'#ff6a4a'}[e.op]||'#ffd23f',g=new THREE.Group(),th=CFC_SITE[e.op]||['',''];
  const M=(c,o)=>cfM(c,o||{roughness:.7,metalness:.3}),bx=(W,H,D,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);q.position.set(x,y,z);g.add(q);return q;};
  const dw=2.6,sw=(w-dw)/2,wall=M('#69778a',{roughness:.8,metalness:.1});
  bx(sw,6,.5,-(dw/2+sw/2),3,zf,wall);bx(sw,6,.5,dw/2+sw/2,3,zf,wall);bx(dw,6-3.1,.5,0,3.1+(6-3.1)/2,zf,wall);
  bx(w,.25,.7,0,6.1,zf,M('#161a20'));bx(.15,3.1,.6,-dw/2,1.55,zf,new THREE.MeshBasicMaterial({color:col}));bx(.15,3.1,.6,dw/2,1.55,zf,new THREE.MeshBasicMaterial({color:col}));bx(dw+.3,.15,.6,0,3.1,zf,new THREE.MeshBasicMaterial({color:col}));
  const dm=M('#8b97a6',{roughness:.5,metalness:.5}),dl=bx(dw/2,3.05,.2,-dw/4,1.52,zf-.05,dm),dr=bx(dw/2,3.05,.2,dw/4,1.52,zf-.05,dm);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(5.6,1.4),new THREE.MeshBasicMaterial({map:cfLabelTex(LT(encOp(e.op).n),th[0],col),transparent:true}));sg.position.set(0,5.4,zf+.3);g.add(sg);
  try{cfcFacadeDeco(g,w,zf,col,e,dw);}catch(x){console.warn('facdeco',x);}
  ES.sc.add(g);ES.city.fac=g;
  /* el jugador empieza fuera, mirando la puerta; al cruzar entra con un fundido */
  ES.cam.position.set(0,1.62,zf+11);ES.yaw=0;ES.pitch=.16;ES.bnd=[b[0]-2,b[1]+2,zf+.9,zf+14];ES.city.in=b;
  const fl=document.createElement('div');fl.style.cssText='position:fixed;inset:0;background:#000;opacity:0;transition:opacity .25s;pointer-events:none;z-index:99999';document.body.appendChild(fl);
  const iv=setInterval(()=>{if(!ES.city||ES.city.fac!==g){clearInterval(iv);fl.remove();return;}
    const p=ES.cam.position,near=Math.abs(p.x)<dw/2+3&&p.z-zf<7,k=near?dw/2-.1:0;
    dl.position.x+=(-dw/4-k-dl.position.x)*.25;dr.position.x+=(dw/4+k-dr.position.x)*.25;
    if(Math.abs(p.x)<dw/2-.3&&p.z<zf+1.5){clearInterval(iv);fl.style.opacity=1;
      setTimeout(()=>{if(!ES.city)return;p.set(0,1.62,3.6);ES.bnd=b;ES.yaw=0;ES.pitch=-.05;g.visible=true;fl.style.opacity=0;setTimeout(()=>fl.remove(),400);},260);}
  },60);
}
