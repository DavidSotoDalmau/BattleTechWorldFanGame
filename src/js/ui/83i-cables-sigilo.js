/* ====== MINIJUEGOS EN 3D: PUENTEAR UN CIRCUITO Y CRUZAR SIN SER VISTO ======
   mgWire: un panel con bornes colgado frente a la cámara; pulsas un borne de la izquierda y su pareja de la derecha y se tiende
   el cable (sustituye al de botones en todas las escenas). mgSneak: cruzas andando un campo con barreras de escáner que barren
   el suelo; solo debes pasar cuando la franja roja se aparta. */
const _mgWire2D=mgWire;
mgWire=function(p,done){
  if(typeof ES==='undefined'||!ES.on||!ES.cv||!ES.sc||typeof THREE==='undefined')return _mgWire2D(p,done);
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),n=p.n||5,T=(p.time||24)*1000,fails=p.fails||3,
    cols=p.cols||['#ff5a42','#ffb23d','#4dff9a','#3cd8ff','#b07aff','#ff7ac8'],lab=p.labels||[],M=es3Mat,$=id=>document.getElementById(id);
  const prev={walk:!!ES.walk,pitch:ES.pitch},addedCam=!cam.parent;if(addedCam)sc.add(cam);
  let started=false,over=false,t=0,errs=0,sel=-1;const doneSet=new Set(),to=[],cables=[];
  const R=mgxShuf(Array.from({length:n},(_,i)=>i));
  const panel=new THREE.Group();panel.position.set(0,-.02,-1.65);cam.add(panel);
  const pw=1.5,ph=.34+n*.17;
  const bg=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshStandardMaterial({color:'#12181c',roughness:.8,metalness:.4}));panel.add(bg);
  const fr=new THREE.Mesh(new THREE.PlaneGeometry(pw+.06,ph+.06),new THREE.MeshBasicMaterial({color:'#3a4a52'}));fr.position.z=-.004;panel.add(fr);
  /* pistas de la placa */
  const tr=br3Tex(512,256,(g,W,H)=>{g.fillStyle='rgba(0,0,0,0)';g.clearRect(0,0,W,H);g.strokeStyle='rgba(120,200,160,.25)';g.lineWidth=2;for(let i=0;i<14;i++){g.beginPath();g.moveTo(Math.random()*W,Math.random()*H);g.lineTo(Math.random()*W,Math.random()*H);g.stroke();}g.fillStyle='rgba(120,200,160,.35)';g.font='700 18px monospace';g.fillText('BUS-A  PANEL 7',16,30);});
  const trm=new THREE.Mesh(new THREE.PlaneGeometry(pw*.98,ph*.98),new THREE.MeshBasicMaterial({map:tr,transparent:true}));trm.position.z=.002;panel.add(trm);
  const term=[];const ys=i=>ph/2-.2-i*(ph-.4)/Math.max(1,n-1);
  const mkT=(side,i,idx)=>{const x=side*.55,y=ys(idx),g=new THREE.Group();g.position.set(x,y,.01);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.03,18),M('#2a2f36',{metalness:.7}));base.rotation.x=Math.PI/2;g.add(base);
    const cap=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.04,18),new THREE.MeshStandardMaterial({color:cols[i%cols.length],emissive:cols[i%cols.length],emissiveIntensity:.5,roughness:.4}));cap.rotation.x=Math.PI/2;cap.position.z=.02;cap.userData.t={side,i};g.add(cap);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.09,.012,6,20),new THREE.MeshBasicMaterial({color:'#fff'}));ring.position.z=.02;ring.visible=false;g.add(ring);
    if(lab[i]){const lt=br3Tex(256,64,(c,W,H)=>{c.fillStyle='#cfe';c.font='700 34px system-ui';c.textAlign=side<0?'right':'left';c.textBaseline='middle';c.fillText(String(lab[i]).slice(0,10),side<0?W-6:6,H/2);});const lp=new THREE.Mesh(new THREE.PlaneGeometry(.3,.075),new THREE.MeshBasicMaterial({map:lt,transparent:true}));lp.position.set(side<0?-.22:.22,0,.01);g.add(lp);}
    panel.add(g);term.push({side,i,cap,ring,g});};
  for(let k=0;k<n;k++){mkT(-1,k,k);mkT(1,R[k],k);}
  const hits=term.map(x=>x.cap);
  const hud=document.createElement('div');hud.className='fps mn';hud.innerHTML=`<div class="fps-top"><span id="wt"></span><div class="mg-time"><i id="wb"></i></div></div><div class="fps-msg" id="wm"></div><div class="mn-hint" style="bottom:20px">${TX('Pulsa un borne de la izquierda y luego su pareja del mismo color a la derecha','Click a terminal on the left, then its matching one on the right','Klicke links eine Klemme, dann rechts die gleichfarbige')}</div>`;
  const say=(m,ms)=>{const e=$('wm');if(e){e.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('wm');if(q)q.textContent='';},ms||1100);}};
  const upd=()=>{const e=$('wt'),b=$('wb');if(!e)return;e.textContent=TX('Errores ','Errors ','Fehler ')+errs+'/'+fails+'   '+doneSet.size+'/'+n;b.style.width=Math.max(0,100-t/T*100)+'%';};
  let ac=null;const snd=(f,d,ty,v)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),k=ac.currentTime;o.type=ty||'sine';o.frequency.setValueAtTime(f,k);g.gain.setValueAtTime(v||.05,k);g.gain.exponentialRampToValueAtTime(.0001,k+d);o.connect(g);g.connect(ac.destination);o.start(k);o.stop(k+d);}catch(e){}};
  const cable=(a,b,c)=>{const pa=new THREE.Vector3(),pb=new THREE.Vector3();a.g.getWorldPosition(pa);b.g.getWorldPosition(pb);panel.worldToLocal(pa);panel.worldToLocal(pb);
    const mid=pa.clone().lerp(pb,.5);mid.z+=.12;mid.y-=.1;const cu=new THREE.CatmullRomCurve3([pa.clone().add(new THREE.Vector3(0,0,.03)),pa.clone().lerp(mid,.5).add(new THREE.Vector3(0,0,.04)),mid,pb.clone().lerp(mid,.5).add(new THREE.Vector3(0,0,.04)),pb.clone().add(new THREE.Vector3(0,0,.03))]);
    const tb=new THREE.Mesh(new THREE.TubeGeometry(cu,24,.011,6),new THREE.MeshStandardMaterial({color:c,roughness:.5,emissive:c,emissiveIntensity:.25}));panel.add(tb);cables.push(tb);};
  const flashPanel=()=>{fr.material.color.set('#c0392b');to.push(setTimeout(()=>fr.material.color.set('#3a4a52'),260));};
  const fin=ok=>{if(over)return;over=true;clearTimeout(0);say(ok?TX('Circuito puenteado','Circuit bridged','Schaltung überbrückt'):TX('El circuito se ha quemado','The circuit burned out','Die Schaltung ist durchgebrannt'),1200);to.push(setTimeout(()=>mgEnd(done,{score:ok?Math.max(.45,1-errs/(fails+1)):doneSet.size/n*.5,errs}),1250));};
  const ray=new THREE.Raycaster(),ndc=e=>{const rc=cv.getBoundingClientRect();return new THREE.Vector2((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height)*2+1);};
  const onDown=e=>{if(e.target!==cv||!started||over)return;e.stopPropagation();e.preventDefault();ray.setFromCamera(ndc(e),cam);const h=ray.intersectObjects(hits,false)[0];if(!h)return;const {side,i}=h.object.userData.t,tm=term.find(x=>x.side===side&&x.i===i);
    if(doneSet.has(i))return;
    if(side<0){term.forEach(x=>x.ring.visible=false);sel=i;tm.ring.visible=true;snd(500,.06,'triangle',.04);}
    else if(sel>=0){if(sel===i){doneSet.add(i);const l=term.find(x=>x.side<0&&x.i===i);cable(l,tm,cols[i%cols.length]);l.ring.visible=false;sel=-1;snd(760,.12,'triangle',.06);upd();if(doneSet.size>=n)fin(true);}
      else{errs++;sel=-1;term.forEach(x=>x.ring.visible=false);flashPanel();snd(150,.25,'sawtooth',.07);say(TX('¡Chispazo! Pareja equivocada','Spark! Wrong match','Funke! Falsches Paar'),900);upd();if(errs>fails)fin(false);}}};
  const tick=dt=>{if(!started||over)return;t+=dt*1000;if(t>=T)fin(false);upd();};
  const off=()=>{stage.removeEventListener('pointerdown',onDown,true);to.forEach(clearTimeout);cam.remove(panel);cables.forEach(c=>c.geometry.dispose());if(hud.parentNode)hud.remove();if(addedCam&&cam.parent===sc)sc.remove(cam);ES.pitch=prev.pitch;es3WalkSet(prev.walk);try{ac&&ac.close();}catch(e){}};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}es3WalkSet(false);ES.go=null;ES.focus=null;ES.vy=0;ES.pitch=0;stage.appendChild(hud);stage.addEventListener('pointerdown',onDown,true);upd();};
  mgxOpen(p,`<div class="sub">${esc(p.intro||'')}</div><div class="btns">${mgxBtn('go',0,0,TX('Abrir el panel','Open the panel','Panel öffnen')+' ▶','pri')}</div>`);
  MGX={iv:0,drive:true,camY:ES.cam.position.y,to,on(k){if(k==='go')start();},step:tick,off,dbg:{term,cables,get errs(){return errs;},get done(){return doneSet.size;},R}};
};
/* ---------- cruzar sin ser visto, andando ---------- */
function mgSneak(p,done){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),M=es3Mat,$=id=>document.getElementById(id),lvl=p.lvl||0,lives=p.lives||2,T=p.time||70;
  const z0=p.from!=null?p.from:3.4,z1=p.to!=null?p.to:-12.5,N=p.bands||3,objs=[],to=[],prevWalk=!!ES.walk;
  let started=false,over=false,el=0,alerts=0,meter=0,arrive=0;
  const add=o=>{sc.add(o);objs.push(o);return o;};
  const bands=[];const span=(z0-z1);
  for(let i=0;i<N;i++){const zc=z0-(i+1)*span/(N+1),amp=.7-lvl*.03+i*.08,sp=.9+i*.22+(p.df||0)*.12,ph0=i*2.1;
    const m=add(new THREE.Mesh(new THREE.PlaneGeometry(13,1.5),new THREE.MeshBasicMaterial({color:'#ff2a2a',transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false})));m.rotation.x=-Math.PI/2;m.position.set(0,.06,zc);
    const ln=add(new THREE.Mesh(new THREE.BoxGeometry(13,.02,.05),new THREE.MeshBasicMaterial({color:'#ff9a8a'})));ln.position.set(0,.08,zc);
    for(const sx of[-1,1]){const post=add(new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,1.3,10),M('#2c3138',{metalness:.7,roughness:.4})));post.position.set(sx*6.8,.65,zc);const lens=add(new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),new THREE.MeshBasicMaterial({color:'#ff3a2a'})));lens.position.set(sx*6.8,1.3,zc);}
    bands.push({m,ln,zc,amp,sp,ph0,hw:.6});}
  const exit=add(new THREE.Mesh(new THREE.TorusGeometry(.9,.07,8,28),new THREE.MeshBasicMaterial({color:'#4dff9a'})));exit.rotation.x=Math.PI/2;exit.position.set(0,.1,z1);
  const exitBeam=add(new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,3,20,1,true),new THREE.MeshBasicMaterial({color:'#4dff9a',transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false})));exitBeam.position.set(0,1.5,z1);
  const hud=document.createElement('div');hud.className='fps mn';hud.innerHTML=`<div class="fps-vig" id="snv"></div><div class="fps-top"><span id="snt"></span><div class="mg-time"><i id="snb"></i></div></div><div class="fps-msg" id="snm"></div><div class="mn-hint" style="bottom:20px">${TX('WASD andar · ratón mirar · cruza cuando la franja roja se aparte · llega al aro verde','WASD walk · mouse look · cross when the red band moves away · reach the green ring','WASD gehen · Maus · quere, wenn der rote Streifen weg ist · zum grünen Ring')}</div>`;
  const say=(m,ms)=>{const e=$('snm');if(e){e.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('snm');if(q)q.textContent='';},ms||1300);}};
  let ac=null;const snd=(f,d,ty,v)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),k=ac.currentTime;o.type=ty||'sine';o.frequency.setValueAtTime(f,k);g.gain.setValueAtTime(v||.05,k);g.gain.exponentialRampToValueAtTime(.0001,k+d);o.connect(g);g.connect(ac.destination);o.start(k);o.stop(k+d);}catch(e){}};
  const upd=()=>{const e=$('snt'),b=$('snb'),v=$('snv');if(!e)return;e.textContent=TX('Alertas ','Alerts ','Alarme ')+alerts+'/'+(lives+1)+'   '+'▮'.repeat(Math.round(meter*8))+'▯'.repeat(8-Math.round(meter*8));b.style.width=Math.max(0,100-el/T*100)+'%';v.style.boxShadow=`inset 0 0 ${60+meter*90}px rgba(255,20,20,${meter*.8})`;};
  const fin=ok=>{if(over)return;over=true;say(ok?TX('Has cruzado sin ser visto','Crossed unseen','Unbemerkt hinüber'):alerts>lives?TX('Te han descubierto','You were spotted','Du wurdest entdeckt'):TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'),1500);to.push(setTimeout(()=>mgEnd(done,{score:ok?Math.max(.4,1-alerts*.3):0,alerts}),1600));};
  const tick=dt=>{if(!started||over)return;el+=dt;const px=cam.position.x,pz=cam.position.z;let inb=false;
    for(const b of bands){b.cur=b.zc+Math.sin(el*b.sp+b.ph0)*b.amp;b.m.position.z=b.cur;b.ln.position.z=b.cur;if(Math.abs(pz-b.cur)<b.hw)inb=true;}
    if(inb){meter+=dt*1.15;if(meter>=1){meter=0;alerts++;snd(180,.4,'sawtooth',.1);say(TX('¡Te han visto!','You were seen!','Gesehen!'),1000);if(alerts>lives)fin(false);}}else meter=Math.max(0,meter-dt*.8);
    exit.rotation.z+=dt;if(Math.hypot(px,pz-z1)<.95)fin(true);if(el>=T)fin(false);upd();};
  const off=()=>{to.forEach(clearTimeout);objs.forEach(o=>sc.remove(o));if(hud.parentNode)hud.remove();try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}if(started){ES.cx=cam.position.x;ES.cz=cam.position.z;ES.focus=null;es3WalkSet(prevWalk);}ES.keys={};try{ac&&ac.close();}catch(e){}};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    cam.position.set(0,cam.position.y,z0+.4);ES.cx=0;ES.cz=z0+.4;ES.yaw=0;ES.pitch=-.1;ES.focus=null;ES.vy=0;es3WalkSet(true);stage.appendChild(hud);upd();say(TX('Espera el hueco entre barridos','Wait for the gap between sweeps','Warte die Lücke ab'),2200);};
  mgxOpen(p,`<div class="sub">${esc(p.intro||'')}</div><div class="btns">${mgxBtn('go',0,0,TX('Empezar a cruzar','Start crossing','Überquerung beginnen')+' ▶','pri')}</div>`);
  MGX={iv:0,fps:true,look:true,to,on(k){if(k==='go')start();},step:tick,off,dbg:{bands,get alerts(){return alerts;}}};
}
