/* ====== Minijuegos de campo en 3D dentro del escenario: rastro, búsqueda y observación ======
   Mismo contrato que los originales (mgTrail / mgSearch / mgObserve → mgEnd con {score}), pero se camina por el
   escenario, se apunta con la mirilla y se marca el suelo / las figuras en el propio mundo. Sin escena → versión 2D. */
function mg4Emoji(ch,sz){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.font='88px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,64,70);
  const t=new THREE.CanvasTexture(c);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,depthTest:false}));s.renderOrder=6;s.scale.set(sz||.7,sz||.7,1);return s;}
function mg4Core(p,done,o){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),$=id=>document.getElementById(id),to=[],objs=[],prevWalk=!!ES.walk;
  let started=false,over=false,el=0;
  const add=x=>{if(x.material&&x.material.depthTest===false)x.renderOrder=5;sc.add(x);objs.push(x);return x;};
  const hud=document.createElement('div');hud.className='fps mn';
  hud.innerHTML=`<div class="fps-top"><span id="m4t"></span><div class="mg-time"><i id="m4b"></i></div></div><div class="fps-msg" id="m4m"></div><div class="fps-cross" style="position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border:2px solid #fff;border-radius:50%;opacity:.8;pointer-events:none"></div><div class="mn-hint" style="bottom:20px">${o.hint}</div>`;
  const say=(m,ms)=>{const e=$('m4m');if(e){e.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('m4m');if(q)q.textContent='';},ms||1300);}};
  const api={add,say,to,sc,cam,get over(){return over;},get el(){return el;},
    top(t,frac){const e=$('m4t'),b=$('m4b');if(e)e.textContent=t;if(b&&frac!=null)b.style.width=Math.max(0,Math.min(100,frac*100))+'%';},
    ray(x,y){const r=new THREE.Raycaster();cam.updateMatrixWorld(true);r.setFromCamera(new THREE.Vector2(x||0,y||0),cam);return r;},
    rayL(x,y){const r=this.ray(x,y);sc.updateMatrixWorld(true);r.ray.applyMatrix4(new THREE.Matrix4().copy(sc.matrixWorld).invert());return r;},
    fin(res,msg){if(over)return;over=true;say(msg,1500);to.push(setTimeout(()=>mgEnd(done,res),1600));}};
  const act=ev=>{if(!started||over)return;const lk=document.pointerLockElement===cv;
    if(lk)o.click(api,0,0);else if(ES.nolock&&ev){const r=cv.getBoundingClientRect();o.click(api,(ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height*2-1));}};
  const kd=e=>{if(started&&!over&&o.key)o.key(api,e.key);};
  const off=()=>{to.forEach(clearTimeout);cv.removeEventListener('pointerdown',act);document.removeEventListener('keydown',kd);objs.forEach(x=>sc.remove(x));if(hud.parentNode)hud.remove();
    try{if(document.pointerLockElement===cv)document.exitPointerLock();}catch(e){}if(started){ES.cx=cam.position.x;ES.cz=cam.position.z;ES.focus=null;es3WalkSet(prevWalk);}ES.keys={};};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}for(const id in ES.hs){const h=ES.hs[id];if(h.mk)h.mk.visible=false;}
    cam.position.set(0,cam.position.y,1.6);ES.cx=0;ES.cz=1.6;ES.yaw=0;ES.pitch=-.4;ES.focus=null;ES.vy=0;es3WalkSet(true);stage.appendChild(hud);
    cv.addEventListener('pointerdown',act);document.addEventListener('keydown',kd);o.start(api);};
  o.build(api);
  mgxOpen(p,`<div class="sub">${esc(p.intro||'')}</div><div class="btns">${mgxBtn('go',0,0,TX('Empezar','Start','Los')+' ▶','pri')}</div>`);
  MGX={iv:0,fps:true,look:true,to,on(k){if(k==='go')start();},step(dt){if(!started||over)return;el+=dt;o.step(api,dt);},off,
    dbg:{start,click:(x,y)=>{o.click(api,x||0,y||0);},key:k=>{o.key&&o.key(api,k);},api}};
}
/* rejilla de parcelas en el suelo: centro de celda (x,y) */
const mg4Cell=(W,x,y,t)=>[(x-(W-1)/2)*(t||1.5),-1.2-y*(t||1.5)];
const mg4TileAt=(r,W,H,t)=>{t=t||1.5;const ray=r.ray,pl=new THREE.Plane(new THREE.Vector3(0,1,0),-.03),v=new THREE.Vector3();if(!ray.intersectPlane(pl,v))return null;
  const x=Math.round(v.x/t+(W-1)/2),y=Math.round((-v.z-1.2)/t);return(x>=0&&x<W&&y>=0&&y<H)?[x,y]:null;};

/* ---------- RASTRO: sigue las huellas, señalando con la mirilla la siguiente pisada ---------- */
const _mgTrail2D=mgTrail;
mgTrail=function(p,done){
  if(!mg3OK())return _mgTrail2D(p,done);
  const W=p.w||7,H=p.h||5,fails=p.fails||4;let cur=[0,1+Math.floor(Math.random()*(H-2))];const path=[cur.slice()];
  while(path.length<W+2&&cur[0]<W-1){const mv=[[1,0],[1,0],[0,1],[0,-1]].filter(([a,b])=>{const nx=cur[0]+a,ny=cur[1]+b;return nx>=0&&nx<W&&ny>=0&&ny<H&&!path.some(q=>q[0]===nx&&q[1]===ny);});if(!mv.length)break;const [a,b]=mv[Math.floor(Math.random()*mv.length)];cur=[cur[0]+a,cur[1]+b];path.push(cur.slice());}
  let idx=0,errs=0;const tiles={},marks=[];
  const mark=(x,y,ch,sz)=>{const [cx,cz]=mg4Cell(W,x,y),s=mg4Emoji(ch,sz||.8);s.position.set(cx,.5,cz);return s;};
  mg4Core(p,done,{
    hint:TX('WASD andar · ratón mirar · clic: señala la siguiente pisada','WASD move · mouse look · click: point at the next footprint','WASD gehen · Maus · Klick: nächste Spur'),
    build(a){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=a.add(new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),new THREE.MeshBasicMaterial({color:'#6a5a3a',transparent:true,opacity:.28,depthWrite:false,depthTest:false})));m.rotation.x=-Math.PI/2;const [cx,cz]=mg4Cell(W,x,y);m.position.set(cx,.03,cz);tiles[x+','+y]=m;}
      const s0=a.add(mark(path[0][0],path[0][1],p.mark||'🐾'));marks.push(s0);},
    start(a){a.top(TX('Pistas falsas: ','Wrong tries: ','Fehlversuche: ')+errs+'/'+fails);a.say(TX('Apunta a la siguiente pisada','Aim at the next footprint','Ziele auf die nächste Spur'),2200);
      const nx=path[1];if(nx){const [px,pz]=mg4Cell(W,path[0][0],path[0][1]);const ar=a.add(new THREE.Mesh(new THREE.ConeGeometry(.2,.5,10),new THREE.MeshBasicMaterial({color:'#ffd54a'})));ar.position.set(px,.9,pz);ar.userData.arrow=1;marks.arrow=ar;}},
    click(a,x,y){const t=mg4TileAt({ray:a.rayL(x,y).ray},W,H);if(!t)return;const nx=path[idx+1];if(!nx)return;
      if(t[0]===nx[0]&&t[1]===nx[1]){idx++;const last=idx>=path.length-1;marks.push(a.add(mark(t[0],t[1],last?(p.goal||'🏁'):(p.mark||'🐾'),last?1:.8)));tiles[t[0]+','+t[1]].material.color.set('#3a7a4a');
        if(marks.arrow){const [cx,cz]=mg4Cell(W,t[0],t[1]);marks.arrow.position.set(cx,.9,cz);marks.arrow.visible=!last;}
        if(last)a.fin({score:Math.max(.4,1-errs/(fails+1)),errs},TX('Has dado con el rastro','You found the trail','Spur gefunden'));}
      else if(!tiles[t[0]+','+t[1]].userData.bad&&!(path.slice(0,idx+1).some(q=>q[0]===t[0]&&q[1]===t[1]))){errs++;tiles[t[0]+','+t[1]].userData.bad=1;tiles[t[0]+','+t[1]].material.color.set('#a33');tiles[t[0]+','+t[1]].material.opacity=.5;a.add(mark(t[0],t[1],'✖',.7));
        a.top(TX('Pistas falsas: ','Wrong tries: ','Fehlversuche: ')+errs+'/'+fails);if(errs>fails)a.fin({score:Math.min(.4,idx/path.length*.5),errs},TX('Has perdido el rastro','You lost the trail','Spur verloren'));}},
    step(a,dt){if(marks.arrow&&marks.arrow.visible){marks.arrow.rotation.y+=dt*2.5;marks.arrow.position.y=.9+Math.sin(a.el*4)*.08;}}
  });
};

/* ---------- BÚSQUEDA: sondea la parcela; cada sondeo dice si hay algo cerca ---------- */
const _mgSearch2D=mgSearch;
mgSearch=function(p,done){
  if(!mg3OK())return _mgSearch2D(p,done);
  const W=p.w||6,H=p.h||4,K=p.items||1,P=p.probes||8,warm=(p.hint||0)>0;let used=0,found=0;const tg=new Set();while(tg.size<K)tg.add(Math.floor(Math.random()*W)+','+Math.floor(Math.random()*H));
  const tgs=[...tg].map(s=>s.split(',').map(Number)),res={},tiles={};
  const topTxt=()=>(p.probe||TX('Sondeos','Probes','Sonden'))+': '+(P-used)+' · '+(p.what||TX('Hallados','Found','Gefunden'))+': '+found+'/'+K;
  mg4Core(p,done,{
    hint:TX('WASD andar · ratón mirar · clic: sondear la parcela que miras','WASD move · mouse look · click: probe the plot you look at','WASD gehen · Maus · Klick: Feld sondieren'),
    build(a){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=a.add(new THREE.Mesh(new THREE.PlaneGeometry(1.4,1.4),new THREE.MeshBasicMaterial({color:'#7a6a4a',transparent:true,opacity:.35,depthWrite:false,depthTest:false})));m.rotation.x=-Math.PI/2;const [cx,cz]=mg4Cell(W,x,y);m.position.set(cx,.03,cz);tiles[x+','+y]=m;}},
    start(a){a.top(topTxt());a.say(TX('Sondea con cabeza: tienes '+P+' intentos','Probe wisely: '+P+' tries','Sondiere klug: '+P+' Versuche'),2200);},
    click(a,x,y){const t=mg4TileAt({ray:a.rayL(x,y).ray},W,H);if(!t)return;const k=t[0]+','+t[1];if(res[k])return;used++;const [cx,cz]=mg4Cell(W,t[0],t[1]);
      const hit=tgs.some(q=>q[0]===t[0]&&q[1]===t[1]);
      if(hit){found++;res[k]='hit';tiles[k].material.color.set('#2fbf6a');tiles[k].material.opacity=.6;const s=a.add(mg4Emoji(p.found||'✅',1));s.position.set(cx,.8,cz);a.say(TX('¡Hallado!','Found!','Gefunden!'),1100);}
      else{const d=Math.min(...tgs.filter(q=>res[q[0]+','+q[1]]!=='hit').map(q=>Math.abs(q[0]-t[0])+Math.abs(q[1]-t[1])),9);res[k]=d<=1?'🔥':d<=2?'🟧':'🟦';
        tiles[k].material.color.set(warm?(d<=1?'#e0502a':d<=2?'#e09a2a':'#2a6ae0'):'#555');tiles[k].material.opacity=.55;if(warm){const s=a.add(mg4Emoji(res[k],.6));s.position.set(cx,.5,cz);}}
      a.top(topTxt());if(found>=K||used>=P)a.to.push(setTimeout(()=>a.fin({score:found/K*(found===K?(.7+.3*(P-used)/P):.85),found},found>=K?TX('Todo localizado','All located','Alles gefunden'):TX('Sin sondeos','Out of probes','Keine Sonden mehr')),300));},
    step(){}
  });
};

/* ---------- OBSERVACIÓN: vigila a la gente y marca a quien se delata ---------- */
const _mgObserve2D=mgObserve;
mgObserve=function(p,done){
  if(!mg3OK())return _mgObserve2D(p,done);
  const N=p.n||8,K=p.sus||3,T=(p.time||22),noise=Math.max(.04,.16-(p.lvl||0)*.02),tell=p.tells&&p.tells.length?p.tells:['❗'],calm=p.calm&&p.calm.length?p.calm:['🙂'];
  const sus=new Set();while(sus.size<K)sus.add(Math.floor(Math.random()*N));const mk=new Set(),fig=[];let acc=0;
  const cols=['#3a5a8a','#8a3a3a','#3a7a5a','#7a6a2a','#6a3a7a','#2a6a7a','#8a5a2a','#5a5a5a'];
  const fin=a=>{let ok=0,bad=0;mk.forEach(i=>sus.has(i)?ok++:bad++);a.fin({score:Math.max(0,(ok-bad*.5)/K),ok,bad},TX('Fin de la vigilancia','Watch over','Beobachtung beendet'));};
  mg4Core(p,done,{
    hint:TX('Mira a la gente · clic: marcar/desmarcar · Intro: dar aviso','Watch people · click: mark/unmark · Enter: raise alarm','Leute beobachten · Klick: markieren · Enter: Alarm'),
    build(a){for(let i=0;i<N;i++){const an=(i/N)*Math.PI*.75-Math.PI*.375,R=6.5,x=Math.sin(an)*R,z=-1.5-Math.cos(an)*R*.9;
        const g=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.9,4,10),new THREE.MeshStandardMaterial({color:cols[i%cols.length],roughness:.8})),head=new THREE.Mesh(new THREE.SphereGeometry(.2,12,10),new THREE.MeshStandardMaterial({color:'#e0b890',roughness:.8}));
        body.position.y=.85;head.position.y=1.65;g.add(body,head);const ring=new THREE.Mesh(new THREE.TorusGeometry(.5,.04,6,24),new THREE.MeshBasicMaterial({color:'#ffd54a'}));ring.rotation.x=Math.PI/2;ring.position.y=.05;ring.visible=false;g.add(ring);
        const ic=mg4Emoji(calm[0],.62);ic.position.y=2.25;g.add(ic);g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,3.2-z)+Math.PI;a.add(g);fig.push({g,ring,ic,hit:[body,head],i});}},
    start(a){a.top(TX('Marcados: 0','Marked: 0','Markiert: 0'),1);a.say(TX('Observa los gestos de cada uno','Watch everyone’s gestures','Beobachte die Gesten'),2200);},
    click(a,x,y){const r=a.ray(x,y);let best=null,bd=1e9;for(const f of fig){const h=r.intersectObjects(f.hit,false)[0];if(h&&h.distance<bd){bd=h.distance;best=f;}}
      if(!best)return;if(mk.has(best.i)){mk.delete(best.i);best.ring.visible=false;}else{mk.add(best.i);best.ring.visible=true;}a.top(TX('Marcados: ','Marked: ','Markiert: ')+mk.size);},
    key(a,k){if(k==='Enter'||k==='f'||k==='F')fin(a);},
    step(a,dt){acc+=dt;if(acc>=1.7){acc=0;for(const f of fig){const q=sus.has(f.i)?.55:noise,ch=Math.random()<q?tell[Math.floor(Math.random()*tell.length)]:calm[Math.floor(Math.random()*calm.length)],n=mg4Emoji(ch,.62);f.ic.material.map=n.material.map;f.ic.material.needsUpdate=true;}}
      for(const f of fig)f.g.children[0].position.y=.85+Math.sin(a.el*2+f.i)*.012;
      a.top(TX('Marcados: ','Marked: ','Markiert: ')+mk.size,1-a.el/T);if(a.el>=T)fin(a);}
  });
};
