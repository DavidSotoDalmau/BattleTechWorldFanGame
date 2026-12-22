/* ====== ESCENAS 3D DE ENCARGO ======
   Marco común: una sala 3D navegable (arrastra para mirar, toca un punto de interés y la cámara camina hasta él), un panel
   contextual y minijuegos (83a). Cada encargo define su sala y sus 3 fases; los resultados alimentan el mismo recuento
   de éxitos/fallos (ENC) que la versión por tiradas, que sigue disponible con «Resolver con tiradas» y como respaldo sin WebGL. */
const ES={r:null,sc:null,cam:null,cv:null,raf:0,on:false,hs:{},pick:[],yaw:0,pitch:-.05,vy:0,cx:0,cz:3.6,focus:null,go:null,hov:null,anim:[],d:null,op:null,ph:0,actor:null,pad:{}};
const ES_OPS3=['subasta','hack','sabot','contra'];
const es3Can=id=>ES_OPS3.includes(id)&&typeof THREE!=='undefined'&&!(typeof mdOff==='function'&&mdOff());
const es3Mat=(col,o)=>new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.72,metalness:.25},o||{}));
const es3B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
function es3Set(sc,f,x,z,ry,sz,ax,yo){try{const C=es3Set.c&&es3Set.c.s===ES.sc?es3Set.c:(es3Set.c={s:ES.sc,m:{}}),t=C.m[f]||(C.m[f]=glbParse(mdBytes((f[0]==='@'?f.slice(1):'set_'+f)+'.glb'))),c=t.clone(true),bb=new THREE.Box3().setFromObject(c),s=bb.getSize(new THREE.Vector3()),k=sz/(ax==='h'?s.y:ax==='w'?s.x:ax==='d'?s.z:Math.max(s.x,s.y,s.z)),ct=bb.getCenter(new THREE.Vector3()),g=new THREE.Group();c.scale.multiplyScalar(k);c.position.set(-ct.x*k,-bb.min.y*k,-ct.z*k);g.add(c);g.position.set(x,yo||0,z);g.rotation.y=ry||0;if(typeof GFX3==='object')GFX3.mats(c,ES.r);sc.add(g);if(ES.solid&&sz>=.45){g.updateMatrixWorld(true);const B=new THREE.Box3().setFromObject(g),ex=B.getSize(new THREE.Vector3()),sh=f.indexOf('tree')>=0?.62:(f==='bush'||f==='rock')?.3:.04;if(ex.y>.5){const cx=(B.min.x+B.max.x)/2,cz=(B.min.z+B.max.z)/2,hx=ex.x/2*(1-sh),hz=ex.z/2*(1-sh);ES.solid.push([cx-hx,cx+hx,cz-hz,cz+hz,ex.y,g]);}}return g;}catch(e){return null;}}
function es3Add(g,geo,mat,x,y,z,ry){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;g.add(m);
  if(ES.solid&&g===ES.sc&&geo.type==='BoxGeometry'){const q=geo.parameters,w=q.width,h=q.height,d=q.depth;if(h>=.45&&y-h/2<.35&&Math.max(w,d)<12&&Math.max(w,d)>=.3&&!(h>=3.3&&Math.max(w,d)>=7)){const sw=ry&&Math.abs(Math.sin(ry))>.7;const hw=(sw?d:w)/2,hd=(sw?w:d)/2;ES.solid.push([x-hw,x+hw,z-hd,z+hd,h,m]);}}
  return m;}
function es3Label(txt,col,w,h){const t=br3Tex(512,128,(g,W,H)=>{g.fillStyle='rgba(3,10,16,.95)';g.fillRect(0,0,W,H);g.strokeStyle=col;g.lineWidth=6;g.strokeRect(5,5,W-10,H-10);g.fillStyle=col;let fs=64;do{g.font='800 '+fs+'px "Big Shoulders Display","Arial Narrow",sans-serif';fs-=2;}while(g.measureText(txt).width>W-36&&fs>16);g.textAlign='center';g.textBaseline='middle';g.fillText(txt,W/2,H/2+3);});
  return new THREE.Mesh(new THREE.PlaneGeometry(w||1.6,h||.4),new THREE.MeshBasicMaterial({map:t,transparent:true}));}
const ES_TINT=['#ffffff','#f0e0d0','#d6e2ff','#dcf5dc','#ffe0e0','#e8e0f5'];let es3TI=0;
function es3Npc(g,col,x,z,ry,o){o=o||{};const n=new THREE.Group();n.position.set(x,0,z);n.rotation.y=ry||0;
  const cm=es3Mat(col,{roughness:.8,metalness:0}),sm=es3Mat(o.skin||'#d9a982',{roughness:.7,metalness:0}),lm=es3Mat('#232b35',{roughness:.9,metalness:0}),sit=!!o.sit,cap=new THREE.Group();n.add(cap);
  es3Add(cap,new THREE.CylinderGeometry(.2,.24,.62,10),cm,0,sit?.78:1.0,0);es3Add(cap,new THREE.SphereGeometry(.14,14,12),sm,0,sit?1.28:1.5,0);
  if(sit){es3Add(cap,es3B(.34,.14,.5),lm,0,.5,.12);es3Add(cap,es3B(.3,.5,.14),lm,0,.22,.34);}else{es3Add(cap,new THREE.CylinderGeometry(.1,.12,.7,8),lm,-.1,.35,0);es3Add(cap,new THREE.CylinderGeometry(.1,.12,.7,8),lm,.1,.35,0);}
  for(const s of[-1,1])es3Add(cap,new THREE.CylinderGeometry(.065,.07,.55,8),cm,s*.28,sit?.8:1.0,0);
  g.add(n);if(ES.solid&&!o.sit)ES.solid.push([x-.3,x+.3,z-.3,z+.3,1.8,n]);n.userData.ph=Math.random()*6;n.userData.cap=cap;n.userData.anim=o.anim||(sit?'sit':'stand');n.userData.tint=o.tint||ES_TINT[es3TI++%ES_TINT.length];n.userData.dy=o.dy||0;n.userData.model=o.model||'civil';ES.anim.push(n);
  {const M=charM(n.userData.model);if(M.tpl)es3Upgrade(n);else if(!M.fail)charLoad(n.userData.model,()=>es3Upgrade(n));}
  return n;}
/* sustituye la cápsula por el civil animado cuando el modelo está cargado */
function es3Upgrade(n){
  if(!ES.on||!n.parent||n.userData.char)return;const u=n.userData;n.remove(u.cap);const i=ES.anim.indexOf(n);if(i>=0)ES.anim.splice(i,1);
  const c=charSpawn(u.model,u.anim,u.tint,.93);c.position.y=u.dy;n.add(c);u.char=c;ES.mix.push(c.userData.mix);
  try{if(u.anim!=='sit'){c.userData.mix.update(0);n.updateMatrixWorld(true);let mn=9;const v=new THREE.Vector3();c.traverse(q=>{if(q.isBone){q.getWorldPosition(v);if(v.y<mn)mn=v.y;}});if(mn<-.01&&mn>-1)c.position.y=u.dy-mn+.02;}}catch(e){}}
/* curiosos que van de lote en lote: caminan, se paran, se agachan a mirar y se levantan, cada uno a su ritmo */
function es3Roamer(n,wps,o){ES.roam=ES.roam||[];ES.roam.push({n,wps,st:'idle',until:(o&&o.delay)||Math.random()*6,tx:0,tz:0,crouch:(o&&o.crouch)==null?.55:o.crouch,k:-1});}
function es3Roam(dt){
  if(!ES.roam)return;const now=performance.now()/1000;
  for(const r of ES.roam){const n=r.n,c=n.userData.char;if(!c)continue;
    if(r.st==='idle'||r.st==='look'){if(now<r.until){const q=r.want;if(q!=null){const d=((q-n.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;n.rotation.y+=d*Math.min(1,dt*5);}continue;}
      let k;do{k=Math.floor(Math.random()*r.wps.length);}while(k===r.k&&r.wps.length>1);r.k=k;const w=r.wps[k];r.tx=w[0];r.tz=w[1];r.face=w[2];r.st='walk';charPlay(c,'walk',Math.random()*1.5);}
    else if(r.st==='walk'){const dx=r.tx-n.position.x,dz=r.tz-n.position.z,d=Math.hypot(dx,dz);
      if(d<.08){r.st='look';r.want=r.face;const cr=Math.random()<r.crouch;r.until=now+(cr?5+Math.random()*5:2+Math.random()*3);charPlay(c,cr?'crouch':'stand',Math.random()*2);continue;}
      const yaw=Math.atan2(dx,dz),df=((yaw-n.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI;n.rotation.y+=df*Math.min(1,dt*6);
      const sp=Math.min(d,1.05*dt);n.position.x+=dx/d*sp;n.position.z+=dz/d*sp;}}}
function es3Cheer(n){const c=n&&n.userData.char;if(!c)return;charPlay(c,'cheer',0,true);clearTimeout(n.userData.ct);n.userData.ct=setTimeout(()=>{if(ES.on)charPlay(c,n.userData.rest||'sit');},3000);}
function es3Hot(id,label,pos,size,stand,focus){
  const m=new THREE.Mesh(es3B(size[0],size[1],size[2]),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));m.position.set(pos[0],pos[1],pos[2]);m.userData.hs=id;ES.sc.add(m);ES.pick.push(m);
  const mk=new THREE.Mesh(new THREE.OctahedronGeometry(.11),new THREE.MeshBasicMaterial({color:'#4dff9a',transparent:true,opacity:.95}));mk.position.set(pos[0],pos[1]+size[1]/2+.32,pos[2]);mk.visible=false;ES.sc.add(mk);
  ES.hs[id]={id,label,stand,focus,mk,on:false};}
function es3Init(){
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.setPixelRatio(Math.max(1.25,Math.min(window.devicePixelRatio||1,2)));r.domElement.className='es3cv';r.domElement.setAttribute('aria-label','Escena 3D');
    if(THREE.SRGBColorSpace)r.outputColorSpace=THREE.SRGBColorSpace;GFX3.tone(r,1.05);
    Object.assign(ES,{r,cv:r.domElement,sc:new THREE.Scene(),cam:new THREE.PerspectiveCamera(70,1.6,.05,200),hs:{},pick:[],anim:[],mix:[],clk:performance.now(),yaw:0,pitch:-.05,vy:0,cx:0,cz:3.6,focus:null,go:null,hov:null,pad:{},solid:[],walk:false,keys:{}});
    ES.cam.position.set(0,1.62,3.6);es3Bind(ES.cv);return true;
  }catch(e){ES.r=null;return false;}
}
function es3Dispose(){
  cancelAnimationFrame(ES.raf);ES.raf=0;clearTimeout(ES.gt);
  if(ES.sc)ES.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});
  if(ES.r){try{ES.r.dispose();ES.r.forceContextLoss&&ES.r.forceContextLoss();}catch(e){}if(ES.cv&&ES.cv.parentNode)ES.cv.parentNode.removeChild(ES.cv);}
  ES.r=null;ES.sc=null;ES.cv=null;ES.on=false;
}
function es3Fov(){const cv=ES.cv,asp=Math.max(.4,(cv.clientWidth||600)/(cv.clientHeight||400)),hf=72*Math.PI/180,vf=2*Math.atan(Math.tan(hf/2)/asp);ES.cam.aspect=asp;ES.cam.fov=Math.min(78,Math.max(46,vf*180/Math.PI));ES.cam.updateProjectionMatrix();}
function es3Bind(cv){
  let moved=0,last=null,id0=null;
  if(!es3Bind.mm){es3Bind.mm=1;document.addEventListener('mousemove',e=>{if(!ES.on||!ES.cv||document.pointerLockElement!==ES.cv||!ES.walk||(MGX&&!MGX.look))return;ES.focus=null;ES.vy=0;ES.yaw+=e.movementX*.0024;ES.pitch=Math.max(-.9,Math.min(.8,ES.pitch-e.movementY*.0022));});}
  cv.addEventListener('pointerdown',e=>{if(ES.walk&&e.pointerType==='mouse'&&(!MGX||MGX.look)){if(document.pointerLockElement===cv){if(MGX&&MGX.click)MGX.click();else if(!MGX&&ES.use&&!ES.go)es3Hotspot(ES.use);return;}
      if(!ES.nolock){try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{ES.nolock=true;});}catch(_){ES.nolock=true;}}}
    try{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);}catch(_){}last=[e.clientX,e.clientY,performance.now()];id0=e.pointerId;moved=0;ES.vy=0;});
  cv.addEventListener('pointermove',e=>{
    if(last&&e.pointerId===id0){const dx=e.clientX-last[0],dy=e.clientY-last[1],dt=Math.max(8,performance.now()-last[2]);moved+=Math.abs(dx)+Math.abs(dy);
      if(moved>6){const k=ES.cam.fov*Math.PI/180/Math.max(200,cv.clientHeight);ES.focus=null;ES.yaw-=dx*k;ES.pitch=Math.max(ES.walk?-.9:-.45,Math.min(ES.walk?.8:.3,ES.pitch-dy*k*.7));ES.vy=-dx*k/dt*16;}last=[e.clientX,e.clientY,performance.now()];}
    else if(e.pointerType==='mouse'){const h=es3Ray(e.clientX,e.clientY);ES.hov=h;cv.style.cursor=h?'pointer':'grab';}});
  cv.addEventListener('pointerup',e=>{if(e.pointerId!==id0)return;const was=moved;last=null;id0=null;if(was<=6){const h=es3Ray(e.clientX,e.clientY);if(h)es3Tap(h);}});
  cv.addEventListener('pointercancel',()=>{last=null;id0=null;});
  cv.addEventListener('wheel',e=>{e.preventDefault();ES.focus=null;ES.yaw+=e.deltaY*.0012;},{passive:false});
}
function es3Ray(cx,cy){const rc=ES.cv.getBoundingClientRect(),ndc=new THREE.Vector2((cx-rc.left)/rc.width*2-1,-((cy-rc.top)/rc.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(ndc,ES.cam);
  const hit=ray.intersectObjects(ES.pick,false).find(h=>ES.hs[h.object.userData.hs]&&ES.hs[h.object.userData.hs].on);return hit?hit.object.userData.hs:null;}
function es3Tap(id){if(ES.go||(MGX))return;if(ES.walk){const n=es3Near(id);if(n.d<=3.4)es3Hotspot(id);else es3Msg(TX('Acércate más a ','Get closer to ','Geh näher an ')+(ES.hs[id]?ES.hs[id].label:''));return;}es3Go(id,()=>es3Hotspot(id));}
/* ---------- primera persona: caminar con cursores / WASD ---------- */
const ES_BND={subasta:[-6.8,6.8,-9.3,5.4],hack:[-7.4,7.4,-11.4,5.4],sabot:[-8.4,8.4,-11.4,5.4],casino:[-8.4,8.4,-15.4,5.4],escolta:[-9.8,20,-21,3.6],orbita:[-5.9,5.9,-21,4.6],persec:[-8,8,-26,6],contra:[-9,9,-16,6],minas:[-10,10,-15,6],torre:[-11,11,-16,6],desertor:[-10,10,-17,6],rescate:[-11,11,-13,5],milicia:[-11,11,-15,6],bestia:[-11,11,-13,5]};
function es3Blocked(x,z){const b=ES.bnd||[-8,8,-12,6],r=.3;if(x<b[0]||x>b[1]||z<b[2]||z>b[3])return true;for(const q of ES.solid){if(q[5]&&q[5].visible===false)continue;if(x>q[0]-r&&x<q[1]+r&&z>q[2]-r&&z<q[3]+r){if(q[4]<=.92&&(ES.jy||0)>=q[4]-.38)continue;return true;}}return false;}
function es3Floor(){const c=ES.cam.position;let f=0;for(const q of ES.solid){if(q[4]>.92||q[4]<.3||(q[5]&&q[5].visible===false))continue;if(c.x>q[0]&&c.x<q[1]&&c.z>q[2]&&c.z<q[3]&&q[4]>f)f=q[4];}return f;}
function es3Near(id){const h=ES.hs[id],m=ES.pick.find(o=>o.userData.hs===id);if(!h||!m)return{d:99,a:3};const p=m.geometry.parameters,cam=ES.cam.position,hx=p.width/2,hz=p.depth/2,dx=Math.max(m.position.x-hx-cam.x,0,cam.x-(m.position.x+hx)),dz=Math.max(m.position.z-hz-cam.z,0,cam.z-(m.position.z+hz)),d=Math.hypot(dx,dz);
  const fx=Math.sin(ES.yaw),fz=-Math.cos(ES.yaw),vx=m.position.x-cam.x,vz=m.position.z-cam.z,l=Math.hypot(vx,vz)||1;return{d,a:Math.acos(Math.max(-1,Math.min(1,(fx*vx+fz*vz)/l)))};}
function es3Msg(t){const e=esEl('es3tip');if(!e)return;e.textContent=t;e.classList.add('hot');clearTimeout(es3Msg.t);es3Msg.t=setTimeout(()=>{if(e){e.textContent=es3TipText();e.classList.remove('hot');}},2200);}
function es3TipText(){return ES.walk?TX('WASD andar · ratón mirar (clic para capturarlo) · Mayús correr · E o clic interactuar · Esc suelta el ratón','WASD walk · mouse look (click to capture) · Shift run · E or click interact · Esc frees the mouse','WASD gehen · Maus umsehen (Klick zum Erfassen) · Umschalt rennen · E oder Klick benutzen · Esc gibt die Maus frei'):TX('Arrastra para mirar · toca un punto brillante · 🚶 para caminar','Drag to look · tap a glowing marker · 🚶 to walk','Ziehen zum Umsehen · leuchtenden Punkt antippen · 🚶 zum Gehen');}
function es3Walk(){
  const now=performance.now(),dt=Math.min(.08,(now-(ES.wt||now))/1000);ES.wt=now;const pr=esEl('es3pr');
  if(!ES.walk||ES.go||(MGX&&!MGX.fps)){if(pr)pr.style.display='none';return false;}
  const k=ES.keys,cam=ES.cam,run=k.shift?1.9:1;let fw=(k.up||k.w?1:0)-(k.down||k.s?1:0),st=(k.d?1:0)-(k.a?1:0),tr=(k.right?1:0)-(k.left?1:0);
  if(tr){ES.yaw+=tr*1.9*dt;ES.focus=null;}
  if(fw||st){ES.focus=null;const sp=2.3*run*dt,fx=Math.sin(ES.yaw),fz=-Math.cos(ES.yaw),rx=Math.cos(ES.yaw),rz=Math.sin(ES.yaw);let mx=(fx*fw+rx*st),mz=(fz*fw+rz*st);const l=Math.hypot(mx,mz)||1;mx=mx/l*sp;mz=mz/l*sp;
    const nx=cam.position.x+mx,nz=cam.position.z+mz;if(!es3Blocked(nx,cam.position.z))cam.position.x=nx;if(!es3Blocked(cam.position.x,nz))cam.position.z=nz;
    ES.bob=(ES.bob||0)+sp*6;}
  ES.cx=cam.position.x;ES.cz=cam.position.z;
  if(MGX){if(pr)pr.style.display='none';return true;}
  /* indicador de interacción */
  let best=null,bd=9;for(const id in ES.hs){const h=ES.hs[id];if(!h.on)continue;const n=es3Near(id);if(n.d<=3.2&&n.a<1.25&&n.d<bd){bd=n.d;best=id;}}
  ES.use=best;if(pr){if(best){pr.style.display='block';pr.innerHTML='<kbd>E</kbd> '+esc(ES.hs[best].label);}else pr.style.display='none';}
  return true;}
function es3Key(e,down){if(!ES.on||!ES.cv)return;const t=e.target;if(t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName))return;
  const m={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'w',W:'w',s:'s',S:'s',a:'a',A:'a',d:'d',D:'d',Shift:'shift'}[e.key];
  if(m&&(ES.walk||(MGX&&MGX.drive))){ES.keys[m]=down;e.preventDefault();return;}
  if(down&&(e.key==='f'||e.key==='F')){ACT.eswalk();e.preventDefault();return;}
  if(down&&ES.walk&&(e.key==='e'||e.key==='E'||e.key==='Enter')&&ES.use&&!MGX&&!ES.go){e.preventDefault();es3Hotspot(ES.use);}}
function es3WalkSet(on){ES.walk=!!on;ES.keys={};const b=esEl('es3wk');if(b)b.classList.toggle('pri',ES.walk);const dp=esEl('es3dp');if(dp)dp.classList.toggle('on',ES.walk&&('ontouchstart' in window||navigator.maxTouchPoints>0));
  if(ES.walk){ES.go=null;clearTimeout(ES.gt);ES.focus=null;ES.cx=ES.cam.position.x;ES.cz=ES.cam.position.z;ES.pitch=Math.max(-.2,Math.min(.1,ES.pitch));}else{const pr=esEl('es3pr');if(pr)pr.style.display='none';}
  const t=esEl('es3tip');if(t)t.textContent=es3TipText();}
function es3Go(id,cb){const h=ES.hs[id];if(!h)return;ES.cx=h.stand[0];ES.cz=h.stand[1];ES.focus=h.focus;ES.go=id;clearTimeout(ES.gt);ES.gt=setTimeout(()=>{ES.go=null;cb&&cb();},950);}
function es3Loop(){
  if(!ES.r||!ES.cv||!ES.cv.isConnected){ES.raf=0;return;}
  ES.raf=requestAnimationFrame(es3Loop);const t=performance.now()/1000,cv=ES.cv,cam=ES.cam;
  if(cv.clientWidth&&(cv.width!==Math.round(cv.clientWidth*ES.r.getPixelRatio())||cv.height!==Math.round(cv.clientHeight*ES.r.getPixelRatio()))){ES.r.setSize(cv.clientWidth,cv.clientHeight,false);es3Fov();}
  const wk=es3Walk()||!!(MGX&&MGX.drive);if(!wk){cam.position.x+=(ES.cx-cam.position.x)*.07;cam.position.z+=(ES.cz-cam.position.z)*.07;}
  if(ES.focus&&!wk){const f=ES.focus,dx=f[0]-cam.position.x,dz=f[2]-cam.position.z;let ty=Math.atan2(dx,-dz);const two=Math.PI*2;ty=ty-Math.round((ty-ES.yaw)/two)*two;ES.yaw+=(ty-ES.yaw)*.1;
    const tp=Math.atan2(f[1]-1.62,Math.max(.5,Math.hypot(dx,dz)))*.8;ES.pitch+=(tp-ES.pitch)*.1;}
  ES.yaw+=ES.vy;ES.vy*=.93;cam.rotation.order='YXZ';cam.rotation.y=-ES.yaw;cam.rotation.x=ES.pitch+Math.sin(t*.5)*.005;{const jn=performance.now(),jd=Math.min(.05,(jn-(ES.jt||jn))/1000);ES.jt=jn;const F=es3Floor();ES.fl=F;ES.jy=ES.jy||0;if(ES.jy<F)ES.jy=F;if(ES.jy>F+.001||ES.jv>0){ES.jv=(ES.jv||0)-14*jd;ES.jy=Math.max(F,ES.jy+ES.jv*jd);if(ES.jy===F)ES.jv=0;}ES.jc=(ES.jc||0)+(ES.jy-(ES.jc||0))*.4;}
  cam.position.y=(MGX&&MGX.drive)?MGX.camY:1.62+(ES.jc||0)+Math.sin(t*.8)*.01+(ES.walk&&wk?Math.sin(ES.bob||0)*.022:0);{const el=esEl('es3');if(el)el.classList.toggle('mgon',!!(MGX&&!MGX.hud));}
  for(const id in ES.hs){const h=ES.hs[id];h.mk.visible=h.on&&!ES.go&&!(MGX&&(MGX.fps||MGX.drive));if(h.mk.visible){h.mk.rotation.y=t*1.6;h.mk.position.y=h.my+Math.sin(t*2+id.length)*.05;const s=ES.hov===id?1.5:1;h.mk.scale.set(s,s,s);}}
  for(const n of ES.anim)n.position.y=Math.sin(t*1.2+n.userData.ph)*.006;
  {const now=performance.now(),dt=Math.min(.1,(now-ES.clk)/1000);ES.clk=now;for(const m of ES.mix)m.update(dt);es3Roam(dt);if(MGX&&MGX.step)MGX.step(dt);}
  if(ES.tick)ES.tick(t);
  ES.r.render(ES.sc,cam);
}
/* ---------- apertura/cierre de la escena y panel ---------- */
const esEl=id=>document.getElementById(id);
function es3Panel(h){const p=esEl('es3p');if(p){p.innerHTML=h;p.scrollTop=0;}}
function es3Obj(t,sub){const o=esEl('es3o');if(o)o.innerHTML=`<b>${t}</b>${sub?`<span>${sub}</span>`:''}`;}
function es3Chips(){const b=esEl('es3bar');if(!b)return;b.innerHTML=Object.values(ES.hs).filter(h=>h.on).map(h=>`<button class="btn sm" data-act="eshot" data-id="${h.id}">${esc(h.label)}</button>`).join('');}
function es3On(ids){for(const id in ES.hs)ES.hs[id].on=ids.includes(id);es3Chips();}
function es3Actor(){return S.warriors.find(w=>w.id===ES.actor)||S.warriors[0];}
function es3ActorSel(){return `<label class="l">${TX('Quién actúa','Who acts','Wer handelt')} <select data-act="esact" data-chg="1">${S.warriors.filter(w=>w.w<4).map(w=>`<option value="${w.id}" ${w.id===ES.actor?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`;}
function es3Best(sk){let best=null;for(const w of S.warriors){if(w.w>=4)continue;const p=rpgCheck(w,sk,0).p;if(!best||p>best.p)best={w,p};}return best?best.w:S.warriors[0];}
function es3Roll(sk,df,w){w=w||es3Actor();const c=rpgCheck(w,sk,df||0);return Object.assign(rpgRoll(w,c),{p:c.p});}
/* resultado de un minijuego: éxito si la puntuación llega al umbral; si se queda cerca, la tirada del agente puede remachar */
function es3Judge(score,thr,sk,df){
  if(score>=thr)return {ok:true,saved:false};
  if(score>=thr*.6){const ev=es3Roll(sk,df);return {ok:ev.ok,saved:ev.ok,ev};}
  return {ok:false,saved:false};
}
function es3Open(e){
  if(!es3Init())return false;ES.on=true;ES.op=encOp(e.op)||{n:L3('Casino','Casino','Casino'),st:[]};ES.of=e;ES.ph=0;ES.d=null;ES.tick=null;ES.actor=ENC.actor||es3Best('apr').id;
  const el=document.createElement('div');el.id='es3';el.className='es3';
  el.innerHTML=`<div class="es3stage" id="es3st"><div class="es3top"><div id="es3o" class="es3o"></div><div class="es3btn"><button class="btn sm" id="es3wk" data-act="eswalk">${TX('🚶 Caminar','🚶 Walk','🚶 Gehen')}</button><button class="btn sm" data-act="esskip">${TX('Resolver con tiradas','Resolve with rolls','Mit Würfen lösen')}</button></div></div><div class="es3tip" id="es3tip">${TX('Arrastra para mirar · toca un punto brillante · 🚶 para caminar','Drag to look · tap a glowing marker · 🚶 to walk','Ziehen zum Umsehen · leuchtenden Punkt antippen · 🚶 zum Gehen')}</div><div class="es3pr" id="es3pr" data-act="esuse"></div><div class="es3dp" id="es3dp"><button data-k="up">▲</button><button data-k="left">◀</button><button data-k="down">▼</button><button data-k="right">▶</button></div><div class="es3mg" id="es3mg"></div></div>
  <div class="es3side" id="es3p"></div><div class="es3bar" id="es3bar"></div>`;
  document.body.appendChild(el);{const dp=el.querySelector('#es3dp');dp.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,on=v=>ev=>{ev.preventDefault();ES.keys[k]=v;};b.addEventListener('pointerdown',on(true));b.addEventListener('pointerup',on(false));b.addEventListener('pointerleave',on(false));b.addEventListener('pointercancel',on(false));});}esEl('es3st').insertBefore(ES.cv,esEl('es3st').firstChild);
  ES.sc.background=new THREE.Color('#06090d');
  ES.solid=[];ES.bnd=ES_BND[e.op]||null;ES.walk=false;ES.nolock=false;ES.keys={};ES.kd=ev=>es3Key(ev,true);ES.ku=ev=>es3Key(ev,false);document.addEventListener('keydown',ES.kd);document.addEventListener('keyup',ES.ku);
  ES_SC[e.op].build(e);
  GFX3.env&&GFX3.env(ES.r,ES.sc,'bay',.35);GFX3.mats&&GFX3.mats(ES.sc,ES.r,.35);
  ES.r.setSize(esEl('es3st').clientWidth||600,esEl('es3st').clientHeight||400,false);es3Fov();ES.raf=requestAnimationFrame(es3Loop);
  ES_SC[e.op].phase(0);es3WalkSet(true);return true;
}
function es3Close(){mgStop();if(ES.kd){document.removeEventListener('keydown',ES.kd);document.removeEventListener('keyup',ES.ku);ES.kd=ES.ku=null;}const el=esEl('es3');if(el)el.remove();es3Dispose();}
/* una fase termina: se anota y se enseña el resultado en el panel */
function es3PhaseEnd(ok,text,wound,stop){ES.stop=!!stop;
  const a=es3Actor();if(ok)ENC.ok++;else ENC.ko++;if(!ENC.log.includes(a.id))ENC.log.push(a.id);if(wound&&!ok)a.w=Math.min(5,a.w+1);
  const last=ES.ph>=2||ES.stop;es3On([]);if(ES.stop)text+=' '+TX('Sin lote no hay papeleo: el encargo termina aquí.','No lot, no paperwork: the job ends here.','Ohne Los keine Papiere: Der Auftrag endet hier.');
  es3Panel(`<h3>${ok?TX('Fase superada','Phase passed','Phase geschafft'):TX('Fase fallida','Phase failed','Phase gescheitert')}</h3><p class="${ok?'ok':'bad'}">${esc(text)}</p><div class="sub">${ENC.ok} ${TX('éxito(s)','success(es)','Erfolg(e)')} · ${ENC.ko} ${TX('fallo(s)','failure(s)','Fehlschlag/-schläge')}</div>
  <div class="btns last"><button class="btn pri" data-act="esnext">${last?TX('Terminar','Finish','Beenden'):TX('Siguiente fase','Next phase','Nächste Phase')}</button></div>`);
}
const ES_SC={};
/* panel de una opción del encargo: habilidad, probabilidad y lanzar su minijuego */
function es3OptPanel(i,mgName,intro){
  const a=es3Actor(),st=ES.op.st[ES.ph],o=st.o[i],c=rpgCheck(a,o[1],o[2]+ES.of.df);
  es3Panel(`<h3>${esc(LT(o[0]))}</h3><p class="sub">${intro}</p>${es3ActorSel()}<div class="sub">${SKL[o[1]][0]} · ${Math.round(c.p*100)} % · ${mgName}</div>
  <div class="btns last"><button class="btn pri" data-act="esrun" data-i="${i}">${TX('Empezar','Start','Los')} ▶</button><button class="btn" data-act="esback">${TX('Volver','Back','Zurück')}</button></div>`);
}
/* cierra una fase a partir de la puntuación del minijuego */
function es3OptEnd(i,res,thr){const a=es3Actor(),st=ES.op.st[ES.ph],o=st.o[i],j=es3Judge(res.score,thr,o[1],o[2]+ES.of.df);
  es3PhaseEnd(j.ok,LT(j.ok?st.ok:st.ko)+(j.saved?' '+TX('Tu agente lo remata con oficio.','Your agent saves it with skill.','Dein Agent rettet es mit Können.'):''),!!o[3]);}
const es3Lvl=(i)=>{const o=ES.op.st[ES.ph].o[i];return skillLevel(es3Actor(),o[1]);};
function es3Hotspot(id){const sc=ES_SC[ES.of.op];if(sc&&sc.hot)sc.hot(id);}
Object.assign(ACT,{
  esact(d,el){ES.actor=+el.value;const sc=ES_SC[ES.of.op];if(sc&&sc.refresh)sc.refresh();else if(sc&&sc.back)sc.back();},
  eshot(d){if(ES.go||MGX)return;es3Tap(d.id);},
  eswalk(){es3WalkSet(!ES.walk);},
  esuse(){if(ES.walk&&ES.use&&!MGX&&!ES.go)es3Hotspot(ES.use);},
  esrun(d){const sc=ES_SC[ES.of.op];if(sc&&sc.run)sc.run(+d.i);try{if(document.pointerLockElement===ES.cv&&!(MGX&&(MGX.look||MGX.fps)))document.exitPointerLock();}catch(_){}},
  esback(){const sc=ES_SC[ES.of.op];if(sc&&sc.back)sc.back();},
  esskip(){if(!ES.on)return;if(ES.d&&ES.d.casino){csLeave(false);return;}if(isHouse()){es3Close();ENC=null;cityBack();return;}es3Close();ENC.i=ES.ph;const st=encOp(ENC.of.op).st[ENC.i];ENC.actor=encActor(st.o[0],st.o[0][2]+ENC.of.df).id;ENC.pend=null;encStageView();},
  esnext(){ES.ph++;ENC.i=ES.ph;if(ES.ph>=3||ES.stop){if(isHouse()){houseFinish();return;}es3Close();encFinish();return;}ES_SC[ES.of.op].phase(ES.ph);}
});
/* ====== SALA DE SUBASTAS ====== */
const SUB_LOTS=[[L3('cajas de actuadores y un giróscopo de reserva','crates of actuators and a spare gyro','Kisten mit Aktuatoren und einem Ersatzgyro'),L3('Actuadores y giróscopo','Actuators and gyro','Aktuatoren und Gyro')],[L3('palés de blindaje ferrofibroso','pallets of ferro-fibrous armor','Paletten mit Ferrofibrit-Panzerung'),L3('Blindaje ferrofibroso','Ferro-fibrous armor','Ferrofibrit-Panzerung')],[L3('un cañón automático desmontado con munición','a dismantled autocannon with ammo','eine zerlegte Autokanone mit Munition'),L3('Cañón y munición','Cannon and ammo','Kanone und Munition')],[L3('bobinas de miómero y cableado de mech','myomer bundles and mech wiring','Myomer-Bündel und Mech-Verkabelung'),L3('Miómero y cableado','Myomer and wiring','Myomer und Kabel')],[L3('un motor de fusión reacondicionado','a refurbished fusion engine','ein überholter Fusionsreaktor'),L3('Motor de fusión','Fusion engine','Fusionsreaktor')]];
const SUB_FLAVOR={hi:['Material de primera: trazabilidad y poco uso.','Se nota que alguien lo mantuvo con cariño.','Piezas con sellos de fábrica intactos.'],mid:['Servible, con desgaste normal.','Nada del otro mundo, pero funciona.','Habrá que revisar un par de piezas.'],lo:['Mucho óxido; yo no pagaría mucho.','Parece canibalizado de varios chasis.','Tiene mala pinta: juntas resecas y soldaduras dudosas.']};
const isHouse=()=>!!(ES.d&&ES.d.house);
function subInit(e){
  if(e.house)return houseInit(e);
  const rnd=Math.random,mul=[.55,.9,1.5].sort(()=>rnd()-.5),names=[...SUB_LOTS].sort(()=>rnd()-.5).slice(0,3);
  const lots=['A','B','C'].map((k,i)=>{const T=Math.round(e.rew*(mul[i]+(rnd()-.5)*.2)*1.15/500)*500;return {k,T,desc:LT(names[i][0]),short:LT(names[i][1]),reads:[],start:Math.max(1000,Math.round(T*.2/500)*500)};});
  const mx=Math.max(...lots.map(l=>l.T));
  return {lots,acts:5,cap:Math.round(mx*.97/500)*500,chosen:null,best:mx};
}
function subRead(T,ok){const rnd=Math.random,c=ok?T*(.95+rnd()*.1):T*(rnd()<.5?.5+rnd()*.2:1.4+rnd()*.25),w=ok?.07:.11;return {lo:Math.round(c*(1-w)/500)*500,hi:Math.round(c*(1+w)/500)*500,c};}
function subFlavor(c,lots){const avg=lots.reduce((a,l)=>a+l.T,0)/lots.length,k=c>avg*1.25?'hi':c<avg*.8?'lo':'mid';return pick(SUB_FLAVOR[k]);}
function subSetScreen(l1,l2){if(!ES.scr)return;const g=ES.scr.g;g.fillStyle='#04100c';g.fillRect(0,0,512,256);g.fillStyle='#4dff9a';g.font='800 54px "Big Shoulders Display","Arial Narrow",sans-serif';g.textAlign='center';g.fillText(l1,256,100);g.fillStyle='#c8ff5a';g.font='700 36px "Share Tech Mono",monospace';g.fillText(l2,256,170);ES.scr.t.needsUpdate=true;}
ES_SC.subasta={
  build(e){
    const sc=ES.sc,M=es3Mat,D=ES.d=subInit(e);ES.d.lotsMesh=[];
    sc.fog=new THREE.Fog('#06090d',12,26);sc.add(new THREE.HemisphereLight(0xffe2bf,0x2a2e36,.95));
    const lampM=new THREE.MeshBasicMaterial({color:'#ffe6b0'});
    for(const [x,z,i] of [[-3,-4.5,1.8],[3,-4.5,1.8],[-3,-.5,1.5],[3,-.5,1.5]]){const l=new THREE.PointLight(0xffd9a0,i,10,1.5);l.position.set(x,3.2,z);sc.add(l);es3Add(sc,new THREE.CylinderGeometry(.22,.3,.08,14),lampM,x,3.4,z);}
    const fm=M('#ffffff',{map:br3Metal(5,5,'#4a4237','floor'),roughness:.8,metalness:.35}),wm=M('#ffffff',{map:br3Metal(4,2,'#5a5246'),roughness:.8,metalness:.3}),cm=M('#2a2d33',{roughness:.9});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(15,16),fm);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-2);sc.add(fl);
    const ce=new THREE.Mesh(new THREE.PlaneGeometry(15,16),cm);ce.rotation.x=Math.PI/2;ce.position.set(0,3.6,-2);sc.add(ce);
    es3Add(sc,es3B(15,3.6,.3),wm,0,1.8,-9.9);es3Add(sc,es3B(15,3.6,.3),wm,0,1.8,6);es3Add(sc,es3B(.3,3.6,16),wm,-7.4,1.8,-2);es3Add(sc,es3B(.3,3.6,16),wm,7.4,1.8,-2);
    for(const x of[-5.5,5.5])es3Add(sc,es3B(.5,3.6,.5),M('#2d3036',{roughness:.7}),x,1.8,-9.7);
    /* banner del fondo y pantalla del lote */
    const bn=es3Label(D.house?TX(D.ctx.out?'SUBASTA DE BOTÍN Y CHATARRA · ':'SUBASTA DE EXCEDENTES · ',D.ctx.out?'LOOT AND SCRAP AUCTION · ':'SURPLUS AUCTION · ',D.ctx.out?'BEUTE- UND SCHROTTAUKTION · ':'ÜBERSCHUSSAUKTION · ')+SYS[S.loc].n.toUpperCase():TX('SUBASTA DE EXCEDENTES MILITARES','MILITARY SURPLUS AUCTION','VERSTEIGERUNG MILITÄRISCHER ÜBERSCHÜSSE'),'#4dff9a',6,.75);bn.position.set(0,3.0,-9.7);sc.add(bn);
    const sct=br3Tex(512,256,()=>{}),scg=sct.image.getContext('2d');ES.scr={g:scg,t:sct};
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.2),new THREE.MeshBasicMaterial({map:sct}));scr.position.set(0,2.05,-9.7);sc.add(scr);subSetScreen(TX('EN ESPERA','STANDBY','BEREIT'),'—');
    /* estrado del subastador */
    const wood=M('#6b4a2c',{roughness:.6,metalness:.05});const pod=es3Set(sc,'podium',0,-7.3,0,1.3,'h');if(!pod){es3Add(sc,es3B(3.2,1.1,1.1),wood,0,.55,-7.4);es3Add(sc,es3B(3.4,.1,1.3),M('#3b2a18',{roughness:.5,metalness:.05}),0,1.12,-7.4);}
    es3Npc(sc,'#7a2630',0,-8.0,0,{model:'subastador',tint:'#ffffff'});if(!pod)es3Add(sc,es3B(.1,.06,.16),M('#2a1b0e'),.35,1.18,-7.2);
    /* sillas */
    const chair=(x,z)=>{if(es3Set(sc,'chair',x,z,Math.PI+(Math.random()-.5)*.25,.88,'h'))return;es3Add(sc,es3B(.45,.06,.45),M('#3a3f48',{roughness:.7}),x,.44,z);es3Add(sc,es3B(.45,.36,.06),M('#3a3f48',{roughness:.7}),x,.64,z+.22);es3Add(sc,es3B(.05,.42,.05),M('#1a1d22'),x,.21,z);};
    for(const z of[-3,-1.8,-.6,.6])for(const x of[-3,-1.8,-.6,.6,1.8,3])chair(x,z);
    /* rivales sentados con paleta */
    const seats=[[-1.8,-1.8,'#2d5a7a'],[1.8,-3,'#7a5a2d'],[3,-1.8,'#5a2d6a'],[-.6,-3,'#3a6a3a']];ES.pad={};
    seats.forEach(([x,z,c],i)=>{const n=es3Npc(sc,c,x,z,Math.PI,{sit:true,model:['veterano','postora','postorp','postorr'][i%4],anim:'sit',tint:'#ffffff'});n.userData.rest='sit';const pd=es3Add(sc,es3B(.28,.22,.02),M('#e8e8e8',{roughness:.5,metalness:0}),x,-9,z-.3);pd.userData.i=i;n.userData.pd=pd;ES.pad[i]={n,pd};});
    /* lotes en la pared izquierda */
    const zs=[-5.2,-2.9,-.6];
    D.lots.forEach((l,i)=>{const z=zs[i],q=l.T/D.best,rust=q<.7,col=rust?'#6a4a32':q<.95?'#5a6a52':'#4d6b45';
      es3Add(sc,es3B(2.1,.18,1.8),M('#3b3f46',{roughness:.8}),-6.1,.09,z);
      if(l.kind==='mech'||l.kind==='aero'||l.prop){houseLotMesh(sc,l,z,rust);}else{
      const cr1=es3Set(sc,'crate',-6.35,z-.35,.12,1.0,'w',.18);
      if(cr1){es3Set(sc,'crate',-5.8,z+.32,-.25,.85,'w',.18);es3Set(sc,'crate',-6.3,z-.3,.3,.8,'w',.18+.7);es3Set(sc,'drum',-5.55,z-.45,0,.85,'h',.18);}else{
      es3Add(sc,es3B(.9,.6,.8),M(col,{roughness:.8,metalness:.3}),-6.35,.48,z-.35);es3Add(sc,es3B(.8,.5,.7),M(rust?'#7a5436':'#667a5a',{roughness:.8,metalness:.3}),-5.8,.43,z+.3);es3Add(sc,es3B(.7,.45,.6),M(rust?'#5a3f2c':'#58704c',{roughness:.8,metalness:.3}),-6.3,1.0,z-.3);
      es3Add(sc,new THREE.CylinderGeometry(.22,.22,.9,14),M(rust?'#5c5148':'#8a949c',{roughness:.45,metalness:.7}),-5.7,.72,z-.25).rotation.z=Math.PI/2;}}
      const lb=es3Label(TX('LOTE ','LOT ','LOS ')+l.k,'#4dff9a',1.3,.33);lb.position.set(-7.22,2.1,z);lb.rotation.y=Math.PI/2;sc.add(lb);
      es3Hot('lot'+l.k,TX('Lote ','Lot ','Los ')+l.k,[-6.1,.7,z],[2.0,1.4,1.7],[-3.6,z+.4],[-6.1,.9,z]);});
    /* civiles agachados observando los lotes */
    ES.roam=[];const F=-Math.PI/2,wp=[[-4.6,-5.0,F],[-4.6,-4.1,F],[-4.6,-2.9,F],[-4.6,-1.8,F],[-4.6,-.6,F],[-3.0,-3.4,F],[-3.4,.6,F]];
    es3Roamer(es3Npc(sc,'#4a5a6a',-3.0,-3.4,F,{anim:'stand',model:'civil'}),wp,{delay:1,crouch:.5});es3Roamer(es3Npc(sc,'#6a5a4a',-3.4,.6,F,{anim:'stand',model:'mercader'}),wp,{delay:7,crouch:.35});es3Roamer(es3Npc(sc,'#3a4a6b',-4.6,-.6,F,{anim:'stand',model:'piloto'}),wp,{delay:13,crouch:.25});
    /* técnico y mostrador de registro */
    const tec=es3Best('tec');ES.d.tec=tec;es3Npc(sc,'#2d8a8a',-3.9,1.8,Math.PI*.75,{model:'tecnico',tint:'#ffffff'});if(!es3Set(sc,'crate',-3.5,1.95,.35,.55,'w'))es3Add(sc,es3B(.5,.3,.3),M('#a33',{roughness:.6}),-3.55,.15,1.9);
    es3Hot('tech',TX('Técnico','Technician','Techniker'),[-3.9,.9,1.8],[.9,1.8,.9],[-2.4,2.9],[-3.9,1.3,1.8]);
    if(!es3Set(sc,'desk',6.0,-.6,-Math.PI/2,2.5,'w')){es3Add(sc,es3B(1.2,1.0,2.6),wood,6.2,.5,-.6);es3Add(sc,es3B(1.3,.08,2.7),M('#3b2a18',{roughness:.5}),6.2,1.02,-.6);}
    es3Npc(sc,'#3a4f7a',7.05,-.6,-Math.PI/2,{model:'empleada',tint:'#ffffff'});
    if(!es3Set(sc,'crt',6.0,-.2,Math.PI/2,.55,'w',1.1))es3Add(sc,es3B(.5,.35,.04),M('#101820',{emissive:'#1b7a4a'}),5.9,1.25,-.2);
    es3Hot('desk',TX('Registro','Registry','Anmeldung'),[6.2,1.1,-.6],[1.4,1.6,2.8],[3.9,-.6],[6.2,1.2,-.6]);
    /* aduana */
    if(!es3Set(sc,'desk',6.0,-4.6,-Math.PI/2,2.5,'w')){es3Add(sc,es3B(1.2,1.0,2.6),M('#4a4f58',{roughness:.7}),6.2,.5,-4.6);es3Add(sc,es3B(1.3,.08,2.7),M('#2b3038',{roughness:.5}),6.2,1.02,-4.6);}else{es3Set(sc,'crate',6.0,-5.3,.4,.5,'w',1.12);es3Set(sc,'crate',5.9,-3.8,-.3,.42,'w',1.12);}
    es3Npc(sc,'#6a6a2d',7.05,-4.6,-Math.PI/2,{model:'inspectora',tint:'#ffffff'});es3Npc(sc,'#222',6.7,-6.6,-Math.PI/2,{model:'guardiad',tint:'#ffffff'});es3Npc(sc,'#222',6.7,-2.7,-Math.PI/2,{model:'guardiai',tint:'#ffffff'});
    const cl=es3Label(TX('ADUANA','CUSTOMS','ZOLL'),'#ffb23d',1.4,.34);cl.position.set(7.24,2.1,-4.6);cl.rotation.y=-Math.PI/2;sc.add(cl);
    es3Hot('customs',TX('Aduana','Customs','Zoll'),[6.2,1.1,-4.6],[1.4,1.6,2.8],[3.9,-4.6],[6.2,1.2,-4.6]);
    es3Hot('podium',TX('Estrado','Podium','Podium'),[0,1.0,-7.6],[3.4,2.0,1.4],[0,.6],[0,1.4,-7.6]);
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{for(const i in ES.pad){const p=ES.pad[i];if(p.up!=null){const k=p.up-t;const own=p.n.userData.char&&p.n.userData.char.userData.acts.levantar_paleta;p.pd.position.y=!own&&k>0?1.5:-9;if(k<=0)p.up=null;}}};
  },
  refresh(){const f=ES_SC.subasta.ph1;f&&f();},
  phase(i){ES.ph=i;ENC.i=i;[ES_SC.subasta.p1,ES_SC.subasta.p2,ES_SC.subasta.p3][i]();},
  /* ----- fase 1: tasar los lotes ----- */
  p1(){
    ES.d.phase=1;es3On(['lotA','lotB','lotC','tech','desk']);ES.cx=0;ES.cz=3.6;ES.focus=[-4,1,-3];
    es3Obj(TX('1/3 · Tasa los lotes','1/3 · Appraise the lots','1/3 · Lose schätzen'),TX('Acércate a los lotes o pregunta al técnico. Después regístrate para pujar por uno.','Go near the lots or ask the technician. Then register to bid on one.','Geh zu den Losen oder frag den Techniker. Melde dich dann für eines an.'));
    ES_SC.subasta.ph1=()=>ES_SC.subasta.p1panel();ES_SC.subasta.p1panel();
  },
  p1panel(){
    const D=ES.d,a=es3Actor();
    es3Panel(`<h3>${D.house?TX('Casa de subastas','Auction house','Auktionshaus'):esc(LT(ES.op.n))}</h3><p class="sub">${D.house?TX('Compras para tu unidad en '+SYS[S.loc].n+(D.ctx.fac?' ('+D.ctx.fac+')':''),'Buying for your unit on '+SYS[S.loc].n+(D.ctx.fac?' ('+D.ctx.fac+')':''),'Einkauf für deine Einheit auf '+SYS[S.loc].n+(D.ctx.fac?' ('+D.ctx.fac+')':'')):TX('Cliente','Client','Kunde')+': '+esc(ES.of.cl)} · ${D.house?TX('tus fondos','your funds','deine Mittel'):TX('límite de puja','bid limit','Gebotslimit')}: <b>${mgMoney(D.cap)}</b></p>${es3ActorSel()}
    <div class="sub">${TX('Acciones de inspección','Inspection actions','Prüfaktionen')}: <b>${D.acts}</b></div>
    ${D.lots.map(l=>`<div class="lotc"><b>${TX('Lote ','Lot ','Los ')}${l.k}</b> <span class="sub">${esc(l.short)}</span>${l.reads.length?l.reads.map(r=>`<div class="rd">${mgMoney(r.lo)}–${mgMoney(r.hi)} <em>${esc(r.who)}</em> · ${esc(r.t)}</div>`).join(''):`<div class="sub">${TX('Sin tasar.','Not appraised.','Nicht geschätzt.')}</div>`}</div>`).join('')}
    <p class="sub">${TX('Cada lectura es una tirada: a veces el ojo (o el técnico) se equivoca. Compara varias.','Each reading is a roll: sometimes the eye (or the tech) is wrong. Compare several.','Jede Einschätzung ist ein Wurf: Auge oder Techniker irren manchmal. Vergleiche mehrere.')}</p>`);
  },
  hot(id){
    const D=ES.d,sc=ES_SC.subasta;
    if(ES.ph===0){
      if(id==='desk'){
        es3Panel(`<h3>${TX('Mostrador de registro','Registration desk','Anmeldeschalter')}</h3><p class="sub">${TX('¿Por qué lote vas a pujar? Una vez registrado no hay vuelta atrás.','Which lot will you bid on? Once registered there is no going back.','Auf welches Los bietest du? Nach der Anmeldung gibt es kein Zurück.')}</p>
        ${D.lots.map(l=>`<button class="btn" style="width:100%;margin-top:6px;text-align:left" data-act="subreg" data-k="${l.k}"><b>${TX('Lote ','Lot ','Los ')}${l.k}</b> · ${esc(l.short)}<div class="sub">${l.reads.length?l.reads.map(r=>mgMoney(r.lo)+'–'+mgMoney(r.hi)).join(' · '):TX('sin tasar','not appraised','nicht geschätzt')} · ${TX('salida','start','Start')} ${mgMoney(l.start)}</div></button>`).join('')}
        <div class="btns"><button class="btn" data-act="subback">${TX('Volver','Back','Zurück')}</button></div>`);return;}
      if(id==='tech'){
        const t=D.tec;es3Panel(`<h3>${esc(t.name)}</h3><p class="sub">${TX('Técnico de la compañía. Le pides que mire un lote por dentro (Técnico nivel ','Company technician. You ask him to look a lot over inside (Tech level ','Techniker der Kompanie. Du lässt ihn ein Los innen prüfen (Technik Stufe ')}${skillLevel(t,'tec')}).</p>
        ${D.lots.map(l=>`<button class="btn" style="width:100%;margin-top:6px;text-align:left" data-act="subtec" data-k="${l.k}" ${D.acts<=0?'disabled':''}><b>${TX('Opinión sobre el lote ','Opinion on lot ','Meinung zu Los ')}${l.k}</b><div class="sub">${esc(l.short)} · ${Math.round(rpgCheck(t,'tec',0).p*100)} % ${TX('fiabilidad','reliability','Verlässlichkeit')}</div></button>`).join('')}
        <div class="btns"><button class="btn" data-act="subback">${TX('Volver','Back','Zurück')}</button></div>`);return;}
      const l=D.lots.find(x=>'lot'+x.k===id);if(l){const a=es3Actor();
        es3Panel(`<h3>${TX('Lote ','Lot ','Los ')}${l.k}</h3><p class="sub">${TX('Ves ','You see ','Du siehst ')}${esc(l.desc)}.</p>
        <button class="btn pri" style="width:100%" data-act="subeye" data-k="${l.k}" ${D.acts<=0?'disabled':''}>${TX('Tasar a ojo','Appraise by eye','Nach Augenmaß schätzen')} · ${esc(a.name)} · ${Math.round(rpgCheck(a,'apr',0).p*100)} %</button>
        <button class="btn" style="width:100%;margin-top:6px" data-act="subgo" data-id="tech" ${D.acts<=0?'disabled':''}>${TX('Pedir opinión al técnico','Ask the technician','Techniker fragen')}</button>
        ${l.reads.map(r=>`<div class="rd">${mgMoney(r.lo)}–${mgMoney(r.hi)} <em>${esc(r.who)}</em> · ${esc(r.t)}</div>`).join('')}<div class="btns"><button class="btn" data-act="subback">${TX('Volver','Back','Zurück')}</button></div>`);}
    }else if(ES.ph===2){
      if(id==='customs')ES_SC.subasta.customsPanel();
    }else if(ES.ph===1&&id==='podium'){ES_SC.subasta.startAuction();}
  },
  /* ----- fase 2: la puja ----- */
  p2(){
    const D=ES.d;es3On([]);D.phase=2;ES.cx=.6;ES.cz=.9;ES.focus=[0,1.3,-7.5];const l=D.lots.find(x=>x.k===D.chosen);subSetScreen(TX('LOTE ','LOT ','LOS ')+l.k,TX('Salida ','Start ','Start ')+mgMoney(l.start));
    es3Obj(TX('2/3 · La puja','2/3 · The bidding','2/3 · Die Versteigerung'),TX('Cuatro postores compiten. No superes tu límite ni el valor real del lote.','Four bidders compete. Do not exceed your limit or the lot’s real value.','Vier Bieter konkurrieren. Überschreite weder dein Limit noch den echten Wert.'));
    es3Panel(`<h3>${TX('Lote ','Lot ','Los ')}${l.k}</h3><p class="sub">${esc(l.desc)}</p>${es3ActorSel()}<div class="sub">${TX('Tus lecturas','Your readings','Deine Einschätzungen')}: ${l.reads.map(r=>mgMoney(r.lo)+'–'+mgMoney(r.hi)).join(' · ')||'—'}</div><div class="sub">${D.house?TX('Tus fondos','Your funds','Deine Mittel'):TX('Límite del cliente','Client limit','Kundenlimit')}: <b>${mgMoney(D.cap)}</b></div>
    <p class="sub">${TX('Regatear usa Negociación; el farol y leer a los postores usan Actuación del agente.','Haggling uses Negotiation; bluffing and reading the bidders use the agent’s Acting.','Feilschen nutzt Verhandlung; Bluff und Bieter lesen nutzen Schauspiel.')}</p>
    <div class="btns last"><button class="btn pri" data-act="substart">${TX('Levantar la paleta ▶','Raise the paddle ▶','Paddel heben ▶')}</button></div>`);
  },
  startAuction(){
    const D=ES.d,l=D.lots.find(x=>x.k===D.chosen),a=es3Actor();
    const lvl=skillLevel(a,'neg')+skillLevel(a,'act'),st=aucInit(l.T,l.start,D.cap,{hold:Math.min(.5,lvl*.03)});D.st=st;
    es3Panel(`<h3>${TX('Subasta en curso','Auction in progress','Versteigerung läuft')}</h3><p class="sub">${esc(a.name)}</p>`);
    mgAuction({dock:1,title:TX('Lote ','Lot ','Los ')+l.k+' · '+l.short,st,roll:sk=>es3Roll(sk,0),onBid:w=>{if(w==='you')return;const p=ES.pad[w];if(p){p.up=performance.now()/1000+1.4;es3Cheer(p.n);}}},res=>{
      D.res=res;const ok=res.score>=1||(res.score>=.6&&es3Roll('neg',0).ok);const T=l.T;
      const txt=res.won?(res.paid<=T?TX('Te llevas el lote por '+mgMoney(res.paid)+': una ganga (valía '+mgMoney(T)+').','You win the lot for '+mgMoney(res.paid)+': a bargain (worth '+mgMoney(T)+').','Du bekommst das Los für '+mgMoney(res.paid)+' (Wert '+mgMoney(T)+').'):TX('Te lo llevas por '+mgMoney(res.paid)+', pero valía '+mgMoney(T)+': pagas de más.','You win it for '+mgMoney(res.paid)+', but it was worth '+mgMoney(T)+': you overpay.','Du bekommst es für '+mgMoney(res.paid)+', Wert '+mgMoney(T)+': zu viel bezahlt.')):TX('Otro postor se queda el lote.','Another bidder takes the lot.','Ein anderer Bieter erhält das Los.');
      es3PhaseEnd(isHouse()?res.won:ok&&res.won,txt,false,!res.won);});
  },
  /* ----- fase 3: papeles y aduana ----- */
  p3(){
    ES.d.phase=3;es3On(['customs']);ES.cx=3.2;ES.cz=-3.4;ES.focus=[6.2,1.2,-4.6];
    es3Obj(TX('3/3 · Papeles y aduana','3/3 · Papers and customs','3/3 · Papiere und Zoll'),TX('Acércate a la ventanilla de aduana y elige cómo sacar el lote del planeta.','Go to the customs window and choose how to ship the lot off-world.','Geh zum Zollschalter und wähle, wie du das Los ausführst.'));
    es3Panel(`<h3>${TX('Aduana','Customs','Zoll')}</h3><p class="sub">${TX('Toca el mostrador de aduana (o el botón de abajo).','Tap the customs counter (or the button below).','Tippe den Zollschalter an (oder die Schaltfläche unten).')}</p>`);
    es3Chips();
  },
  customsPanel(){
    const a=es3Actor(),st=ES.op.st[2];
    es3Panel(`<h3>${TX('Ventanilla de aduana','Customs window','Zollschalter')}</h3><p class="sub">${ES.d.house?TX('Formaliza la compra: si algo falla pagarás una tasa extra.','Complete the purchase: if something fails you pay an extra fee.','Schließe den Kauf ab: Bei Problemen zahlst du eine Zusatzgebühr.'):esc(LT(st.x))}</p>${es3ActorSel()}
    ${st.o.map((o,i)=>{const c=rpgCheck(a,o[1],o[2]+ES.of.df);return `<button class="btn" style="width:100%;margin-top:8px;text-align:left" data-act="subpap" data-i="${i}"><b>${esc(LT(o[0]))}</b><div class="sub">${SKL[o[1]][0]} · ${Math.round(c.p*100)} % · ${i?TX('minijuego: sellos al ritmo','minigame: timed stamps','Minispiel: Stempel im Takt'):TX('minijuego: encuentra los errores','minigame: spot the errors','Minispiel: Fehler finden')}</div></button>`;}).join('')}`);
  }
};
Object.assign(ACT,{
  subback(){if(ES.ph===0)ES_SC.subasta.p1panel();else if(ES.ph===2)ES_SC.subasta.customsPanel();},
  subgo(d){es3Tap(d.id);},
  subeye(d){const D=ES.d,l=D.lots.find(x=>x.k===d.k);if(D.acts<=0)return;D.acts--;const a=es3Actor(),ev=es3Roll('apr',0,a),r=subRead(l.T,ev.ok);l.reads.push({lo:r.lo,hi:r.hi,who:a.name+' ('+SKL.apr[0]+')',t:subFlavor(r.c,D.lots)});ES_SC.subasta.hot('lot'+l.k);},
  subtec(d){const D=ES.d,l=D.lots.find(x=>x.k===d.k);if(D.acts<=0)return;D.acts--;const t=D.tec,ev=es3Roll('tec',0,t),r=subRead(l.T,ev.ok);l.reads.push({lo:r.lo,hi:r.hi,who:t.name+' ('+SKL.tec[0]+')',t:subFlavor(r.c,D.lots)});ES_SC.subasta.hot('tech');},
  subreg(d){const D=ES.d;if(D.house&&!houseFits(D.lots.find(x=>x.k===d.k)))return toast(TX('No tienes sitio para ese lote (almacén o hangar llenos).','No room for that lot (warehouse or hangar full).','Kein Platz für dieses Los (Lager oder Hangar voll).'));D.chosen=d.k;const l=D.lots.find(x=>x.k===d.k),ok=D.house||l.T>=D.best*.8;es3On([]);
    es3PhaseEnd(ok,D.house?TX('Te registras para el lote '+l.k+' y recibes tu paleta de postor.','You register for lot '+l.k+' and get your bidder paddle.','Du meldest dich für Los '+l.k+' an und erhältst dein Bieterpaddel.'):ok?TX('Has elegido bien: el lote '+l.k+' es de lo mejor de la sala.','Good pick: lot '+l.k+' is among the best in the hall.','Gute Wahl: Los '+l.k+' gehört zu den besten.'):TX('Has elegido mal: el lote '+l.k+' valía mucho menos que otro de la sala.','Poor pick: lot '+l.k+' was worth far less than another in the hall.','Schlechte Wahl: Los '+l.k+' war viel weniger wert als ein anderes.'),false);},
  substart(){ES_SC.subasta.startAuction();},
  subpap(d){const a=es3Actor(),st=ES.op.st[2],o=st.o[+d.i],df=o[2]+ES.of.df,lvl=skillLevel(a,o[1]);
    const fin=(res,thr)=>{const j=es3Judge(res.score,thr,o[1],df);if(ES.d.house)ES.d.pfail=!j.ok;es3PhaseEnd(j.ok,(ES.d.house?(j.ok?TX('Papeles en regla: el lote es tuyo.','Papers in order: the lot is yours.','Papiere in Ordnung: Das Los gehört dir.'):TX('El funcionario retiene el trámite: tendrás que pagar una tasa del 15 % extra.','The clerk holds up the paperwork: you will pay an extra 15 % fee.','Der Beamte hält den Vorgang auf: Du zahlst 15 % Gebühr extra.')):(j.ok?LT(st.ok):LT(st.ko)))+(j.saved?' '+TX('Tu agente lo remata con oficio.','Your agent saves it with skill.','Dein Agent rettet es mit Können.'):'')+(!j.ok&&o[3]?'':''),!!o[3]);};
    if(+d.i===0)mgSpot({n:3,time:24+lvl*2,hint:lvl>=3?1:0,title:LT(o[0])},res=>fin(res,1));
    else mgStamp({rounds:3,margin:lvl,speed:1.5+ES.of.df*.25,title:LT(o[0])},res=>fin(res,.67));}
});

/* ====== OFICINA ENEMIGA (HACKEO) ====== */
function hkLed(col){const m=new THREE.MeshBasicMaterial({color:col});m.userData.c=new THREE.Color(col);ES.leds.push(m);return m;}
function hkScreen(lines,col){return br3Tex(256,160,(g,W,H)=>{g.fillStyle='#03121a';g.fillRect(0,0,W,H);g.fillStyle=col||'#4dff9a';g.font='11px "Share Tech Mono",monospace';for(let i=0;i<12;i++){let t='';const n=6+Math.floor(Math.random()*18);for(let k=0;k<n;k++)t+=Math.random()<.2?' ':'0123456789ABCDEF'[Math.floor(Math.random()*16)];g.globalAlpha=.4+Math.random()*.6;g.fillText(t,8,16+i*12);}g.globalAlpha=1;if(lines){g.fillStyle=col||'#4dff9a';g.font='800 24px "Big Shoulders Display","Arial Narrow",sans-serif';g.fillText(lines,10,H-16);}});}
ES_SC.hack={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};ES.leds=[];ES.guards=[];
    sc.fog=new THREE.Fog('#050a10',10,28);sc.add(new THREE.HemisphereLight(0x8fb8ff,0x10151c,.55));
    const wm=M('#ffffff',{map:br3Metal(4,2,'#2c3743'),roughness:.8,metalness:.3}),fm=M('#ffffff',{map:br3Metal(5,5,'#1e2833','floor'),roughness:.7,metalness:.4});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(16,18),fm);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-3);sc.add(fl);
    const ce=new THREE.Mesh(new THREE.PlaneGeometry(16,18),M('#161b22',{roughness:.9}));ce.rotation.x=Math.PI/2;ce.position.set(0,3.4,-3);sc.add(ce);
    es3Add(sc,es3B(16,3.4,.3),wm,0,1.7,-12);es3Add(sc,es3B(16,3.4,.3),wm,0,1.7,6);es3Add(sc,es3B(.3,3.4,18),wm,-8,1.7,-3);es3Add(sc,es3B(.3,3.4,18),wm,8,1.7,-3);
    /* luces frías de oficina (tubos) */
    const tube=new THREE.MeshBasicMaterial({color:'#bfe3ff'});
    for(const [x,z,i] of [[-3,3,1.2],[3,3,1.2],[-3,-1,1],[3,-1,1]]){es3Add(sc,es3B(1.6,.05,.25),tube,x,3.3,z);const l=new THREE.PointLight(0x9fcfff,i,9,1.6);l.position.set(x,3.1,z);sc.add(l);}
    /* mesas con monitores */
    const desk=(x,z)=>{es3Add(sc,es3B(1.5,.06,.8),M('#454c55',{roughness:.6}),x,.74,z);es3Add(sc,es3B(.06,.74,.7),M('#2a2f36'),x-.7,.37,z);es3Add(sc,es3B(.06,.74,.7),M('#2a2f36'),x+.7,.37,z);
      const m=new THREE.Mesh(new THREE.PlaneGeometry(.5,.32),new THREE.MeshBasicMaterial({map:hkScreen(null,pick(['#4dff9a','#3cd8ff','#ffb23d']))}));m.position.set(x,1.08,z-.15);sc.add(m);es3Add(sc,es3B(.54,.36,.03),M('#10151a'),x,1.08,z-.18);
      es3Add(sc,es3B(.4,.02,.14),M('#1a1e24'),x,.78,z+.12);};
    for(const z of[1.2,-1.4])for(const x of[-5,-2.5,2.5,5])desk(x,z);
    /* recepción con terminal físico */
    es3Add(sc,es3B(2.6,1.05,.9),M('#3a4350',{roughness:.5}),4.6,.52,4.4);if(!es3Set(sc,'crt',4.6,4.35,0,.75,'w',1.05))es3Add(sc,es3B(.5,.34,.04),M('#101820',{emissive:'#1b7a4a'}),4.6,1.28,4.15);es3Npc(sc,'#52606f',3.0,3.7,Math.PI*.25,{});
    es3Hot('term',TX('Terminal de recepción','Reception terminal','Empfangsterminal'),[4.6,1.15,4.4],[2.6,1.6,1.1],[3.0,5.2],[4.6,1.25,4.4]);
    /* armario de red */
    if(!es3Set(sc,'rack',-7.4,2.8,Math.PI/2,2.0,'h')){es3Add(sc,es3B(.6,2.0,1.0),M('#2b3138',{roughness:.5,metalness:.5}),-7.5,1.0,2.8);for(let k=0;k<8;k++){const lm=hkLed(k%3?'#4dff9a':'#ffb23d');es3Add(sc,es3B(.04,.04,.7),lm,-7.18,.5+k*.16,2.8);}}
    const rl=es3Label(TX('RED · INFRAESTRUCTURA','NETWORK · INFRA','NETZ · INFRA'),'#3cd8ff',1.5,.34);rl.position.set(-7.84,2.4,2.8);rl.rotation.y=Math.PI/2;sc.add(rl);
    es3Hot('router',TX('Armario de red','Network cabinet','Netzschrank'),[-7.5,1.0,2.8],[.8,2.2,1.4],[-5.6,2.8],[-7.5,1.2,2.8]);
    /* sala de servidores tras cristal */
    const gl=new THREE.Mesh(es3B(15,2.4,.06),new THREE.MeshStandardMaterial({color:'#7fd0ff',transparent:true,opacity:.14,roughness:.05,metalness:.2}));gl.position.set(0,1.4,-4.2);sc.add(gl);es3Add(sc,es3B(15,.12,.1),M('#1b2128'),0,2.6,-4.2);es3Add(sc,es3B(15,.12,.1),M('#1b2128'),0,.1,-4.2);
    const rack=(x)=>{if(es3Set(sc,'rack',x,-11.1,0,2.2,'h'))return;es3Add(sc,es3B(1.0,2.2,.9),M('#161b21',{roughness:.45,metalness:.6}),x,1.1,-11.3);for(let k=0;k<12;k++){const lm=hkLed(['#4dff9a','#3cd8ff','#ffb23d'][k%3]);es3Add(sc,es3B(.7,.03,.02),lm,x,.3+k*.16,-10.83);}};
    for(const x of[-6,-4.2,-2.4,-.6,1.2,3,4.8,6.6])rack(x);
    const bl=new THREE.PointLight(0x3cd8ff,1.6,12,1.4);bl.position.set(0,2.4,-8);sc.add(bl);
    es3Hot('server',TX('Rack principal','Main rack','Hauptrack'),[-.6,1.1,-11.2],[2.4,2.2,1.2],[-.6,-7.4],[-.6,1.2,-11.3]);
    /* consolas de la sala */
    es3Add(sc,es3B(1.6,.9,.8),M('#262c34',{roughness:.5}),-3.8,.45,-8.4);const cs=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),new THREE.MeshBasicMaterial({map:hkScreen(TX('COPIA','COPY','KOPIE'),'#3cd8ff')}));cs.position.set(-3.8,1.25,-8.82);sc.add(cs);
    es3Hot('copy',TX('Consola de copia','Copy console','Kopierkonsole'),[-3.8,.9,-8.4],[1.8,1.6,1.1],[-3.8,-6.2],[-3.8,1.1,-8.4]);
    es3Add(sc,es3B(1.6,.9,.8),M('#262c34',{roughness:.5}),3.8,.45,-8.4);const ls=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),new THREE.MeshBasicMaterial({map:hkScreen(TX('REGISTROS','LOGS','PROTOKOLLE'),'#ffb23d')}));ls.position.set(3.8,1.25,-8.82);sc.add(ls);
    es3Hot('logs',TX('Terminal de registros','Log terminal','Protokollterminal'),[3.8,.9,-8.4],[1.8,1.6,1.1],[3.8,-6.2],[3.8,1.1,-8.4]);
    /* salida */
    es3Add(sc,es3B(.2,2.3,1.5),M('#1b2128',{roughness:.6}),7.85,1.15,-1.0);const ex=es3Label(TX('SALIDA','EXIT','AUSGANG'),'#4dff9a',1.1,.3);ex.position.set(7.68,2.55,-1.0);ex.rotation.y=-Math.PI/2;sc.add(ex);
    es3Hot('exit',TX('Salida trasera','Back exit','Hinterausgang'),[7.6,1.1,-1.0],[.7,2.3,1.7],[5.6,-1.0],[7.8,1.2,-1.0]);
    /* guardias */
    ES.guards=[es3Npc(sc,'#1f2a3a',-2,2.4,Math.PI/2,{anim:'walk',tint:'#a8b4c8'}),es3Npc(sc,'#1f2a3a',2,-3,-Math.PI/2,{anim:'walk',tint:'#a8b4c8'})];
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{ES.leds.forEach((m,i)=>{const on=Math.sin(t*3+i*1.7)>-.3;m.color.copy(m.userData.c).multiplyScalar(on?1:.18);});
      ES.guards[0].position.x=Math.sin(t*.35)*5;ES.guards[0].rotation.y=Math.cos(t*.35)>0?Math.PI/2:-Math.PI/2;ES.guards[1].position.x=Math.sin(t*.3+2)*5.5;ES.guards[1].rotation.y=Math.cos(t*.3+2)>0?Math.PI/2:-Math.PI/2;};
  },
  phase(i){ES.ph=i;ENC.i=i;const st=ES.op.st[i],names=[['router','term'],['server','copy'],['logs','exit']][i];
    ES.cx=0;ES.cz=4.6;ES.focus=[0,1.4,-6];es3On(names);
    es3Obj(['1/3 · '+TX('Entra en la red','Get into the network','Ins Netz einbrechen'),'2/3 · '+TX('Rompe el cifrado','Break the encryption','Verschlüsselung brechen'),'3/3 · '+TX('Salir sin dejar rastro','Leave no trace','Spurlos verschwinden')][i],LT(st.x)+' '+TX('Toca el punto brillante del método que prefieras.','Tap the glowing marker for the method you prefer.','Tippe den Punkt der gewünschten Methode an.'));
    ES_SC.hack.back();},
  back(){ES.lastHot=null;const st=ES.op.st[ES.ph];es3Panel(`<h3>${esc(LT(ES.op.n))}</h3><p class="sub">${esc(LT(st.x))}</p>${es3ActorSel()}${st.o.map((o,i)=>`<div class="lotc"><b>${esc(LT(o[0]))}</b><div class="sub">${SKL[o[1]][0]} · ${Math.round(rpgCheck(es3Actor(),o[1],o[2]+ES.of.df).p*100)} %</div></div>`).join('')}<p class="sub">${TX('Acércate a un punto brillante del escenario o usa los botones de abajo.','Go to a glowing marker or use the buttons below.','Geh zu einem leuchtenden Punkt oder nutze die Schaltflächen unten.')}</p>`);},
  hot(id){const m={router:0,term:1,server:0,copy:1,logs:0,exit:1}[id];
    const intro={router:TX('Te acercas al armario de red: el cortafuegos se ataca desde aquí. Hay que volver a conectar los cables a sus puertos.','You reach the network cabinet: the firewall is attacked from here. The cables must be re-patched to their ports.','Du erreichst den Netzschrank: Von hier aus wird die Firewall angegriffen. Die Kabel müssen an die richtigen Ports.'),
      term:TX('El terminal de recepción tiene un cierre físico que hay que forzar al ritmo justo.','The reception terminal has a physical lock to pick with perfect timing.','Das Empfangsterminal hat ein physisches Schloss, das im richtigen Takt geknackt werden muss.'),
      server:TX('Descifrar el contenido del rack: adivina el código antes de que se agoten los intentos.','Decrypt the rack contents: guess the code before you run out of tries.','Rackinhalt entschlüsseln: Errate den Code, bevor die Versuche ausgehen.'),
      copy:TX('Volcado rápido sin abrir: hay que afinar el canal, el ritmo y el cifrado para no dejar rastro.','Quick unopened dump: tune channel, rate and cipher to leave no trace.','Schneller Dump ohne Öffnen: Kanal, Rate und Chiffre abstimmen, um keine Spur zu hinterlassen.'),
      logs:TX('Borra tu rastro en los registros de acceso antes de que acabe el tiempo.','Erase your trail in the access logs before time runs out.','Lösche deine Spur in den Zugriffsprotokollen, bevor die Zeit abläuft.'),
      exit:TX('Cruza la planta esquivando a los guardias hasta la salida trasera.','Cross the floor dodging the guards to the back exit.','Durchquere die Etage an den Wachen vorbei bis zum Hinterausgang.')}[id];
    const mg={router:TX('minijuego: parchear el armario','minigame: patch the cabinet','Minispiel: Schrank verkabeln'),term:TX('minijuego: forzar el cierre','minigame: lock picking','Minispiel: Schloss knacken'),server:TX('minijuego: descifrado','minigame: decryption','Minispiel: Entschlüsselung'),copy:TX('minijuego: afinar el volcado','minigame: tune the dump','Minispiel: Dump abstimmen'),logs:TX('minijuego: borrar registros','minigame: scrub logs','Minispiel: Protokolle löschen'),exit:TX('minijuego: sigilo','minigame: stealth','Minispiel: Schleichen')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.hack.hot(ES.lastHot):ES_SC.hack.back();},
  run(i){
    const a=es3Actor(),o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['router','term','server','copy','logs','exit'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='router')mgWire({title,n:5,time:26+lvl,fails:2+Math.floor(lvl/2),intro:TX('Reconecta los cables del armario de red a sus puertos antes de que salte la alarma: cada borne con su pareja.','Re-patch the network cabinet cables to their ports before the alarm trips: each terminal to its match.','Stecke die Kabel des Netzwerkschranks auf die richtigen Ports, bevor der Alarm anschlägt: jede Klemme zu ihrem Gegenstück.')},r=>end(r,1));
    else if(key==='term')mgStamp({title,btn:TX('Forzar','Pick','Knacken'),rounds:3,margin:lvl,speed:1.5+df*.25,intro:TX('Fuerza el cierre: pulsa cuando la ganzúa esté en la zona verde. Tres pines.','Pick the lock: press when the pick is in the green zone. Three pins.','Schloss knacken: Drücke, wenn der Dietrich in der grünen Zone ist. Drei Stifte.')},r=>end(r,.67));
    else if(key==='server')mgCode({title,tries:7+Math.floor(lvl/2)},r=>end(r,1));
    else if(key==='copy')mgTune({title,n:3,range:34-df*4+lvl,names:[TX('Canal','Channel','Kanal'),TX('Ritmo','Rate','Rate'),TX('Cifrado','Cipher','Chiffre')],ok:TX('Volcar','Dump','Dumpen'),intro:TX('Ajusta el canal, el ritmo y el cifrado del volcado hasta que la señal sea limpia y nadie lo note.','Tune the channel, rate and cipher of the dump until the signal is clean and no one notices.','Stimme Kanal, Rate und Chiffre des Dumps ab, bis das Signal sauber ist und niemand es bemerkt.')},r=>end(r,1));
    else if(key==='logs')mgLogs({title,n:4,time:20+lvl*2},r=>end(r,1));
    else mgStealth({title,lives:1+Math.floor(lvl/3)},r=>end(r,.6));
  }
};

/* ====== PLANTA DE REPARACIÓN SABOTEADA ====== */
ES_SC.sabot={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};ES.fire=[];
    sc.fog=new THREE.Fog('#1a1612',9,26);sc.add(new THREE.HemisphereLight(0xffd9a8,0x2a221a,1.15));
    const wm=M('#ffffff',{map:br3Metal(4,2,'#4a4237'),roughness:.85,metalness:.25}),fm=M('#ffffff',{map:br3Metal(5,5,'#3a352d','floor'),roughness:.8,metalness:.3});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(18,18),fm);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-3);sc.add(fl);
    const ce=new THREE.Mesh(new THREE.PlaneGeometry(18,18),M('#1c1915',{roughness:.9}));ce.rotation.x=Math.PI/2;ce.position.set(0,5,-3);sc.add(ce);
    es3Add(sc,es3B(18,5,.3),wm,0,2.5,-12);es3Add(sc,es3B(18,5,.3),wm,0,2.5,6);es3Add(sc,es3B(.3,5,18),wm,-9,2.5,-3);es3Add(sc,es3B(.3,5,18),wm,9,2.5,-3);
    for(const [x,z] of [[-4,2],[4,2],[-4,-6],[4,-6]]){const l=new THREE.PointLight(0xffc98a,2.6,14,1.4);l.position.set(x,4.4,z);sc.add(l);es3Add(sc,es3B(1.2,.1,.3),new THREE.MeshBasicMaterial({color:'#ffd9a0'}),x,4.9,z);}
    /* mecha en reparación sobre el caballete */
    const gr=M('#5b6470',{roughness:.6,metalness:.6});es3Add(sc,es3B(1.4,.5,3),M('#3a3f46'),-4.5,.25,-5);{const mg=es3Set(sc,'@Meshy_AI_Olive_Green_Battle_Mech_20260622_texture',-4.5,-5,.5,4.4,'h');if(mg)mg.position.y+=.5;else{es3Add(sc,es3B(.9,2.4,.9),gr,-4.5,1.7,-5);es3Add(sc,es3B(1.6,1.4,1.4),gr,-4.5,3.4,-5);}}
    /* generador quemado */
    const gen=M('#26221e',{roughness:.9,metalness:.3});if(!es3Set(sc,'gen',4.8,-6,.3,2.3,'w'))es3Add(sc,es3B(2,1.5,1.4),gen,4.8,.75,-6);es3Add(sc,es3B(.5,1.2,.5),M('#15120f'),5.4,2.1,-6.2);
    const fire=new THREE.PointLight(0xff6a1a,1.8,6,1.6);fire.position.set(4.8,1.8,-5.2);sc.add(fire);ES.fire.push(fire);
    const sm=M('#ff8a2a',{emissive:'#ff5a10',emissiveIntensity:1.6,roughness:.5});es3Add(sc,es3B(.5,.12,.5),sm,4.4,1.55,-5.5);es3Add(sc,es3B(.3,.1,.3),sm,5.2,1.55,-5.6);
    es3Hot('debris',TX('Generador reventado','Blown generator','Zerstörter Generator'),[4.8,1.0,-6],[2.4,1.8,1.6],[3.2,-2.6],[4.8,1.2,-6]);
    /* banco de herramientas */
    if(!es3Set(sc,'bench',-6.5,1.2,0,2.8,'w')){es3Add(sc,es3B(2.6,.08,.9),M('#5a4630',{roughness:.6}),-6.5,.95,1.0);es3Add(sc,es3B(.08,.95,.8),M('#2a2f36'),-7.7,.47,1.0);es3Add(sc,es3B(.08,.95,.8),M('#2a2f36'),-5.3,.47,1.0);
    for(const [dx,c] of [[-.8,'#c2453a'],[-.2,'#3a7ac2'],[.5,'#d9a53a'],[1.0,'#7a8590']])es3Add(sc,es3B(.28,.1,.12),M(c),-6.5+dx,1.04,1.0);}
    es3Set(sc,'drum',7.6,-9.8,0,1.0,'h');es3Set(sc,'drum',8.4,-9.4,0,1.0,'h');es3Set(sc,'sandbag',-3.4,-.6,.1,2.4,'w');
    es3Hot('bench',TX('Banco de herramientas','Tool bench','Werkbank'),[-6.5,1.0,1.0],[2.8,1.4,1.2],[-4.6,3.2],[-6.5,1.0,1.0]);
    /* cajas y escondite */
    const cr=M('#6a5636',{roughness:.8});for(const [x,z,s,ry] of [[1.6,-9,1.4,.15],[3,-9.4,1.7,-.2],[2.2,-9.6,1.1,.5]])if(!es3Set(sc,'crate',x,z,ry,s*1.1,'w'))es3Add(sc,es3B(s,s,s),cr,x,s/2,z);
    es3Hot('culprit',TX('Tras las cajas','Behind the crates','Hinter den Kisten'),[2.3,1.2,-9],[3.4,2.2,1.6],[1.0,-4.2],[2.3,1.3,-9.2]);
    es3Hot('cover',TX('Parapeto del puente grúa','Crane gantry cover','Deckung am Kranträger'),[-1.5,1.0,-2],[1.4,2,1.4],[-1.5,-0.4],[2.3,1.3,-9.2]);
    if(!es3Set(sc,'barrera',-1.5,-2,0,1.6,'w'))es3Add(sc,es3B(1.2,1.1,.5),M('#4a4f58',{roughness:.6}),-1.5,.55,-2);
    /* empleado nervioso y la calle */
    const emp=es3Npc(sc,'#7a8a5a',-1.8,-8,0,{model:'mercader',anim:'stand',tint:'#d8d2b0'});ES.emp=emp;
    es3Hot('worker',TX('Empleado nervioso','Nervous employee','Nervöser Angestellter'),[-1.8,1.1,-8],[1.6,2.2,1.6],[-1.8,-4.4],[-1.8,1.2,-8]);
    es3Add(sc,es3B(.2,3.6,3),M('#1b1815'),8.85,1.8,3);const dl=es3Label(TX('CALLE','STREET','STRASSE'),'#ffb23d',1.0,.3);dl.position.set(8.68,3.2,3);dl.rotation.y=-Math.PI/2;sc.add(dl);
    es3Npc(sc,'#6b4a2b',7.4,1.2,-Math.PI/2,{model:'civil',anim:'stand'});es3Npc(sc,'#3a4a6b',7.4,3.0,-Math.PI/2-.3,{model:'piloto',anim:'stand',tint:'#ffffff'});es3Npc(sc,'#552f2f',7.0,4.4,-Math.PI/2+.4,{model:'mercader',anim:'stand'});
    es3Hot('street',TX('Gente de la calle','Street people','Leute von der Straße'),[7.4,1.1,2.8],[1.8,2.2,4.2],[4.8,2.8],[7.8,1.2,2.8]);
    /* el culpable: se muestra en la fase 3 */
    ES.cul=es3Npc(sc,'#552222',2.3,-8.4,Math.PI,{model:'piloto',anim:'stand',tint:'#e8c8c8'});ES.cul.visible=false;
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{ES.fire.forEach((f,i)=>{f.intensity=1.5+Math.sin(t*9+i)*.5+Math.sin(t*23)*.25;});};
  },
  phase(i){ES.ph=i;ENC.i=i;const st=ES.op.st[i],names=[['debris','bench'],['worker','street'],['culprit','cover']][i];
    if(ES.cul)ES.cul.visible=i===2;if(ES.emp)ES.emp.visible=i===1||i===0;
    ES.cx=1;ES.cz=5.2;ES.focus=[0,1.4,-6];es3On(names);
    es3Obj(['1/3 · '+TX('La escena del sabotaje','The sabotage scene','Der Tatort'),'2/3 · '+TX('Tirar del hilo','Follow the lead','Der Spur folgen'),'3/3 · '+TX('Acorralar al culpable','Corner the culprit','Den Täter stellen')][i],LT(st.x)+' '+TX('Toca el punto brillante del método que prefieras.','Tap the glowing marker for the method you prefer.','Tippe den Punkt der gewünschten Methode an.'));
    ES_SC.sabot.back();},
  back(){ES_SC.hack.back();},
  hot(id){const m={debris:0,bench:1,worker:0,street:1,culprit:0,cover:1}[id];
    const intro={debris:TX('Entre los restos del generador hay huellas, marcas de herramienta y relojes parados. Ordena qué pasó y a qué hora.','Among the generator wreckage lie tool marks, prints and stopped clocks. Work out what happened and when.','Zwischen den Generatortrümmern liegen Werkzeugspuren und stehengebliebene Uhren. Finde heraus, was wann geschah.'),
      bench:TX('Alguien ha tocado este banco. Fíjate en lo que no pertenece a una planta de reparación.','Someone has been at this bench. Spot what does not belong in a repair plant.','Jemand war an dieser Werkbank. Finde, was nicht in eine Reparaturanlage gehört.'),
      worker:TX('Está sudando y esquiva tu mirada. Lee su estado y elige el tono: presionar, calmar o poner pruebas sobre la mesa.','He is sweating and avoids your eyes. Read his state and choose the tone: push, calm him, or lay the evidence down.','Er schwitzt und weicht deinem Blick aus. Lies seinen Zustand und wähle den Ton: Druck, Beruhigung oder Beweise.'),
      street:TX('La gente de fuera ve más de lo que dice. Cada uno se abre de una forma distinta.','The people outside see more than they say. Each opens up differently.','Die Leute draußen sehen mehr, als sie sagen. Jeder öffnet sich anders.'),
      culprit:TX('Está tras las cajas y no va a rendirse. Reacciona a sus embestidas en la dirección correcta.','He is behind the crates and will not give up. Meet his lunges in the right direction.','Er steckt hinter den Kisten und gibt nicht auf. Reagiere auf seine Angriffe in der richtigen Richtung.'),
      cover:TX('Desde el parapeto puedes encañonarle: dispara en el instante justo, ni antes ni después.','From the cover you can draw down on him: fire at exactly the right moment, not before.','Aus der Deckung kannst du ihn bedrohen: Schieß genau im richtigen Moment, nicht früher.')}[id];
    const mg={debris:TX('minijuego: reconstruir los hechos','minigame: reconstruct events','Minispiel: Hergang rekonstruieren'),bench:TX('minijuego: lo que no encaja','minigame: the odd one out','Minispiel: Was nicht passt'),worker:TX('minijuego: interrogatorio','minigame: interrogation','Minispiel: Verhör'),street:TX('minijuego: sonsacar','minigame: coax it out','Minispiel: Aushorchen'),culprit:TX('minijuego: combate','minigame: fight','Minispiel: Kampf'),cover:TX('minijuego: duelo de puntería','minigame: draw duel','Minispiel: Duell')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.sabot.hot(ES.lastHot):ES_SC.sabot.back();},
  run(i){
    const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['debris','bench','worker','street','culprit','cover'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='debris')mgOrder({title,n:5+(df>0?1:0),time:28+lvl*3,hint:lvl>=3?1:0},r=>end(r,.8));
    else if(key==='bench')mgOdd({title,time:22+lvl*2},r=>end(r,.8));
    else if(key==='worker')mgTalk({title,intro:TX('Interrógale con dureza o con tacto: acierta el tono varias veces antes de equivocarte demasiado.','Question him hard or gently: hit the right tone several times before slipping too often.','Verhöre ihn hart oder behutsam: Triff mehrmals den richtigen Ton, bevor du zu oft danebenliegst.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'😰',t:TX('Suda y evita tu mirada.','He sweats and avoids your eyes.','Er schwitzt und weicht deinem Blick aus.')},{e:'😢',t:TX('Parece a punto de llorar.','He looks about to cry.','Er wirkt, als würde er gleich weinen.')},{e:'😏',t:TX('Sonríe con desprecio: se cree a salvo.','He smirks: he thinks he is safe.','Er grinst verächtlich: Er fühlt sich sicher.')}],
      tones:[TX('Presionar','Push him','Unter Druck setzen'),TX('Tranquilizar','Calm him','Beruhigen'),TX('Poner pruebas','Show evidence','Beweise vorlegen')]},r=>end(r,1));
    else if(key==='street')mgTalk({title,intro:TX('Nadie habla delante de todos. Averigua cómo se abre cada uno.','Nobody talks in front of a crowd. Find out how each one opens up.','Niemand redet vor allen. Finde heraus, wie sich jeder öffnet.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'🤐',t:TX('Calla en cuanto hay gente cerca.','He shuts up when people are near.','Er schweigt, sobald Leute nahe sind.')},{e:'💰',t:TX('Mira de reojo tu cartera.','He eyes your wallet.','Er schielt auf deine Geldbörse.')},{e:'🍺',t:TX('Lleva un rato mirando un vaso vacío.','He has stared at an empty glass a while.','Er starrt schon länger auf ein leeres Glas.')}],
      tones:[TX('Hablar bajo, aparte','Talk low, aside','Leise, abseits reden'),TX('Pagar la información','Pay for it','Die Information bezahlen'),TX('Invitar a una copa','Buy a drink','Einen Drink ausgeben')]},r=>end(r,1));
    else if(key==='culprit')mgDuel({title,mode:'melee',rounds:5,lvl,intro:TX('Se lanza contra ti. Pulsa la flecha que indica hacia dónde ataca para pararlo.','He charges you. Press the arrow showing where he attacks to block it.','Er stürmt auf dich zu. Drücke den Pfeil, der zeigt, wohin er angreift.')},r=>end(r,.6));
    else mgFps({title,kind:'gun',n:6,df,time:45,intro:TX('Los saboteadores te disparan desde detrás de las cajas. Asoman un instante: abátelos antes de que disparen.','The saboteurs fire from behind the crates. They pop up for an instant: take them down before they shoot.','Die Saboteure schießen hinter den Kisten hervor. Sie tauchen kurz auf: Schalte sie aus, bevor sie schießen.')},r=>end(r,.6));
  }
};

/* ====== PUESTO DE CONTROL FRONTERIZO ====== */
ES_SC.contra={
  build(e){
    const sc=ES.sc,M=es3Mat;ES.d={};ES.sirens=[];
    sc.background=cm6Sky('#0b1018');sc.fog=new THREE.Fog('#0b1018',12,40);sc.add(new THREE.HemisphereLight(0x9fb4d8,0x3a3a30,1.5));
    const as=M('#ffffff',{map:br3Metal(5,5,'#2a2d31','floor'),roughness:.9,metalness:.1}),dirt=M('#3b3a32',{roughness:1});
    cmGround(sc,9,34,'#34373c',-6).position.y=.004;cmGround(sc,60,40,'#5a4c36',-8).position.y=-.02;
    for(let k=0;k<7;k++)es3Add(sc,es3B(.16,.01,1.6),new THREE.MeshBasicMaterial({color:'#c8b840'}),0,.01,5-k*3.4);
    /* farolas */
    for(const [x,z] of [[-4.8,3],[4.8,0],[-4.8,-5],[4.8,-9]]){es3Add(sc,es3B(.12,4.6,.12),M('#2a2f36'),x,2.3,z);es3Add(sc,es3B(.7,.07,.07),M('#2a2f36'),x+(x<0?.35:-.35),4.58,z);es3Add(sc,new THREE.SphereGeometry(.2,14,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffe2a8'}),x+(x<0?.7:-.7),4.52,z).rotation.x=Math.PI;const l=new THREE.PointLight(0xffd9a0,2.2,13,1.4);l.position.set(x+(x<0?.5:-.5),4.3,z);sc.add(l);}
    /* barrera, garita y cartel */
    if(!es3Set(sc,'barrera',1.4,-6.4,0,6.2,'w')){es3Add(sc,es3B(.5,1.3,.5),M('#8a8f96'),-4,.65,-6.4);es3Add(sc,es3B(.5,1.3,.5),M('#8a8f96'),4.2,.65,-6.4);
    const arm=es3Add(sc,es3B(8.2,.16,.16),M('#c33'),0,1.15,-6.4);for(let k=0;k<6;k++)es3Add(sc,es3B(.6,.17,.17),M('#f2f2f2'),-3.3+k*1.35,1.15,-6.4);}
    es3Set(sc,'jeep',-4.6,-8.8,Math.PI/2+.3,3.1,'w');
    if(!es3Set(sc,'booth',6.4,-7.2,-Math.PI/2,2.3,'w')){es3Add(sc,es3B(2.4,2.6,2.2),M('#4a5058',{roughness:.7}),6.4,1.3,-7.2);es3Add(sc,es3B(2.0,1.0,.06),new THREE.MeshStandardMaterial({color:'#9fd8ff',transparent:true,opacity:.35,roughness:.1}),6.4,1.7,-6.1);}
    const sg=es3Label(TX('FRONTERA · CONTROL','BORDER · CHECKPOINT','GRENZE · KONTROLLE'),'#ffb23d',3.2,.8);sg.position.set(0,4.5,-6.6);sc.add(sg);es3Add(sc,es3B(.2,4.5,.2),M('#2a2f36'),-1.7,2.25,-6.6);es3Add(sc,es3B(.2,4.5,.2),M('#2a2f36'),1.7,2.25,-6.6);
    for(const [x,c] of [[5.4,'#ff2a2a'],[7.4,'#2a6aff']]){const l=new THREE.PointLight(c==='#ff2a2a'?0xff2020:0x2060ff,0,9,1.5);l.position.set(x,2.9,-6.2);sc.add(l);ES.sirens.push(l);es3Add(sc,new THREE.CylinderGeometry(.13,.16,.22,14),new THREE.MeshBasicMaterial({color:c}),x,2.7,-6.2);es3Add(sc,new THREE.CylinderGeometry(.03,.03,.5,6),M('#2a2f36'),x,2.45,-6.2);}
    /* camión con carga */
    if(!es3Set(sc,'camion',3.5,-.6,-Math.PI/2,5.2,'w')){const tc=M('#3a5a7a',{roughness:.5,metalness:.4});es3Add(sc,es3B(2.2,1.9,1.7),tc,2.4,1.1,-2.4);es3Add(sc,es3B(2.4,2.5,4.4),M('#6b6f58',{roughness:.7,metalness:.3}),2.4,1.6,.7);
    for(const [x,z] of [[1.2,-2.4],[3.6,-2.4],[1.2,1.4],[3.6,1.4]])es3Add(sc,new THREE.CylinderGeometry(.45,.45,.3,16),M('#141416'),x,.45,z).rotation.z=Math.PI/2;
    es3Add(sc,es3B(1.9,.7,.06),M('#7aa8c8',{roughness:.1,metalness:.6}),2.4,1.6,-3.27);}
    es3Hot('truck',TX('Tu camión','Your truck','Dein Laster'),[3.5,1.4,-.6],[2.6,2.6,5.4],[.6,2.6],[3.5,1.3,-1.4]);
    /* taller de falsificación y vestuario */
    es3Set(sc,'shack',-11.6,1.0,Math.PI/2,6.2,'w');es3Set(sc,'tent',-8.6,-3.4,Math.PI/2,4.2,'w');
    if(!es3Set(sc,'desk',-6.95,2.2,Math.PI/2,2.3,'w')){es3Add(sc,es3B(1.1,.08,2.2),M('#5a4630',{roughness:.6}),-6.9,.95,2.2);es3Add(sc,es3B(.08,.95,2.0),M('#2a2f36'),-7.4,.47,2.2);es3Add(sc,es3B(.08,.95,2.0),M('#2a2f36'),-6.4,.47,2.2);}
    es3Add(sc,es3B(.6,.02,.8),M('#e8e4d4'),-6.8,1.0,1.8);es3Add(sc,es3B(.5,.02,.7),M('#d8d4c4'),-6.9,1.0,2.7);es3Add(sc,es3B(.1,.12,.1),M('#b33'),-6.4,1.04,2.2);
    const wl=new THREE.PointLight(0xffe0a0,1.8,7,1.5);wl.position.set(-6,2.5,2);sc.add(wl);
    es3Hot('desk',TX('Mesa de falsificación','Forger’s desk','Fälschertisch'),[-6.9,1.0,2.2],[1.6,1.4,2.8],[-4.2,2.2],[-6.9,1.0,2.2]);
    for(let k=0;k<3;k++){const dm=es3Set(sc,'dummy',-7.1,-1.2-k*.9,Math.PI/2,1.75,'h');if(dm){const cl=['#3a4a2a','#2a3a5a','#4a2a2a'][k],jm=M(cl,{roughness:.95}),zz=-1.2-k*.9;es3Add(sc,new THREE.CylinderGeometry(.19,.16,.6,14),jm,-7.1,1.28,zz);es3Add(sc,new THREE.SphereGeometry(.2,12,8),jm,-7.1,1.56,zz).scale.set(1,.45,.8);for(const sg of[-1,1]){const ar=es3Add(sc,new THREE.CylinderGeometry(.06,.05,.5,8),jm,-7.1,1.28,zz+sg*.27);ar.rotation.x=sg*.18;}es3Add(sc,new THREE.CylinderGeometry(.17,.18,.34,14),M('#1f2228',{roughness:.9}),-7.1,.85,zz);es3Add(sc,es3B(.04,.2,.01),M('#d8c060',{metalness:.7}),-7.0,1.35,zz+.1);}else{es3Add(sc,es3B(.5,1.4,.12),M(['#3a4a2a','#2a3a5a','#4a2a2a'][k],{roughness:.9}),-7.4,1.25,-1.2-k*.7);}}
    es3Add(sc,new THREE.CylinderGeometry(.03,.03,3.4,8),M('#8a8f96',{metalness:.6}),-7.7,1.9,-2.1).rotation.x=Math.PI/2;
    es3Hot('uniform',TX('Percha de uniformes','Uniform rack','Uniformständer'),[-7.4,1.2,-2.4],[1.0,2.0,3.6],[-4.6,-2.4],[-7.4,1.3,-2.4]);
    /* escondite */
    es3Set(sc,'crate',-5.6,-10.0,.2,1.3,'w');es3Set(sc,'crate',-4.4,-10.3,-.3,1.1,'w');cm6Up(es3Set(sc,'crate',-5.1,-10.1,.5,1.0,'w'),1.15);es3Set(sc,'sandbag',-3.3,-9.2,.3,2.2,'w');es3Set(sc,'drum',-6.6,-9.6,0,1.0,'h');es3Set(sc,'drum',-6.9,-10.4,0,1.0,'h');
    /* vallado y arbolado del paso fronterizo */
    {const lk=br3Tex(128,128,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='rgba(170,176,184,.85)';g.lineWidth=2;for(let i=-H;i<W+H;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+H,H);g.stroke();g.beginPath();g.moveTo(i+H,0);g.lineTo(i,H);g.stroke();}});lk.wrapS=lk.wrapT=THREE.RepeatWrapping;lk.repeat.set(20,1.5);
    for(const sx of[-1,1]){const fn=new THREE.Mesh(new THREE.PlaneGeometry(40,2.4),new THREE.MeshBasicMaterial({map:lk,transparent:true,side:THREE.DoubleSide,depthWrite:false}));fn.rotation.y=Math.PI/2;fn.position.set(sx*11,1.2,-8);sc.add(fn);for(let z=-26;z<=10;z+=4)es3Add(sc,new THREE.CylinderGeometry(.05,.06,2.5,6),M('#3a3f46',{metalness:.5}),sx*11,1.25,z);}
    for(const [x,z,k] of[[-14,-3,1.5],[-15,-12,1.7],[14,-4,1.5],[15,-14,1.8],[-13,-22,1.6],[13,-22,1.6],[-16,4,1.4],[16,3,1.5]])cmTree(sc,x,z,k);
    es3Set(sc,'house',-17,-18,.3,7,'w');es3Set(sc,'shack',17,-20,-.4,5,'w');}
    es3Hot('hide',TX('Escondite tras la barrera','Hideout past the barrier','Versteck hinter der Schranke'),[-5.0,.9,-10],[3.4,2.2,2.2],[-3.2,-4.0],[-5,1,-10]);
    /* personal del puesto */
    ES.insp=es3Npc(sc,'#2a3a5a',1.6,-7.6,0,{model:'inspectora',tint:'#ffffff'});
    es3Npc(sc,'#222',-2.6,-7.4,0,{model:'guardiad',tint:'#ffffff'});es3Npc(sc,'#222',3.2,-7.0,Math.PI,{model:'guardiai',tint:'#ffffff'});
    es3Hot('inspector',TX('Inspectora','Inspector','Inspektorin'),[1.6,1.1,-7.6],[1.8,2.2,1.6],[-.4,-2.8],[1.6,1.3,-7.6]);
    es3Hot('booth',TX('Ventanilla de la garita','Booth window','Schalter der Wachstube'),[6.4,1.4,-6.2],[2.4,2.2,1.6],[4.4,-3.2],[6.4,1.5,-6.4]);
    for(const id in ES.hs){const h=ES.hs[id];h.my=h.mk.position.y;}
    ES.tick=t=>{ES.sirens.forEach((l,i)=>{l.intensity=ES.ph===2?Math.max(0,Math.sin(t*8+i*Math.PI))*3.5:0;});};
  },
  phase(i){ES.ph=i;ENC.i=i;const st=ES.op.st[i],names=[['desk','uniform'],['inspector','booth'],['truck','hide']][i];
    ES.cx=-1.2;ES.cz=5.8;ES.focus=[0,1.4,-6];es3On(names);
    es3Obj(['1/3 · '+TX('Una identidad para la carga','An identity for the cargo','Eine Identität für die Fracht'),'2/3 · '+TX('El control','The checkpoint','Die Kontrolle'),'3/3 · '+TX('Algo sale mal','Something goes wrong','Etwas geht schief')][i],LT(st.x)+' '+TX('Toca el punto brillante del método que prefieras.','Tap the glowing marker for the method you prefer.','Tippe den Punkt der gewünschten Methode an.'));
    ES_SC.contra.back();},
  back(){ES_SC.hack.back();},
  hot(id){const m={desk:0,uniform:1,inspector:0,booth:1,truck:0,hide:1}[id];
    const intro={desk:TX('Compara tu falsificación con el documento auténtico y marca todo lo que delataría el engaño antes de que se acabe el tiempo.','Compare your forgery with the genuine document and mark everything that would give it away before time runs out.','Vergleiche deine Fälschung mit dem echten Dokument und markiere alles, was sie verraten würde, bevor die Zeit abläuft.'),
      uniform:TX('Con el uniforme puesto solo falta convencer al guardia: lee su estado y elige el tono.','Once in uniform you only have to convince the guard: read his state and pick the tone.','In Uniform musst du nur noch den Wachposten überzeugen: Lies seinen Zustand und wähle den Ton.'),
      inspector:TX('Tienes que parecer aburrido y tranquilo. Lee a la inspectora y responde con el tono que toca.','You must look bored and calm. Read the inspector and answer in the right tone.','Du musst gelangweilt und ruhig wirken. Lies die Inspektorin und antworte im passenden Ton.'),
      booth:TX('Hay que deslizar el sobre justo cuando el guardia mira hacia otro lado. Elige el momento.','Slip the envelope across just when the guard looks away. Pick the moment.','Schiebe den Umschlag genau dann durch, wenn der Wachposten wegsieht. Wähle den Moment.'),
      truck:TX('Te persiguen: esquiva lo que te lancen en el sentido correcto hasta cruzar.','You are being chased: dodge what they throw at you in the right direction until you are across.','Du wirst verfolgt: Weiche in die richtige Richtung aus, bis du drüben bist.'),
      hide:TX('Escóndete tras la barrera, esquivando las linternas de la patrulla.','Hide beyond the barrier, dodging the patrol’s flashlights.','Versteck dich hinter der Schranke und weiche den Taschenlampen der Patrouille aus.')}[id];
    const mg={desk:TX('minijuego: comparar documentos','minigame: compare documents','Minispiel: Dokumente vergleichen'),uniform:TX('minijuego: convencer','minigame: persuade','Minispiel: Überzeugen'),inspector:TX('minijuego: mantener la calma','minigame: stay calm','Minispiel: Ruhe bewahren'),booth:TX('minijuego: el sobre','minigame: the envelope','Minispiel: der Umschlag'),truck:TX('minijuego: huida','minigame: getaway','Minispiel: Flucht'),hide:TX('minijuego: sigilo','minigame: stealth','Minispiel: Schleichen')}[id];
    ES.lastHot=id;es3OptPanel(m,mg,intro);},
  refresh(){ES.lastHot?ES_SC.contra.hot(ES.lastHot):ES_SC.contra.back();},
  run(i){
    const o=ES.op.st[ES.ph].o[i],lvl=es3Lvl(i),df=ES.of.df,key=['desk','uniform','inspector','booth','truck','hide'][ES.ph*2+i],end=(r,t)=>es3OptEnd(i,r,t),title=LT(o[0]);
    if(key==='desk')mgSpot({title,n:3+(df>0?1:0),time:28+lvl*3,hint:lvl>=3?1:0,intro:TX('Compara el documento original (izquierda) con tu falsificación (derecha) y marca las líneas que no coinciden.','Compare the original (left) with your forgery (right) and mark the lines that differ.','Vergleiche das Original (links) mit deiner Fälschung (rechts) und markiere abweichende Zeilen.')},r=>end(r,1));
    else if(key==='uniform')mgTalk({title,intro:TX('El guardia desconfía: acierta el tono varias veces antes de levantar sospechas.','The guard is wary: hit the right tone several times before raising suspicion.','Der Wachposten ist misstrauisch: Triff mehrmals den richtigen Ton, bevor er Verdacht schöpft.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'🧐',t:TX('Mira tu insignia con lupa.','He studies your badge closely.','Er mustert dein Abzeichen genau.')},{e:'😴',t:TX('Apenas levanta la vista del turno.','He barely looks up from the roster.','Er schaut kaum von der Dienstliste auf.')},{e:'😤',t:TX('Está de mal humor y quiere terminar.','He is in a foul mood and wants to be done.','Er hat schlechte Laune und will fertig werden.')}],
      tones:[TX('Mostrar la orden firmada','Show the signed order','Den unterschriebenen Befehl zeigen'),TX('Hablar de rutina','Talk routine','Von Routine sprechen'),TX('Dar la razón y ser breve','Agree and keep it brief','Zustimmen und sich kurz fassen')]},r=>end(r,1));
    else if(key==='inspector')mgTalk({title,intro:TX('Cada pregunta pide un tono distinto: contesta sin dudar.','Each question needs a different tone: answer without hesitating.','Jede Frage verlangt einen anderen Ton: Antworte ohne Zögern.'),target:4,fails:3+Math.floor(lvl/3),hint:lvl>=2?2:0,
      states:[{e:'🤨',t:TX('«¿Qué lleva ahí?»','“What are you carrying?”','„Was haben Sie geladen?“')},{e:'🙂',t:TX('«Mal día para conducir, ¿eh?»','“Rough day to drive, huh?”','„Mieser Tag zum Fahren, was?“')},{e:'📋',t:TX('«Enséñeme los papeles.»','“Show me your papers.”','„Zeigen Sie mir Ihre Papiere.“')}],
      tones:[TX('Responder seguro','Answer firmly','Sicher antworten'),TX('Charlar y reír','Chat and laugh','Plaudern und lachen'),TX('Entregar los papeles','Hand them over','Papiere übergeben')]},r=>end(r,1));
    else if(key==='booth')mgStamp({title,btn:TX('Entregar','Hand over','Übergeben'),rounds:3,margin:lvl,speed:1.6+df*.25,intro:TX('Pulsa cuando el guardia esté mirando a otro lado (zona verde). Tres sobres.','Press when the guard looks away (green zone). Three envelopes.','Drücke, wenn der Wachposten wegsieht (grüne Zone). Drei Umschläge.')},r=>end(r,.67));
    else if(key==='truck')mgDrive({title,mode:'flee',df,time:30,intro:TX('Te persiguen dos coches. Conduce desde el volante: esquiva el tráfico, no dejes que te embistan y despístalos (o resiste hasta que se rindan).','Two cars are after you. Drive from the wheel: dodge traffic, do not let them ram you and shake them off (or hold out until they give up).','Zwei Wagen jagen dich. Fahre am Steuer: Weiche dem Verkehr aus, lass dich nicht rammen und schüttle sie ab (oder halte durch, bis sie aufgeben).')},r=>end(r,.67));
    else mgStealth({title,lives:1+Math.floor(lvl/3)},r=>end(r,.6));
  }
};
/* entrada: encargos con escena 3D */
{const _go=ACT.encgo;ACT.encgo=function(d){
  const e=encOffers().find(x=>x.id==d.id);
  if(e&&!B&&!SB&&!FC&&es3Can(e.op)){ENC={of:e,i:0,ok:0,ko:0,pend:null,used:false,log:[],actor:null};closeModal();
    if(es3Open(e))return;ENC=null;}
  return _go.call(this,d);};}
