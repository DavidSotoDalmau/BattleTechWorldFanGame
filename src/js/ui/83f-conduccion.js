/* ====== CONDUCCIÓN EN 3D DESDE EL VOLANTE ======
   Las persecuciones en coche se conducen en primera persona, desde la cabina: A/D o ←/→ para girar, W/↑ acelerar, S/↓ frenar.
   Hay que mantenerse cerca del fugitivo (que cambia de carril y suelta bidones) sin chocar con el tráfico.
   La habilidad Conducción mejora velocidad punta, aceleración y agilidad del volante. Devuelve {score:0…1} con mgEnd. */
function mgDrive(p,done){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost();
  const flee=p.mode==='flee',lvl=(typeof es3Actor==='function'&&typeof skillLevel==='function')?skillLevel(es3Actor(),'drv'):0,df=p.df||0,T=p.time||60,NEED=p.need||16;
  const VMAX=27+1.5*lvl,ACC=8+.6*lvl,LAT=7+.45*lvl,BRK=18,X0=1000,SEG=48,NS=7,LANE=[-3.2,0,3.2];
  const root=new THREE.Group();root.position.x=X0;
  const saved={fog:sc.fog,bg:sc.background,pos:cam.position.clone(),yaw:ES.yaw,pitch:ES.pitch,fov:cam.fov,walk:!!ES.walk};
  let started=false,over=false,el=0,x=0,z=0,v=0,steer=0,hits=0,prog=0,inv=0,shake=0,vf=21+.6*df,xf=0,zf=flee?1e9:-35,fLane=1,fT=2,fBoost=0,dropT=4,msgT=0,ending=false;
  const to=[],segs=[],traffic=[],drums=[],M=es3Mat,$=id=>document.getElementById(id);
  const say=(t,ms)=>{const m=$('dvm');if(m){m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('dvm');if(q)q.textContent='';},ms||1200);}};
  /* ---- escenario: calle recta con edificios y farolas, reciclada ---- */
  const asph=br3Tex(128,128,(g,W,H)=>{g.fillStyle='#34373c';g.fillRect(0,0,W,H);for(let i=0;i<900;i++){const c=30+Math.random()*40|0;g.fillStyle=`rgb(${c},${c+2},${c+6})`;g.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*2,1+Math.random()*2);}});
  asph.wrapS=asph.wrapT=THREE.RepeatWrapping;asph.repeat.set(2,SEG/8);
  const winTex=(c1,c2)=>{const t=br3Tex(128,256,(g,W,H)=>{g.fillStyle=c1;g.fillRect(0,0,W,H);for(let y=10;y<H-10;y+=26)for(let x2=8;x2<W-8;x2+=24){g.fillStyle=Math.random()<.35?'#f3d98a':c2;g.fillRect(x2,y,13,16);}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;};
  const bm=[['#7a6a5a','#3a4a5a',12],['#5a6a7a','#2a3a48',18],['#8a7a64','#3a4048',14],['#6a5a58','#2a3038',22]].map(([a,b,h],i)=>{const t=winTex(a,b);t.repeat.set(2,h/7);return {m:new THREE.MeshStandardMaterial({map:t,roughness:.9}),h};});
  const roadM=new THREE.MeshStandardMaterial({map:asph,roughness:.95}),walkM=M('#8a8d90',{roughness:1}),lineM=M('#e8e0b0'),lampM=M('#2a2f36',{metalness:.6}),lampH=M('#ffe3a0',{emissive:'#ffcf6a',emissiveIntensity:1});
  const mkSeg=()=>{const g=new THREE.Group(),rd=new THREE.Mesh(new THREE.PlaneGeometry(10.4,SEG),roadM);rd.rotation.x=-Math.PI/2;g.add(rd);
    for(const sx of[-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(3,.2,SEG),walkM);w.position.set(sx*6.7,.1,0);g.add(w);const e=new THREE.Mesh(new THREE.BoxGeometry(.14,.012,SEG),lineM);e.position.set(sx*4.9,.012,0);g.add(e);}
    for(const dx of[-1.6,1.6])for(let k=0;k<4;k++){const d=new THREE.Mesh(new THREE.BoxGeometry(.14,.012,2.6),lineM);d.position.set(dx,.012,-SEG/2+6+k*12);g.add(d);}
    for(const sx of[-1,1])for(let k=0;k<3;k++){const b=bm[Math.floor(Math.random()*4)],bw=12+Math.random()*3,m=new THREE.Mesh(new THREE.BoxGeometry(8,b.h,bw),b.m);m.position.set(sx*(10.8+Math.random()*1.5),b.h/2,-SEG/2+8+k*16);g.add(m);}
    for(const sx of[-1,1])for(let k=0;k<2;k++){const zz=-SEG/2+12+k*24,pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,4.2,8),lampM);pole.position.set(sx*5.5,2.1,zz);g.add(pole);const hd=new THREE.Mesh(new THREE.BoxGeometry(.7,.1,.16),lampH);hd.position.set(sx*5.15,4.2,zz);g.add(hd);}
    return g;};
  for(let i=0;i<NS;i++){const g=mkSeg();g.position.z=-i*SEG+SEG/2;root.add(g);segs.push(g);}
  /* ---- coches y obstáculos ---- */
  const CARS=[['jeep',3.8],['limo',4.8],['camion',6.2]];
  const mkCar=(f,len,col)=>{let g=null;try{g=es3Set(sc,f,0,0,Math.PI/2,len,'w');}catch(e){}if(g){es3Unsolid(g);sc.remove(g);}else{g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(1.9,1.2,len),M(col||'#5a2a2a'));b.position.y=.7;g.add(b);}const o=new THREE.Group();o.add(g);o.userData.len=len;root.add(o);return o;};
  const fug=flee?new THREE.Group():mkCar('limo',4.8);fug.userData.fug=1;
  const purs=[];if(flee)for(let i=0;i<2;i++){const o=mkCar(i?'jeep':'limo',i?3.8:4.8),sg=new THREE.Mesh(new THREE.BoxGeometry(.9,.12,.2),M(i?'#ff2a2a':'#2a6aff',{emissive:i?'#ff0000':'#0040ff',emissiveIntensity:1.6}));sg.position.set(0,1.6,0);o.add(sg);purs.push({o,sg,x:i?-3.2:3.2,z:30+i*14,v:22+.8*df});}
  for(let i=0;i<6;i++){const c=CARS[i%3],o=mkCar(c[0],c[1]);o.userData.v=8+Math.random()*6;o.userData.lane=i%3;o.userData.x=LANE[i%3];o.userData.z=-45-i*34;traffic.push(o);}
  for(let i=0;i<(flee?0:5);i++){let g=null;try{g=es3Set(sc,'drum',0,0,0,1.1,'h');}catch(e){}if(g){es3Unsolid(g);sc.remove(g);}else{g=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,1,10),M('#a33'));g.position.y=.5;}const o=new THREE.Group();o.add(g);o.userData.on=false;o.visible=false;root.add(o);drums.push(o);}
  /* ---- cabina: salpicadero, capó, volante y montantes ---- */
  const cab=new THREE.Group(),dark=M('#15181c',{roughness:.7}),body=M('#2f4a3a',{metalness:.5,roughness:.35});
  const addC=(geo,mat,x2,y,z2,rx,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x2,y,z2);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;cab.add(m);return m;};
  addC(new THREE.BoxGeometry(1.7,.2,.55),dark,0,-.46,-.62);addC(new THREE.BoxGeometry(.62,.12,.2),dark,0,-.3,-.58);
  addC(new THREE.BoxGeometry(1.5,.07,1.7),body,0,-.5,-1.75,-.06);
  addC(new THREE.BoxGeometry(.08,.7,.08),dark,-.86,.1,-.7,0,.42);addC(new THREE.BoxGeometry(.08,.7,.08),dark,.86,.1,-.7,0,-.42);
  addC(new THREE.BoxGeometry(.2,.06,.03),dark,0,.4,-.9);
  const piv=new THREE.Group();piv.position.set(0,-.3,-.5);piv.rotation.x=-.95;cab.add(piv);const wh=new THREE.Group();piv.add(wh);
  wh.add(new THREE.Mesh(new THREE.TorusGeometry(.17,.017,8,28),dark));for(const a of[0,Math.PI*2/3,Math.PI*4/3]){const sp=new THREE.Mesh(new THREE.BoxGeometry(.015,.16,.012),dark);sp.position.set(Math.sin(a)*.08,Math.cos(a)*.08,0);sp.rotation.z=-a;wh.add(sp);}
  const gl=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.02,10),M('#c9a24a',{metalness:.8}));gl.rotation.x=Math.PI/2;wh.add(gl);
  /* ---- HUD ---- */
  const hud=document.createElement('div');hud.className='fps drv';
  hud.innerHTML=`<div class="fps-vig" id="dvv"></div><div class="fps-top"><span id="dvt"></span><div class="mg-time"><i id="dvb"></i></div></div><div class="fps-msg" id="dvm"></div><div class="drv-gap" id="dvg"></div>${flee?'<div class="drv-rad"><i class="me"></i><b id="dvp0"></b><b id="dvp1"></b></div>':''}<div class="drv-spd" id="dvs"></div>`;
  const intro=mgxOpen(p,`<div class="sub">${TX('Conducción','Driving','Fahren')} nv ${lvl} · ${TX('punta','top speed','Höchstgeschw.')} ${Math.round(VMAX*3.6)} km/h</div>${flee?`<div class="sub">${TX('Resiste 30 s o sácales 120 m de ventaja','Hold out 30 s or gain a 120 m lead','Halte 30 s durch oder gewinne 120 m Vorsprung')}</div>`:''}<div class="sub">${TX('A/D o ←/→ girar · W/↑ acelerar · S/↓ frenar','A/D or ←/→ steer · W/↑ accelerate · S/↓ brake','A/D oder ←/→ lenken · W/↑ Gas · S/↓ Bremse')}</div><div class="btns">${mgxBtn('go',0,0,TX('Arrancar','Start engine','Starten')+' ▶','pri')}</div>`);
  const k=()=>ES.keys||{};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}
    sc.add(root);sc.add(cam);cam.add(cab);cab.position.set(0,0,0);
    sc.fog=new THREE.Fog(sc.background&&sc.background.isColor?sc.background:'#8a9aa8',45,175);
    ES.focus=null;ES.vy=0;ES.go=null;cam.position.set(X0,1.12,0);ES.yaw=0;ES.pitch=-.05;
    stage.appendChild(hud);const dp=$('es3dp');if(dp&&('ontouchstart' in window||navigator.maxTouchPoints>0))dp.classList.add('on');
    for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    MGX.drive=true;MGX.camY=1.12;say(flee?TX('¡Pisa a fondo!','Floor it!','Gib Gas!'):TX('¡No lo pierdas!','Do not lose him!','Verlier ihn nicht!'),1500);};
  const finish=(score,txt)=>{if(over)return;over=true;say(txt,1800);to.push(setTimeout(()=>mgEnd(done,{score:Math.max(0,Math.min(1,score)),hits,prog}),1200));};
  const place=(o,px,pz,ry)=>{o.position.set(px,0,pz);o.rotation.y=ry||0;};
  const hit=(why)=>{if(inv>0)return;hits++;inv=1;shake=.6;v*=.35;const q=$('dvv');if(q){q.className='fps-vig dmg';setTimeout(()=>{const w=$('dvv');if(w)w.className='fps-vig';},260);}say(why,900);if(hits>=3)finish(flee?Math.min(.5,el/T*.5):Math.min(.55,prog/NEED*.6),flee?TX('Coche destrozado: te alcanzan','Car wrecked: they catch you','Wagen zerstört: Sie holen dich ein'):TX('Coche destrozado: se te escapa','Car wrecked: he gets away','Wagen zerstört: Er entkommt'));};
  const step=dt=>{
    if(!started||over)return;el+=dt;const kk=k();
    const up=kk.up||kk.w,dn=kk.down||kk.s,l=kk.left||kk.a,r=kk.right||kk.d;
    /* control */
    const ts=(r?1:0)-(l?1:0);steer+=(ts-steer)*Math.min(1,dt*(ts?5:7));
    if(up)v+=ACC*dt;else v-=2.2*dt;if(dn)v-=BRK*dt;v=Math.max(0,Math.min(VMAX,v));
    z-=v*dt;x+=steer*Math.min(1,v/6)*LAT*dt;
    const ax=Math.abs(x);if(ax>5.0){const s=Math.sign(x);x=s*(5.0+(ax-5.0)*.4);v*=1-Math.min(.9,dt*1.6);shake=Math.max(shake,.15);if(ax>6.4){x=s*6.4;}}
    inv=Math.max(0,inv-dt);shake=Math.max(0,shake-dt);
    if(!flee){
    /* fugitivo */
    fT-=dt;if(fT<=0){const free=[0,1,2].filter(i=>!traffic.some(t=>Math.abs(t.userData.x-LANE[i])<1.6&&t.userData.z<zf+2&&t.userData.z>zf-30));fLane=(free.length?free:[0,1,2])[Math.floor(Math.random()*(free.length||3))];fT=1.6+Math.random()*2;if(Math.random()<.35){fBoost=1.1;}}
    fBoost=Math.max(0,fBoost-dt);xf+=(LANE[fLane]-xf)*Math.min(1,dt*2.4);zf-=(vf*(fBoost>0?1.3:1)+(1+(Math.sin(el*.7)*2)))*dt;
    dropT-=dt;if(dropT<=0){dropT=3.5+Math.random()*2.5-df*.2;const d=drums.find(q=>!q.userData.on);if(d){d.userData.on=true;d.visible=true;place(d,xf,zf+3.2,0);d.userData.x=xf;d.userData.z=zf+3.2;}}
    place(fug,xf,zf,Math.PI+(xf-LANE[fLane])*.05);}
    /* tráfico */
    for(const t of traffic){const u=t.userData;u.z-=u.v*dt;if(u.z>z+30){u.z=Math.min(zf,z)-90-Math.random()*60;const ln=Math.floor(Math.random()*3);u.x=LANE[ln];u.v=8+Math.random()*6;}
      place(t,u.x,u.z,Math.PI);
      if(inv<=0&&Math.abs(x-u.x)<1.7&&Math.abs(z-u.z)<u.len/2+2.1){hit(TX('¡Choque con el tráfico!','Crash into traffic!','Unfall im Verkehr!'));v=Math.min(v,u.v*.8);}}
    let back=999;if(flee){for(const q of purs){q.z-=q.v*dt*(1+(Math.sin(el*1.3+q.x)>.8?.25:0));q.x+=(x-q.x)*Math.min(1,dt*(q.x<x?1.1:1.1));if(q.z<z+4.4&&Math.abs(q.x-x)<1.7&&inv<=0){hit(TX('¡Te embisten!','Rammed!','Gerammt!'));q.z=z+18;v=Math.max(v,10);}if(q.z<z+3)q.z=z+3;place(q.o,q.x,q.z,Math.PI);q.sg.material.emissiveIntensity=(Math.floor(el*5)%2===(q.x>0?0:1))?2.2:.15;back=Math.min(back,q.z-z);}}
    for(const d of drums){if(!d.userData.on)continue;if(d.userData.z>z+25){d.userData.on=false;d.visible=false;continue;}if(inv<=0&&Math.abs(x-d.userData.x)<1.3&&Math.abs(z-d.userData.z)<2.2){hit(TX('¡Bidón en la calzada!','Barrel in the road!','Fass auf der Fahrbahn!'));d.userData.on=false;d.visible=false;}}
    const gap=flee?back:z-zf;if(!flee&&gap<4.4&&Math.abs(x-xf)<1.7&&inv<=0){shake=.3;v=Math.min(v,vf*.85);say(TX('Roce','Contact','Kontakt'),500);xf+=(xf>x?1:-1)*.6;}
    /* reciclado de la calle */
    for(const s of segs){if(s.position.z-SEG/2>z+30)s.position.z-=SEG*NS;}
    /* progreso */
    if(flee){prog=el;if(back>120)finish(1-.1*hits,TX('Los has despistado','You lost them','Du hast sie abgehängt'));else if(el>=T)finish(1-.12*hits-(back<15?.1:0),TX('Aguantas hasta que desisten','You hold out until they give up','Du hältst durch, bis sie aufgeben'));}
    else if(gap<14)prog+=dt;else if(gap>30)prog=Math.max(0,prog-dt*.5);
    if(flee){}else if(prog>=NEED)finish(1-.12*hits,TX('¡Lo tienes pegado!','You have him!','Du hast ihn!'));
    else if(!flee&&gap>95)finish(Math.min(.5,prog/NEED*.5),TX('Se te ha escapado','He got away','Er ist entkommen'));
    else if(!flee&&el>=T)finish(Math.min(.8,prog/NEED*.8),TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'));
    /* cámara */
    const slip=Math.atan2(steer*LAT*Math.min(1,v/6),Math.max(6,v));
    cam.position.x=X0+x;cam.position.z=z;MGX.camY=1.12+(shake>0?Math.sin(el*60)*.012*shake/.6*2:0);ES.yaw=slip*.6;ES.pitch=-.05+(shake>0?Math.sin(el*47)*.01:0);cam.rotation.z=-steer*.025+(shake>0?Math.sin(el*53)*.01:0);wh.rotation.z=-steer*1.7;
    /* HUD */
    const t=$('dvt'),b=$('dvb'),g=$('dvg'),sp=$('dvs');if(t){t.textContent=(flee?TX('Huida ','Escape ','Flucht ')+Math.round(el/T*100)+'%   ':TX('Pegado ','Close ','Dran ')+Math.round(prog/NEED*100)+'%   ')+'❤'.repeat(Math.max(0,3-hits));b.style.width=Math.max(0,100-el/T*100)+'%';g.textContent=(flee?TX('Perseguidores ','Pursuers ','Verfolger '):TX('Fugitivo ','Target ','Ziel '))+Math.round(gap)+' m';g.className='drv-gap '+(flee?(gap>40?'ok':gap<15?'bad':''):(gap<14?'ok':gap>30?'bad':''));
      if(flee){purs.forEach((q,i)=>{const d=$('dvp'+i);if(d){d.style.left=(50+(q.x-x)*5)+'%';d.style.top=Math.min(96,Math.max(2,(q.z-z)*1.2))+'%';d.className=(Math.floor(el*5)%2===i?'a':'');}});const vv=$('dvv');if(vv&&inv<=0&&gap<28)vv.className='fps-vig '+(Math.floor(el*4)%2?'sir1':'sir2');}sp.textContent=Math.round(v*3.6)+' km/h';}
  };
  const off=()=>{to.forEach(clearTimeout);if(started){cam.remove(cab);sc.remove(cam);sc.remove(root);sc.fog=saved.fog;sc.background=saved.bg;cam.position.copy(saved.pos);cam.rotation.z=0;ES.yaw=saved.yaw;ES.pitch=saved.pitch;ES.cx=saved.pos.x;ES.cz=saved.pos.z;ES.focus=null;ES.keys={};
      const dp=$('es3dp');if(dp&&!saved.walk)dp.classList.remove('on');if(hud.parentNode)hud.remove();}
    root.traverse(o=>{if(o.geometry&&o.geometry.dispose&&!o.userData.keepGeo)o.geometry.dispose();});};
  MGX={iv:0,drive:false,to,on(k2){if(k2==='go')start();},step,off,camY:1.12,dbg(o){if(o&&o.zf!=null)zf=o.zf;if(o&&o.v!=null)v=o.v;return {x,z,v,zf,xf,gap:z-zf,prog,hits,el};}};
}
