/* ====== MINIJUEGO: DESACTIVAR LA MINA, PASO A PASO Y CON LAS MANOS ======
   Te arrodillas ante la mina enterrada y haces los seis pasos reales: 1 acordonar (4 estacas), 2 retirar la tierra con el pincel
   (mantén clic y frota), 3 identificar la espoleta (símbolo del manual), 4 colocar el pasador (pulso firme dentro del aro),
   5 extraer la espoleta (tirar sin pasarse de tensión) y 6 levantar la carga y llevarla al saco. Un fallo suma riesgo. */
function mgDefuse(p,done){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),M=es3Mat,lvl=p.lvl||0,df=p.df||0,T=p.time||(80+lvl*3);
  const hid=[],MX=0,MZ=-6.6,$=id=>document.getElementById(id),to=[],objs=[];
  let started=false,over=false,el=0,step=0,strikes=0,stress=0,pu=null,ph={},hand={x:0,y:0},down=false,steps=0;
  const prevPos=cam.position.clone(),prev={yaw:ES.yaw,pitch:ES.pitch,walk:!!ES.walk};
  const add=(o)=>{sc.add(o);objs.push(o);return o;};
  /* ---- modelo grande de la mina (tapa la del decorado) ---- */
  const fuseKinds=[['▲',TX('Tensión (cable)','Tension (tripwire)','Zug (Stolperdraht)'),'#d8a21c'],['●',TX('Presión (placa)','Pressure (plate)','Druck (Platte)'),'#c0392b'],['■',TX('Química (ácido)','Chemical (acid)','Chemisch (Säure)'),'#2e86c1']];
  const kind=Math.floor(Math.random()*3),fk=fuseKinds[kind];
  const symT=br3Tex(128,128,(g,W,H)=>{g.fillStyle=fk[2];g.fillRect(0,0,W,H);g.fillStyle='#fff';g.font='900 84px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(fk[0],64,70);});
  const mine=add(new THREE.Group());mine.position.set(MX,.02,MZ);
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.56,.62,.22,32),M('#4a5a3a',{roughness:.7,metalness:.35}));body.position.y=.11;mine.add(body);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.5,.56,.06,32),M('#56683f',{roughness:.6,metalness:.4}));top.position.y=.25;mine.add(top);
  for(let i=0;i<8;i++){const a=i/8*6.283,b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.03,8),M('#9aa4ae',{metalness:.8}));b.position.set(Math.cos(a)*.44,.29,Math.sin(a)*.44);mine.add(b);}
  const fuse=new THREE.Group();const fb=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.2,16),M('#2c2f33',{metalness:.6,roughness:.4}));fb.position.y=.12;fuse.add(fb);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.115,.115,.04,16),new THREE.MeshStandardMaterial({map:symT,roughness:.5}));cap.position.y=.24;fuse.add(cap);fuse.position.y=.28;mine.add(fuse);
  const hole=new THREE.Mesh(new THREE.TorusGeometry(.06,.014,8,16),M('#e8d36a',{emissive:'#7a6a10',emissiveIntensity:.8}));hole.rotation.x=Math.PI/2;hole.position.set(.3,.3,.08);hole.visible=false;mine.add(hole);
  const pinM=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.2,6),M('#d0d4d8',{metalness:.9}));pinM.position.set(.3,.42,.08);pinM.visible=false;mine.add(pinM);
  const wire=new THREE.Mesh(new THREE.TorusGeometry(.4,.012,6,24,Math.PI*1.2),M('#b8341f'));wire.rotation.x=Math.PI/2;wire.position.set(0,.285,0);mine.add(wire);
  const mound=add(new THREE.Mesh(new THREE.SphereGeometry(.85,20,12),new THREE.MeshStandardMaterial({color:'#4a3a24',roughness:1})));mound.scale.set(1,.8,1);mound.position.set(MX,.04,MZ);
  /* ---- escenario del paso ---- */
  const stakes=[],tape=[];[[-1.9,-1.2],[1.9,-1.2],[1.3,.7],[-1.3,.7]].forEach(([dx,dz])=>{const m=add(new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.85})));m.position.set(MX+dx,.3,MZ+dz);m.userData.stake=true;stakes.push(m);});
  const sandbag=add(new THREE.Mesh(new THREE.TorusGeometry(.4,.05,6,18),new THREE.MeshBasicMaterial({color:'#4dff9a'})));sandbag.rotation.x=Math.PI/2;sandbag.position.set(-1.7,.08,MZ-.2);sandbag.visible=false;
  const sbBox=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.4,16),new THREE.MeshBasicMaterial({visible:false}));sbBox.position.copy(sandbag.position);sbBox.userData.bag=true;add(sbBox);
  const bt=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.9,6),M('#8a6a3a'));bt.visible=false;
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.5,12),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(MX,.25,MZ);hit.userData.mine=true;add(hit);
  const fhit=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.45,10),new THREE.MeshBasicMaterial({visible:false}));fhit.position.set(MX,.45,MZ);fhit.userData.fuse=true;add(fhit);
  /* ---- HUD ---- */
  const hud=document.createElement('div');hud.className='fps mn df';
  hud.innerHTML=`<div class="fps-top"><span id="dft"></span><div class="mg-time"><i id="dfb"></i></div></div><div class="fps-msg" id="dfm"></div>
    <div class="df-ins" id="dfi"></div><div class="df-man" id="dfc" style="display:none"></div><div class="df-gauge" id="dfg" style="display:none"><div class="gs"><i id="dfs"></i></div><div class="gt"><i id="dfx"></i><b id="dfz"></b></div></div><div class="df-hand" id="dfh"></div>`;
  const say=(t,ms)=>{const m=$('dfm');if(m){m.textContent=t;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('dfm');if(q)q.textContent='';},ms||1500);}};
  let ac=null;const snd=(f,d,ty,v)=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=ty||'sine';o.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(v||.05,n);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g);g.connect(ac.destination);o.start(n);o.stop(n+d);}catch(e){}};
  const NAMES=[TX('Acordonar: pulsa las 4 estacas amarillas','Cordon: click the 4 yellow stakes','Absperren: klicke die 4 gelben Pfosten'),TX('Retirar la tierra: mantén clic y frota el montículo con el pincel','Clear the soil: hold click and brush the mound','Erde abtragen: Klick halten und über den Hügel pinseln'),TX('Identificar la espoleta: elige la ficha que coincide con su símbolo','Identify the fuse: pick the card matching its symbol','Zünder bestimmen: wähle die Karte mit dem Symbol'),TX('Pasador de seguridad: mantén el pulso dentro del aro','Safety pin: keep a steady hand inside the ring','Sicherungsstift: ruhige Hand im Ring halten'),TX('Extraer la espoleta: mantén clic sobre ella y suelta si la tensión pasa a rojo','Pull the fuse: hold click on it and release if tension goes red','Zünder ziehen: Klick halten, bei Rot loslassen'),TX('Levantar la carga: pulsa la mina y luego el aro verde del saco','Lift the charge: click the mine, then the green sandbag ring','Ladung heben: Mine anklicken, dann den grünen Sackring')];
  const hdr=()=>{const t=$('dft'),b=$('dfb'),i=$('dfi');if(!t)return;t.textContent=TX('Paso ','Step ','Schritt ')+(Math.min(5,step)+1)+'/6  '+'✖'.repeat(strikes)+'·'.repeat(Math.max(0,3-strikes));b.style.width=Math.max(0,100-el/T*100)+'%';i.textContent=NAMES[Math.min(5,step)];};
  const strike=(why)=>{strikes++;stress=Math.min(.9,stress+.2);snd(140,.3,'sawtooth',.08);say(why||TX('¡Cuidado!','Careful!','Vorsicht!'),1100);hdr();if(strikes>=3)boom();};
  const ndc=(e)=>{const rc=cv.getBoundingClientRect();return new THREE.Vector2((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height)*2+1);};
  const ray=new THREE.Raycaster(),pick=(e,list)=>{ray.setFromCamera(ndc(e),cam);return ray.intersectObjects(list,false);};
  const toScr=(v)=>{const q=v.clone().project(cam),rc=cv.getBoundingClientRect();return {x:(q.x+1)/2*rc.width+rc.left,y:(1-q.y)/2*rc.height+rc.top};};
  const next=()=>{steps=++step;ph={};stress=Math.max(0,stress-.3);snd(660+step*60,.2,'triangle',.06);hdr();setupStep();if(step>=6)finish(true);};
  /* ---- pasos ---- */
  const setupStep=()=>{const c=$('dfc'),g=$('dfg');c.style.display='none';g.style.display='none';hole.visible=pinM.visible=false;sandbag.visible=false;stakes.forEach(s=>s.visible=step===0);
    if(step===2){c.style.display='flex';c.innerHTML=`<div class="dfh">${TX('Manual de espoletas','Fuse manual','Zünder-Handbuch')}</div>`+fuseKinds.map((f,i)=>`<button data-i="${i}" style="border-color:${f[2]}"><b style="color:${f[2]}">${f[0]}</b><span>${f[1]}</span></button>`).join('');
      c.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(over||step!==2)return;if(+b.dataset.i===kind){next();}else strike(TX('Ese no es el tipo de espoleta','Wrong fuse type','Falscher Zündertyp'));}));}
    if(step===3){hole.visible=true;pinM.visible=true;ph.prog=0;}
    if(step===4){g.style.display='flex';ph.pull=0;ph.ten=0;ph.pulling=false;}
    if(step===5){sandbag.visible=true;ph.lift=0;}
  };
  const onDown=e=>{if(e.target!==cv||!started||over)return;e.stopPropagation();e.preventDefault();down=true;hand.x=e.clientX;hand.y=e.clientY;
    if(step===0){const h=pick(e,stakes.filter(s=>s.visible&&!s.userData.on))[0];if(h){const s=h.object;s.userData.on=true;s.material.color.set('#4dff9a');const st=add(new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.8,6),M('#e8e8e8')));st.position.set(s.position.x,.4,s.position.z);s.position.y=.82;snd(520,.1,'triangle',.05);
      const on=stakes.filter(x=>x.userData.on);if(on.length>1){const a=on[on.length-2].position,b=s.position,tp=add(new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b),.07,.01),new THREE.MeshBasicMaterial({color:'#ffd23f'})));tp.position.set((a.x+b.x)/2,.8,(a.z+b.z)/2);tp.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);}
      if(on.length===4){const a=on[3].position,b=on[0].position,tp=add(new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b),.07,.01),new THREE.MeshBasicMaterial({color:'#ffd23f'})));tp.position.set((a.x+b.x)/2,.8,(a.z+b.z)/2);tp.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);to.push(setTimeout(next,400));}}}
    else if(step===5){const h=pick(e,objs.filter(o=>o.userData.mine||o.userData.bag));const o=h[0]&&h[0].object;if(o){if(o.userData.mine&&!ph.lift){ph.lift=1;snd(300,.15,'triangle',.05);say(TX('Ahora, al saco','Now, to the bag','Jetzt zum Sack'),1200);}else if(o.userData.bag&&ph.lift===1){ph.lift=2;}}}
    else if(step===4){const h=pick(e,[fhit])[0];if(h){ph.pulling=true;}}};
  const onMove=e=>{if(e.target!==cv||!started||over)return;e.stopPropagation();const dx=Math.hypot(e.clientX-hand.x,e.clientY-hand.y);
    if(down&&step===1){const h=pick(e,[mound])[0];if(h){ph.br=(ph.br||0)+dx;const k=Math.min(1,ph.br/(520+df*80));mound.scale.y=.8*(1-k*.95);mound.scale.x=mound.scale.z=1-k*.35;if(Math.random()<.4){const d=add(new THREE.Mesh(new THREE.SphereGeometry(.03,5,4),new THREE.MeshBasicMaterial({color:'#6a5030'})));d.position.copy(h.point);to.push(setTimeout(()=>{sc.remove(d);},400));}
        if(k>=1){mound.visible=false;next();}}}
    hand.x=e.clientX;hand.y=e.clientY;};
  const onUp=e=>{down=false;ph.pulling=false;};
  /* ---- bucle ---- */
  const tick=dt=>{
    if(!started||over)return;el+=dt;const hh=$('dfh');
    if(step===3){const tr=(20-lvl*2.2)+df*3,w=toScr(hole.getWorldPosition(new THREE.Vector3())),t=el;ph.wx=Math.sin(t*3.1)*tr+Math.sin(t*7.3)*tr*.4;ph.wy=Math.cos(t*2.6)*tr+Math.sin(t*5.1)*tr*.4;
      const hx=hand.x+ph.wx,hy=hand.y+ph.wy,d=Math.hypot(hx-w.x,hy-w.y),R=30;if(hh){hh.style.display='block';hh.style.left=hx+'px';hh.style.top=hy+'px';const rc=stage.getBoundingClientRect();hh.style.left=(hx-rc.left)+'px';hh.style.top=(hy-rc.top)+'px';}
      if(down&&d<R){ph.prog+=dt/1.6;pinM.position.y=.42-.14*Math.min(1,ph.prog);if(ph.prog>=1){pinM.position.y=.3;next();}}else if(down&&ph.prog>0){ph.prog=Math.max(0,ph.prog-dt*.9);if(d>R*2.2&&!ph.warn){ph.warn=1;strike(TX('Pulso inestable','Shaky hand','Zittrige Hand'));to.push(setTimeout(()=>ph.warn=0,1200));}}}
    else if(hh)hh.style.display='none';
    if(step===4){ph.ten=.5+.5*Math.sin(el*2.4+Math.sin(el*.7)*2)*Math.min(1,.7+df*.15+.04*(3-lvl));const bad=ph.ten>.72;
      if(ph.pulling){ph.pull=Math.min(1,ph.pull+dt*(bad?.05:.17));fuse.position.y=.28+ph.pull*.35;if(bad){stress+=dt*.4;if(!ph.tw){ph.tw=1;snd(200,.1,'square',.05);to.push(setTimeout(()=>ph.tw=0,300));}}if(ph.pull>=1)next();}else stress=Math.max(0,stress-dt*.3);
      const s=$('dfs'),x=$('dfx'),z=$('dfz');if(s)s.style.width=ph.pull*100+'%';if(x){x.style.left=ph.ten*100+'%';x.style.background=bad?'#ff4a3a':'#4dff9a';}if(z)z.style.width=Math.min(100,stress*100)+'%';
      if(stress>=1)boom();}
    if(step===5&&ph.lift>=1){const y=Math.min(.9,(ph.lift===1?ph.l1=(ph.l1||0)+dt*1.6:ph.l1)||0);mine.position.y=.02+Math.min(.8,(ph.l1||0));
      if(ph.lift===2){ph.mv=(ph.mv||0)+dt*1.1;const k=Math.min(1,ph.mv);mine.position.x=MX+(sandbag.position.x-MX)*k;mine.position.z=MZ+(sandbag.position.z-MZ)*k;mine.position.y=.82-.74*k*k;fuse.position.y=.63;if(k>=1){ph.lift=3;steps=6;to.push(setTimeout(()=>{step=6;hdr();finish(true);},350));}}}
    el>=T&&finish(false);hdr();};
  /* ---- fin ---- */
  const boom=()=>{if(over)return;over=true;snd(60,.7,'sawtooth',.18);say(TX('¡BOOM! La mina ha detonado','BOOM! The mine detonated','BOOM! Die Mine ist explodiert'),2400);const f=new THREE.Mesh(new THREE.SphereGeometry(1.2,14,10),new THREE.MeshBasicMaterial({color:'#ffb040',transparent:true,opacity:.9}));f.position.set(MX,.6,MZ);add(f);mine.visible=false;
    to.push(setTimeout(()=>mgEnd(done,{score:Math.min(.45,steps/6*.55),steps,strikes,blown:true}),2500));};
  const finish=(ok)=>{if(over)return;over=true;say(ok&&steps>=6?TX('Mina desactivada','Mine defused','Mine entschärft'):TX('Se acabó el tiempo','Time is up','Zeit abgelaufen'),1800);to.push(setTimeout(()=>mgEnd(done,{score:Math.max(0,Math.min(1,steps/6-strikes*.07)),steps,strikes}),1900));};
  const off=()=>{stage.removeEventListener('pointerdown',onDown,true);stage.removeEventListener('pointermove',onMove,true);document.removeEventListener('pointerup',onUp);to.forEach(clearTimeout);objs.forEach(o=>sc.remove(o));hid.forEach(o=>o.visible=true);if(hud.parentNode)hud.remove();cam.position.copy(prevPos);ES.yaw=prev.yaw;ES.pitch=prev.pitch;ES.cx=prevPos.x;ES.cz=prevPos.z;es3WalkSet(prev.walk);try{ac&&ac.close();}catch(e){}};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}
    for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}es3WalkSet(false);ES.go=null;ES.focus=null;ES.vy=0;
    cam.position.set(MX,1.3,MZ+3.0);ES.cx=MX;ES.cz=MZ+3.0;ES.yaw=0;ES.pitch=-.42;MGX.camY=1.3;sc.traverse(o=>{if(o.userData&&o.userData.flag&&o.visible){o.visible=false;hid.push(o);}});stage.appendChild(hud);stage.addEventListener('pointerdown',onDown,true);stage.addEventListener('pointermove',onMove,true);document.addEventListener('pointerup',onUp);
    cv.style.cursor='crosshair';setupStep();hdr();say(TX('Arrodillado ante la mina… con calma','Kneeling by the mine… take it slow','Vor der Mine kniend… ruhig bleiben'),2200);};
  mgxOpen(p,`<div class="sub">${TX('Seis pasos, todo con el ratón. Tres fallos o pasarte de tensión y la mina estalla.','Six steps, all with the mouse. Three mistakes or too much tension and the mine goes off.','Sechs Schritte, alles mit der Maus. Drei Fehler oder zu viel Spannung und die Mine explodiert.')}</div><div class="btns">${mgxBtn('go',0,0,TX('Arrodillarme ante la mina','Kneel by the mine','Vor der Mine niederknien')+' ▶','pri')}</div>`);
  MGX={iv:0,drive:true,camY:1.3,to,on(k){if(k==='go')start();},step:tick,off,dbg:{get step(){return step;},get kind(){return kind;},mound,stakes,hole,fuse,mine,ph:()=>ph,next:()=>next(),strike}};
}
