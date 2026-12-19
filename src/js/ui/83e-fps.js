/* ====== TIRO EN PRIMERA PERSONA (FPS) ======
   Los encargos de disparo se juegan dentro de la escena 3D: WASD para moverte, ratón para apuntar, clic para disparar y R para recargar.
   La habilidad «Armas ligeras» del agente que actúa mejora el arma: cargador más grande, recarga más rápida,
   mayor cadencia y menor dispersión. Tres variantes: galería de tiro (range), tiroteo tras cobertura (gun) y fiera que carga (beast).
   Devuelve {score:0…1} con mgEnd, como el resto de minijuegos. */
function es3Unsolid(o){if(!ES.solid)return;const i=ES.solid.findIndex(q=>q[5]===o);if(i>=0)ES.solid.splice(i,1);}
function mgFpsStats(){
  const wl=(typeof es3Actor==='function'&&typeof skillLevel==='function')?skillLevel(es3Actor(),'arm'):0;
  return {wl,mag:Math.min(10,6+Math.floor(wl/2)),reload:Math.max(.8,2.6-.26*wl),gap:Math.max(.2,.5-.04*wl),spread:Math.max(.004,.022-.002*wl)};
}
const mgFpsSil=()=>br3Tex(128,256,(g,W,H)=>{g.fillStyle='#d8c9a0';g.fillRect(0,0,W,H);g.fillStyle='#2b2b2b';g.beginPath();g.arc(W/2,H*.2,W*.15,0,7);g.fill();g.beginPath();g.moveTo(W*.14,H*.96);g.lineTo(W*.14,H*.42);g.quadraticCurveTo(W*.14,H*.31,W*.5,H*.31);g.quadraticCurveTo(W*.86,H*.31,W*.86,H*.42);g.lineTo(W*.86,H*.96);g.closePath();g.fill();
  [[.2,'#e8e0c8'],[.14,'#b32d2d'],[.09,'#e8e0c8'],[.045,'#b32d2d']].forEach(([r,c])=>{g.fillStyle=c;g.beginPath();g.arc(W/2,H*.56,W*r*1.5,0,7);g.fill();});});
function mgFps(p,done){
  const st=mgFpsStats(),sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost();
  const kind=p.kind||'range',T=p.time||40,df=p.df||0,N=p.n||(kind==='gun'?6:kind==='range'?10:1);
  let ammo=st.mag,rel=0,gap=0,firing=false,over=false,started=false,paused=false,nolock=false,el=0,hits=0,shots=0,kills=0,rec=0,pts=0,spawned=0,next=.8,hp=kind==='beast'?2:3,dmg=0,mauls=0,ending=0,dn=null;
  const S0={x:0,z:0,yaw:0},tg=[],props=[],to=[],prevWalk=!!ES.walk,ray=new THREE.Raycaster(),tmp=new THREE.Vector3();
  const unsolid=o=>{if(!ES.solid)return;const i=ES.solid.findIndex(q=>q[5]===o);if(i>=0)ES.solid.splice(i,1);};
  const hb=(w,h,d,y,head)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));m.position.y=y;m.userData.head=!!head;return m;};
  const spot=(a,b,spr)=>{const bd=ES.bnd||[-8,8,-12,6];for(let i=0;i<30;i++){const an=(Math.random()-.5)*(spr||1.5),d=a+Math.random()*(b-a),x=Math.max(bd[0]+.8,Math.min(bd[1]-.8,S0.x+Math.sin(S0.yaw+an)*d)),z=Math.max(bd[2]+.8,Math.min(bd[3]-.8,S0.z-Math.cos(S0.yaw+an)*d));
      if(!es3Blocked(x,z)&&Math.hypot(x-S0.x,z-S0.z)>3.5&&!tg.some(t=>t.alive&&Math.hypot(t.g.position.x-x,t.g.position.z-z)<1.6))return [x,z];}
    return [S0.x+Math.sin(S0.yaw)*a,S0.z-Math.cos(S0.yaw)*a];};
  const face=(x,z)=>Math.atan2(cam.position.x-x,cam.position.z-z);
  let ac=null;const snd=(f,d,ty,v)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=ty||'square';o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(Math.max(30,f*.3),n+d);g.gain.setValueAtTime(v||.06,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(n+d);}catch(e){}};
  const $=id=>document.getElementById(id);
  const say=(t,ms)=>{const m=$('fpm');if(m){m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('fpm');if(q)q.textContent='';},ms||1400);}};
  const flash=c=>{const v=$('fpv');if(!v)return;v.className='fps-vig '+c;clearTimeout(flash.t);flash.t=setTimeout(()=>{const q=$('fpv');if(q)q.className='fps-vig';},260);};
  const xh=c=>{const x=$('fpx');if(!x)return;x.className='fps-x '+c;clearTimeout(xh.t);xh.t=setTimeout(()=>{const q=$('fpx');if(q)q.className='fps-x';},160);};

  /* ---- intro ---- */
  const intro=mgxOpen(p,`<div class="sub">${TX('Armas ligeras','Small arms','Leichte Waffen')} nv ${st.wl} · ${TX('cargador','magazine','Magazin')} ${st.mag} · ${TX('recarga','reload','Nachladen')} ${st.reload.toFixed(1)} s · ${TX('cadencia','fire rate','Feuerrate')} ${(1/st.gap).toFixed(1)}/s</div>
    <div class="sub">${TX('WASD mover · ratón apuntar · clic disparar · R recargar','WASD move · mouse aim · click fire · R reload','WASD bewegen · Maus zielen · Klick schießen · R nachladen')}</div>
    <div class="btns">${mgxBtn('go',0,0,TX('Empezar','Start','Los')+' ▶','pri')}</div>`);

  /* ---- objetivos ---- */
  const mkPaper=()=>{const [x,z]=spot(5,11,1.6),g=new THREE.Group();g.rotation.order='YXZ';g.position.set(x,0,z);g.rotation.y=face(x,z);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(.9,1.875),new THREE.MeshBasicMaterial({map:mgFpsSil(),side:THREE.DoubleSide}));pl.position.y=1.2;g.add(pl);
    const post=new THREE.Mesh(new THREE.BoxGeometry(.06,1.0,.06),es3Mat('#5a4a32'));post.position.set(0,.5,-.04);g.add(post);
    const t={g,kind:'paper',alive:true,life:Math.max(1.5,3.2-.2*df),age:0,vx:(Math.random()<.45?(Math.random()-.5)*1.4:0),hit:[hb(.9,1.875,.12,1.15)],ph:0};g.rotation.x=-Math.PI/2;sc.add(g);t.hit.forEach(m=>{m.userData.t=t;g.add(m);});tg.push(t);return t;};
  const mkGun=(slot)=>{const [x,z]=spot(7,12,1.7),ry=face(x,z);
    const cov=es3Set(sc,'sandbag',x+Math.sin(ry)*1.1,z+Math.cos(ry)*1.1,ry,2.0,'w');if(cov){props.push(cov);unsolid(cov);}
    const n=es3Npc(sc,'#3a2a2a',x,z,ry,{model:'guardiai',tint:'#8a6a5a'});unsolid(n);const i=ES.anim.indexOf(n);if(i>=0)ES.anim.splice(i,1);n.position.y=-1.95;n.visible=false;
    const t={g:n,kind:'gun',alive:true,ph:0,age:0,win:Math.max(1.05,2.1-.14*df),hit:[hb(.6,1.4,.5,.95),hb(.32,.32,.32,1.62,true)]};t.hit.forEach(m=>{m.userData.t=t;n.add(m);});tg.push(t);return t;};
  const mkBeast=()=>{const [x,z]=spot(12,15,1.2);let g=es3Set(sc,'beast',x,z,0,3.2,'h');if(!g){g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(1.4,1.8,2.6),es3Mat('#5a2a1a')));g.position.set(x,0,z);sc.add(g);}unsolid(g);
    const B=new THREE.Box3().setFromObject(g),s=B.getSize(new THREE.Vector3());
    const t={g,kind:'beast',alive:true,hp:p.hp||6,hp0:p.hp||6,h:s.y,v:2.1+.3*df,hit:[hb(s.x*.8,s.y*.85,s.z*.8,s.y*.45)],ph:0};t.hit.forEach(m=>{m.userData.t=t;g.add(m);});g.rotation.y=face(x,z)+(p.fwd||0);tg.push(t);return t;};

  /* ---- disparo ---- */
  const occ=()=>{const o=[];if(ES.solid)for(const q of ES.solid){const m=q[5];if(m&&m.visible!==false&&!(m.userData&&m.userData.model))o.push(m);}return o;};
  const hitOn=(t,m,pt)=>{
    hits++;xh('hit');snd(520,.07,'triangle',.05);
    if(t.kind==='paper'&&t.alive){const l=t.g.worldToLocal(pt.clone()),d=Math.hypot(l.x,l.y-1.35),v=d<.25?1:d<.5?.75:.5;pts+=v;t.alive=false;t.ph=1;t.age=0;say(v>=1?TX('¡Diana!','Bullseye!','Volltreffer!'):v>=.75?TX('Buen tiro','Good shot','Guter Schuss'):TX('Periférico','Outer ring','Außenring'),700);}
    else if(t.kind==='gun'&&t.alive&&t.ph===1){t.alive=false;t.ph=3;t.age=0;kills++;xh('kill');say(m.userData.head?TX('¡Cabeza!','Headshot!','Kopfschuss!'):TX('Abatido','Down','Erledigt'),800);}
    else if(t.kind==='beast'&&t.alive){const hd=pt.y>t.h*.55,d=hd?2:1;t.hp-=d;dmg+=d;t.flinch=.25;snd(180,.12,'sawtooth',.08);if(t.hp<=0){t.alive=false;t.ph=3;t.age=0;kills++;xh('kill');say(TX('¡Abatida!','Down!','Erlegt!'),1200);}else say(hd?TX('¡Cabeza!','Headshot!','Kopfschuss!'):TX('Impacto','Hit','Treffer'),600);}
  };
  const tracer=(a,b)=>{const g=new THREE.BufferGeometry().setFromPoints([a,b]),l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xffe9a0,transparent:true,opacity:.9}));sc.add(l);props.push(l);to.push(setTimeout(()=>{sc.remove(l);g.dispose();},70));};
  const shoot=()=>{
    if(over||!started||paused||rel>0||gap>0)return;if(ammo<=0){reload();return;}
    ammo--;shots++;gap=st.gap;rec+=.016;ES.pitch=Math.min(.8,ES.pitch+.016);snd(140,.11,'sawtooth',.09);
    const k=ES.keys||{},mv=k.up||k.down||k.w||k.s||k.a||k.d,sp=st.spread+(mv?.012:0),tf=Math.tan(cam.fov*Math.PI/360);
    ray.setFromCamera(new THREE.Vector2((Math.random()-.5)*2*Math.tan(sp)/tf/Math.max(.4,cam.aspect),(Math.random()-.5)*2*Math.tan(sp)/tf),cam);
    const list=[];for(const t of tg)if(t.alive)for(const m of t.hit)list.push(m);
    const hs=ray.intersectObjects(list.concat(occ()),true),h=hs.find(x=>x.object.isMesh);
    const dir=ray.ray.direction,org=cam.position.clone().addScaledVector(dir,.7);org.y-=.16;
    if(h){tracer(org,h.point);let o=h.object,t=null;while(o&&!t){t=o.userData&&o.userData.t;o=o.parent;}
      if(t&&h.object.userData.t)hitOn(t,h.object,h.point);
      else{const sp2=new THREE.Mesh(new THREE.SphereGeometry(.06,6,6),new THREE.MeshBasicMaterial({color:0xffb040}));sp2.position.copy(h.point);sc.add(sp2);props.push(sp2);to.push(setTimeout(()=>sc.remove(sp2),140));}}
    else tracer(org,tmp.copy(cam.position).addScaledVector(dir,40).clone());
    updHud();if(ammo<=0)to.push(setTimeout(()=>{if(!over&&ammo<=0)reload();},180));
  };
  function reload(){if(over||rel>0||ammo>=st.mag)return;rel=st.reload;snd(300,.12,'square',.04);updHud();}

  /* ---- HUD ---- */
  const hud=document.createElement('div');hud.className='fps';hud.id='fpsh';
  hud.innerHTML=`<div class="fps-x" id="fpx"><i></i></div><div class="fps-vig" id="fpv"></div><div class="fps-top"><span id="fpt"></span><div class="mg-time"><i id="fpb"></i></div></div><div class="fps-msg" id="fpm"></div><div class="fps-hud"><div class="fps-rl"><i id="fpr"></i></div><div id="fpa"></div><button class="btn sm" id="fprb" title="R">↻ ${TX('Recargar','Reload','Nachladen')}</button></div><div class="fps-pause" id="fpp" style="display:none">${TX('Pausa · haz clic para continuar','Paused · click to resume','Pause · Klick zum Fortsetzen')}</div>`;
  const updHud=()=>{const a=$('fpa'),t=$('fpt'),r=$('fpr'),b=$('fpb');if(!a)return;
    a.innerHTML='<span>'+'▮'.repeat(Math.max(0,ammo))+'<s>'+'▮'.repeat(Math.max(0,st.mag-ammo))+'</s></span> '+(rel>0?TX('recargando','reloading','lädt nach'):ammo+'/'+st.mag);
    r.style.width=rel>0?(100-rel/st.reload*100)+'%':'0';
    t.textContent=(kind==='range'?TX('Puntos ','Points ','Punkte ')+pts.toFixed(1)+'/'+N:kind==='gun'?TX('Abatidos ','Down ','Erledigt ')+kills+'/'+N:TX('Fiera ','Beast ','Tier ')+Math.max(0,(tg[0]?tg[0].hp:p.hp||6))+' HP')+'   '+(kind==='range'?'':'❤'.repeat(Math.max(0,hp)));
    b.style.width=Math.max(0,100-el/T*100)+'%';};

  /* ---- entrada ---- */
  const onMove=e=>{if(!started||paused||over||document.pointerLockElement!==cv)return;ES.focus=null;ES.vy=0;ES.yaw+=e.movementX*.0024;ES.pitch=Math.max(-.9,Math.min(.8,ES.pitch-e.movementY*.0024));};
  let dx0=0,dy0=0,dmoved=0;
  const onDown=e=>{if(e.button>0||!started||over)return;if(paused){resume();return;}
    if(document.pointerLockElement===cv){firing=true;shoot();}else{dx0=e.clientX;dy0=e.clientY;dn=e.pointerId;if(!nolock&&e.pointerType==='mouse')lock();}};
  const onUp=e=>{firing=false;if(document.pointerLockElement!==cv&&dn===e.pointerId){dn=null;if(Math.hypot(e.clientX-dx0,e.clientY-dy0)<9)shoot();}};
  const onKey=e=>{if(!started||over)return;if(e.key==='r'||e.key==='R'){e.preventDefault();reload();}};
  const lock=()=>{try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{nolock=true;});}catch(e){nolock=true;}};
  const onLockChange=()=>{if(over||!started)return;if(document.pointerLockElement!==cv){if(!nolock){paused=true;firing=false;const q=$('fpp');if(q)q.style.display='flex';}}else{paused=false;const q=$('fpp');if(q)q.style.display='none';}};
  const onLockErr=()=>{nolock=true;paused=false;const q=$('fpp');if(q)q.style.display='none';say(TX('Sin ratón capturado: arrastra para mirar, toca para disparar','Mouse not captured: drag to look, tap to fire','Maus nicht erfasst: ziehen zum Umsehen, tippen zum Schießen'),3000);};
  const resume=()=>{if(nolock){paused=false;const q=$('fpp');if(q)q.style.display='none';}else lock();};
  const start=()=>{
    if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}
    S0.x=cam.position.x;S0.z=cam.position.z;S0.yaw=ES.yaw;
    for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    es3WalkSet(true);ES.pitch=0;ES.focus=null;ES.vy=0;stage.appendChild(hud);
    document.addEventListener('mousemove',onMove);document.addEventListener('keydown',onKey);document.addEventListener('pointerlockchange',onLockChange);document.addEventListener('pointerlockerror',onLockErr);document.addEventListener('pointerup',onUp);cv.addEventListener('pointerdown',onDown);
    $('fprb').addEventListener('pointerdown',e=>{e.stopPropagation();reload();});
    lock();updHud();say(kind==='beast'?TX('¡Viene hacia ti!','It is coming!','Es kommt auf dich zu!'):TX('¡Fuego a discreción!','Open fire!','Feuer frei!'),1500);
    if(kind==='beast')mkBeast();
  };
  /* ---- bucle ---- */
  const finish=(score,txt)=>{if(over)return;over=true;firing=false;say(txt,1800);ending=1;to.push(setTimeout(()=>mgEnd(done,{score:Math.max(0,Math.min(1,score)),hits,shots,kills}),1100));};
  const step=dt=>{
    if(!started||over||paused)return;
    el+=dt;gap=Math.max(0,gap-dt);if(rel>0){rel-=dt;if(rel<=0){rel=0;ammo=st.mag;snd(420,.06,'triangle',.04);}}
    if(rec>0){const b=rec*Math.min(1,dt*7);ES.pitch-=b;rec-=b;}
    if(firing&&document.pointerLockElement===cv)shoot();
    /* spawns */
    if(kind==='range'&&spawned<N){next-=dt;if(next<=0&&tg.filter(t=>t.alive&&t.ph<1).length<3){mkPaper();spawned++;next=Math.max(.6,1.5-.08*df)+Math.random()*.6;}}
    if(kind==='gun'&&spawned<N){next-=dt;if(next<=0&&tg.filter(t=>t.alive&&t.ph<3).length<2){mkGun();spawned++;next=1.3+Math.random()*1.0;}}
    for(const t of tg){const g=t.g;t.age+=dt;
      if(t.kind==='paper'){if(t.ph===0){const k=Math.min(1,t.age/.25);g.rotation.x=-Math.PI/2*(1-k);g.position.x+=t.vx*dt;if(t.age>t.life){t.alive=false;t.ph=1;t.age=0;t.miss=true;}}
        else if(t.ph===1){g.rotation.x=-Math.PI/2*Math.min(1,t.age/.18);if(t.age>.7){sc.remove(g);t.ph=9;}}}
      else if(t.kind==='gun'){
        if(t.ph===0){g.visible=true;g.position.y=-1.95+1.95*Math.min(1,t.age/.35);if(t.age>=.35){t.ph=1;t.age=0;}}
        else if(t.ph===1){g.position.y=0;if(t.age>=t.win){hp--;flash('dmg');snd(110,.2,'sawtooth',.1);t.ph=2;t.age=0;t.alive=false;t.shot=true;if(hp<=0){finish(kills/N*.8,TX('Te han abatido','You are down','Du bist erledigt'));}}}
        else if(t.ph===2){g.position.y=-1.95*Math.min(1,t.age/.3);if(t.age>.3){g.visible=false;t.ph=9;}}
        else if(t.ph===3){g.rotation.x=-Math.PI/2*Math.min(1,t.age/.3);g.position.y=Math.max(-.6,-t.age*2);if(t.age>.8){g.visible=false;t.ph=9;}}}
      else if(t.kind==='beast'){
        if(t.alive){const dx=cam.position.x-g.position.x,dz=cam.position.z-g.position.z,d=Math.hypot(dx,dz)||1,fl=t.flinch>0?(t.flinch-=dt,-.8):1,v=t.v*fl;
          if(d>2.4){g.position.x+=dx/d*v*dt;g.position.z+=dz/d*v*dt;}
          else{mauls++;hp--;flash('dmg');snd(90,.3,'sawtooth',.12);say(TX('¡Te ha embestido!','It mauled you!','Es hat dich erwischt!'),1100);const [x,z]=spot(12,15,1.2);g.position.set(x,0,z);if(hp<=0)finish(Math.min(.55,dmg/t.hp0*.7),TX('La fiera te ha vencido','The beast got you','Das Tier hat dich besiegt'));}
          g.rotation.y=Math.atan2(dx,dz)+(p.fwd||0);g.position.y=Math.abs(Math.sin(el*7))*.12;}
        else if(t.ph===3){g.rotation.z=Math.min(1.5,t.age*4);g.position.y=Math.max(0,-.2*t.age);}}
    }
    if(!over){
      if(kind==='range'&&spawned>=N&&tg.every(t=>t.ph>=1)&&tg.every(t=>t.ph===9||t.age>.7))finish(pts/N,pts/N>=.67?TX('Buena serie','Good round','Gute Serie'):TX('Serie floja','Poor round','Schwache Serie'));
      else if(kind==='gun'&&spawned>=N&&tg.every(t=>t.ph===9||(!t.alive&&t.ph>=2)))finish(kills/N,kills>=N?TX('Zona despejada','Area clear','Bereich frei'):TX('Fin del tiroteo','Firefight over','Feuergefecht vorbei'));
      else if(kind==='beast'&&tg[0]&&!tg[0].alive&&tg[0].age>1.1)finish(1-mauls*.18,TX('Amenaza eliminada','Threat eliminated','Bedrohung beseitigt'));
      else if(el>=T)finish(kind==='range'?pts/N:kind==='gun'?kills/N*.9:Math.min(.55,dmg/((tg[0]&&tg[0].hp0)||6)*.7)-mauls*.1,TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'));
    }
    updHud();
  };
  /* ---- limpieza ---- */
  const off=()=>{
    document.removeEventListener('mousemove',onMove);document.removeEventListener('keydown',onKey);document.removeEventListener('pointerlockchange',onLockChange);document.removeEventListener('pointerlockerror',onLockErr);document.removeEventListener('pointerup',onUp);cv.removeEventListener('pointerdown',onDown);
    try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}
    to.forEach(clearTimeout);for(const t of tg)sc.remove(t.g);for(const o of props)sc.remove(o);
    if(ES.solid)ES.solid=ES.solid.filter(q=>!props.includes(q[5])&&!tg.some(t=>t.g===q[5]));
    if(hud.parentNode)hud.remove();ES.keys={};
    if(started){ES.cx=cam.position.x;ES.cz=cam.position.z;ES.focus=null;es3WalkSet(prevWalk);}
  };
  MGX={iv:0,fps:true,to,tg,on(k){if(k==='go')start();},step,off};
}
