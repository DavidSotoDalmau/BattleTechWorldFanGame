/* ====== MINIJUEGO: EL DETECTOR DE MINAS EN PRIMERA PERSONA ======
   Coges el detector, caminas por el campo (WASD + ratón) y barres el suelo con el aro. La pantalla del detector (en la mano y
   repetida abajo) enseña la señal del metal bajo el aro: un pico alto es una mina, uno bajo es chatarra. Marca con E o clic
   (bandera) y no pises una mina sin marcar. El nivel de Sensores / Percepción de la escena alarga el alcance del detector. */
function mgMines(p,done){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),df=p.df||0,lvl=p.lvl||0;
  const N=p.n||(4+(df>0?1:0)),DEC=3,T=p.time||80,R=3.2+lvl*.18,LIVES=p.lives||2,FLAGS=N+4;
  const bd=ES.bnd||[-10,10,-15,6],FX=[-5.4,5.4],FZ=[-11.2,-3.4];
  let started=false,over=false,el=0,lives=LIVES,flags=0,found=0,bad=0,boom=0,ending=0,sig=0,beepT=0,sweep=0;
  const to=[],items=[],trace=new Array(90).fill(0),$=id=>document.getElementById(id);
  const prevWalk=!!ES.walk,prevCamParent=cam.parent;
  /* ---- minas y chatarra escondidas ---- */
  const place=(n,min)=>{const out=[];for(let i=0;i<n*60&&out.length<n;i++){const x=FX[0]+Math.random()*(FX[1]-FX[0]),z=FZ[0]+Math.random()*(FZ[1]-FZ[0]);
    if(items.concat(out).some(m=>Math.hypot(m.x-x,m.z-z)<min))continue;if(Math.abs(x)<1.4)continue;out.push({x,z});}return out;};
  const mines=place(N,2.3).map(m=>({...m,mine:true,amp:1,found:false,blown:false})),
    decoys=(items.push(...mines),place(DEC,1.8)).map(m=>({...m,mine:false,amp:.4,found:false}));
  items.push(...decoys);
  /* ---- audio ---- */
  let ac=null;const snd=(f,d,ty,v)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=ty||'sine';o.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(v||.05,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+d);}catch(e){}};
  /* ---- el detector en la mano ---- */
  const screen=document.createElement('canvas');screen.width=256;screen.height=128;screen.className='mn-scr';const sg=screen.getContext('2d'),stx=new THREE.CanvasTexture(screen);
  const det=new THREE.Group(),M=es3Mat;
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,1.05,8),M('#aab4be',{metalness:.8,roughness:.3}));shaft.rotation.x=Math.PI/2;shaft.position.set(0,0,-.55);det.add(shaft);
  const loop=new THREE.Group(),dsc=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.025,28),M('#232830',{metalness:.5,roughness:.5})),rim=new THREE.Mesh(new THREE.TorusGeometry(.24,.02,8,28),M('#7d8590',{metalness:.7}));rim.rotation.x=Math.PI/2;loop.add(dsc,rim);loop.position.set(0,-.12,-1.15);loop.rotation.x=.1;det.add(loop);
  const grip=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.2,10),M('#17191d',{roughness:.9}));grip.position.set(0,-.02,-.05);grip.rotation.x=Math.PI/2;det.add(grip);
  const cup=new THREE.Mesh(new THREE.TorusGeometry(.07,.016,6,12,Math.PI*1.4),M('#17191d'));cup.position.set(0,-.05,.05);cup.rotation.y=Math.PI/2;det.add(cup);
  const box=new THREE.Mesh(new THREE.BoxGeometry(.2,.06,.14),M('#2c3a46',{metalness:.5,roughness:.5}));box.position.set(0,.06,-.3);det.add(box);
  const dp=new THREE.Mesh(new THREE.PlaneGeometry(.18,.09),new THREE.MeshBasicMaterial({map:stx}));dp.rotation.x=-1.25;dp.position.set(0,.094,-.3);det.add(dp);
  det.position.set(.26,-.36,-.3);det.rotation.set(.02,-.05,0);cam.add(det);if(!cam.parent)sc.add(cam);
  const loopWorld=()=>{const v=new THREE.Vector3();loop.getWorldPosition(v);return v;};
  /* ---- señal: pico por mina, más bajo por chatarra ---- */
  const signal=(x,z)=>{let s=0;for(const m of items){if(m.found||m.blown)continue;const d=Math.hypot(m.x-x,m.z-z);if(d<R){const k=1-d/R;s=Math.max(s,m.amp*k*k*(3-2*k));}}return Math.min(1,s+(Math.random()-.5)*.03);};
  const draw=()=>{const W=256,H=128;sg.fillStyle='#07140f';sg.fillRect(0,0,W,H);sg.strokeStyle='rgba(77,255,154,.14)';sg.lineWidth=1;for(let i=1;i<4;i++){sg.beginPath();sg.moveTo(0,i*H/4);sg.lineTo(W,i*H/4);sg.stroke();}
    const col=sig>.7?'#ff4a3a':sig>.35?'#ffcf3a':'#4dff9a';sg.strokeStyle=col;sg.lineWidth=3;sg.beginPath();trace.forEach((v,i)=>{const x=i/(trace.length-1)*W,y=H-8-v*(H-34);i?sg.lineTo(x,y):sg.moveTo(x,y);});sg.stroke();
    sg.fillStyle=col;sg.fillRect(0,H-6,W*sig,6);sg.font='700 20px monospace';sg.fillText((sig*100|0)+'%',8,22);sg.font='700 13px monospace';sg.fillText(sig>.7?'¡METAL FUERTE!':sig>.35?'METAL':sig>.08?'señal débil':'limpio',64,20);
    sg.fillStyle='#9fe8c0';sg.font='11px monospace';sg.fillText(TX('MINAS','MINES','MINEN')+' '+found+'/'+N+'   '+TX('BANDERAS','FLAGS','FAHNEN')+' '+(FLAGS-flags),8,H-14);stx.needsUpdate=true;};
  /* ---- banderas y minas visibles ---- */
  const flagAt=(x,z,c)=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.012,.016,1.1,6),M('#d8d8d8',{metalness:.6})));g.children[0].position.y=.55;
    const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(.4,.1);sh.lineTo(0,.22);sh.closePath();const f=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,emissive:c,emissiveIntensity:.3}));f.position.set(.01,.88,0);g.add(f);g.position.set(x,0,z);sc.add(g);items.fl=(items.fl||[]);items.fl.push(g);};
  const mineMesh=(m)=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.34,.4,.13,18),M('#4a5a3a',{roughness:.7,metalness:.3})));const pin=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.14,8),M('#b8b04a',{metalness:.6}));pin.position.y=.1;g.add(pin);g.position.set(m.x,.07,m.z);sc.add(g);items.fl=(items.fl||[]);items.fl.push(g);};
  /* ---- HUD ---- */
  const hud=document.createElement('div');hud.className='fps mn';hud.innerHTML=`<div class="fps-vig" id="mnv"></div><div class="fps-top"><span id="mnt"></span><div class="mg-time"><i id="mnb"></i></div></div><div class="fps-msg" id="mnm"></div><div class="mn-pan" id="mnp"></div><div class="mn-hint">${TX('WASD andar · ratón mirar · E / clic marcar con bandera · el pico más alto es la mina','WASD walk · mouse look · E / click to plant a flag · the highest peak is the mine','WASD gehen · Maus · E / Klick Fahne setzen · der höchste Ausschlag ist die Mine')}</div>`;
  hud.querySelector('#mnp').appendChild(screen);
  const say=(t,ms)=>{const m=$('mnm');if(m){m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('mnm');if(q)q.textContent='';},ms||1500);}};
  const flash=c=>{const v=$('mnv');if(!v)return;v.className='fps-vig '+c;setTimeout(()=>{const q=$('mnv');if(q)q.className='fps-vig';},320);};
  const upd=()=>{const t=$('mnt'),b=$('mnb');if(!t)return;t.textContent=TX('Minas ','Mines ','Minen ')+found+'/'+N+'   🚩 '+(FLAGS-flags)+'   '+'❤'.repeat(Math.max(0,lives));b.style.width=Math.max(0,100-el/T*100)+'%';};
  /* ---- marcar ---- */
  const mark=()=>{if(!started||over)return;if(flags>=FLAGS){say(TX('Sin banderas','No flags left','Keine Fahnen mehr'),1100);return;}
    const w=loopWorld(),x=w.x,z=w.z;flags++;let best=null,bdist=1.05;for(const m of items){if(m.found||m.blown)continue;const d=Math.hypot(m.x-x,m.z-z);if(d<bdist){bdist=d;best=m;}}
    if(best&&best.mine){best.found=true;found++;flagAt(best.x,best.z,'#4dff9a');snd(880,.18,'triangle',.06);say(TX('¡Mina localizada!','Mine located!','Mine gefunden!'),1300);}
    else{bad++;flagAt(x,z,'#ff7a1a');snd(180,.22,'square',.04);say(best?TX('Solo chatarra…','Just scrap…','Nur Schrott…'):TX('Aquí no hay nada','Nothing here','Hier ist nichts'),1300);if(best)best.found=true;}
    upd();if(found>=N)finish(true);};
  /* ---- fin ---- */
  const finish=(ok,why)=>{if(over)return;over=true;ending=1;mines.forEach(m=>{if(!m.found&&!m.blown)mineMesh(m);});
    const score=Math.max(0,Math.min(1,found/N-bad*.07-(LIVES-lives)*.12+(found>=N?0:0)));
    say(why||(found>=N?TX('Campo cartografiado','Field mapped','Feld kartiert'):TX('Sin tiempo: faltaron minas','Out of time: mines missed','Zeit um: Minen übersehen')),2200);
    to.push(setTimeout(()=>mgEnd(done,{score,found,flags,bad,lives}),2300));};
  /* ---- bucle ---- */
  ES.nojump=true;const onKey=e=>{if(!started||over)return;if(e.key==='e'||e.key==='E'||e.key===' '){e.preventDefault();mark();}};
  const step=dt=>{
    if(!started||over){if(started)draw();return;}
    el+=dt;sweep+=dt;const wob=Math.sin(sweep*2.1)*.32,sway=Math.sin(sweep*1.05)*.1;det.rotation.y=-.05+wob*.35;loop.rotation.z=wob*.2;det.position.y=-.36+Math.sin(sweep*2.1)*.012;det.rotation.x=.02+sway*.15;
    const w=loopWorld();sig+=(signal(w.x,w.z)-sig)*Math.min(1,dt*9);trace.push(sig);trace.shift();
    beepT-=dt;if(sig>.06&&beepT<=0){snd(380+sig*900,.07,'sine',.035+sig*.03);beepT=.7-sig*.62;}
    /* pisar una mina */
    const px=cam.position.x,pz=cam.position.z;for(const m of mines){if(m.found||m.blown)continue;if(Math.hypot(m.x-px,m.z-pz)<.55){m.blown=true;lives--;boom=1;flash('dmg');snd(70,.5,'sawtooth',.16);say(TX('¡CLIC! Pisaste una mina','CLICK! You stepped on a mine','KLICK! Du bist auf eine Mine getreten'),1600);mineMesh(m);
      if(lives<=0){finish(false,TX('La mina te ha alcanzado','The mine got you','Die Mine hat dich erwischt'));}}}
    if(el>=T)finish(false);draw();upd();
  };
  const off=()=>{ES.nojump=false;document.removeEventListener('keydown',onKey);to.forEach(clearTimeout);cam.remove(det);(items.fl||[]).forEach(g=>sc.remove(g));if(!prevCamParent&&cam.parent===sc)sc.remove(cam);if(hud.parentNode)hud.remove();
    try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}if(started){ES.cx=cam.position.x;ES.cz=cam.position.z;ES.focus=null;es3WalkSet(prevWalk);}ES.keys={};try{ac&&ac.close();}catch(e){}};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}
    for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    cam.position.x=Math.max(-3,Math.min(3,cam.position.x));cam.position.z=Math.min(cam.position.z,3.2);ES.cx=cam.position.x;ES.cz=cam.position.z;ES.yaw=0;ES.pitch=-.3;ES.focus=null;ES.vy=0;es3WalkSet(true);stage.appendChild(hud);document.addEventListener('keydown',onKey);
    say(TX('Barre el suelo con el aro. Marca el pico más alto.','Sweep the ground with the loop. Flag the highest peak.','Suche den Boden ab. Markiere den höchsten Ausschlag.'),2800);upd();draw();};
  const intro=mgxOpen(p,`<div class="sub">${TX('Hay '+N+' minas y '+DEC+' trozos de chatarra. Alcance del detector: ','There are '+N+' mines and '+DEC+' scraps. Detector range: ','Es gibt '+N+' Minen und '+DEC+' Schrotteile. Reichweite: ')+R.toFixed(1)+' m · ❤ '+LIVES}</div>
    <div class="sub">${TX('Lee la pantalla: pico alto = mina, bajo = chatarra. No pises donde la señal suba sin marcar.','Read the screen: high peak = mine, low = scrap. Do not step where the signal climbs unmarked.','Lies den Bildschirm: hoher Ausschlag = Mine, niedrig = Schrott.')}</div><div class="btns">${mgxBtn('go',0,0,TX('Coger el detector','Take the detector','Detektor nehmen')+' ▶','pri')}</div>`);
  MGX={iv:0,fps:true,look:true,to,on(k){if(k==="go")start();},click:mark,step,off,dbg:{mines,decoys,sig:()=>sig,loopWorld,found:()=>found}};
}
