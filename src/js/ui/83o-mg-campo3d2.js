/* ====== Minijuegos 3D sin caminar: esquivar (carriles en primera persona) y escalada (pared real con agarres) ======
   Mismo contrato que los originales (mgLane / mgClimb → mgEnd con {score}); sin escena 3D usan la versión 2D. */
function mg5Core(p,done,o){
  const sc=ES.sc,cam=ES.cam,cv=ES.cv,stage=document.getElementById('es3st'),host=mgHost(),$=id=>document.getElementById(id),to=[],objs=[],prevWalk=!!ES.walk;
  let started=false,over=false,el=0;
  const add=x=>{sc.add(x);objs.push(x);return x;};
  const hud=document.createElement('div');hud.className='fps mn';
  hud.innerHTML=`<div class="fps-top"><span id="m5t"></span><div class="mg-time"><i id="m5b"></i></div></div><div class="fps-msg" id="m5m"></div><div class="mn-hint" style="bottom:20px">${o.hint}</div>`;
  const say=(m,ms)=>{const e=$('m5m');if(e){e.textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>{const q=$('m5m');if(q)q.textContent='';},ms||1300);}};
  const api={add,say,to,sc,cam,cv,get over(){return over;},get el(){return el;},
    top(t,frac){const e=$('m5t'),b=$('m5b');if(e)e.textContent=t;if(b&&frac!=null)b.style.width=Math.max(0,Math.min(100,frac*100))+'%';},
    ray(x,y){const r=new THREE.Raycaster();cam.updateMatrixWorld(true);r.setFromCamera(new THREE.Vector2(x||0,y||0),cam);return r;},
    pos(x,y,z){cam.position.set(x,y,z);ES.cx=x;ES.cz=z;if(MGX)MGX.camY=y;},
    fin(res,msg){if(over)return;over=true;say(msg,1500);to.push(setTimeout(()=>mgEnd(done,res),1600));}};
  const nd=ev=>{const r=cv.getBoundingClientRect();return [(ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height*2-1)];};
  const dn=ev=>{if(started&&!over&&o.click){const [x,y]=nd(ev);o.click(api,x,y);}};
  const mv=ev=>{if(started&&!over&&o.move){const [x,y]=nd(ev);o.move(api,x,y);}};
  const kd=e=>{if(started&&!over&&o.key){o.key(api,e.key);if(/^(Arrow|[wasd]$)/i.test(e.key))e.preventDefault();}};
  const off=()=>{to.forEach(clearTimeout);cv.removeEventListener('pointerdown',dn);cv.removeEventListener('pointermove',mv);document.removeEventListener('keydown',kd,true);objs.forEach(x=>sc.remove(x));if(hud.parentNode)hud.remove();
    if(started){ES.cx=0;ES.cz=3.2;ES.pitch=-.1;ES.focus=null;es3WalkSet(prevWalk);}ES.keys={};};
  const start=()=>{if(started)return;started=true;if(host){host.innerHTML='';host.classList.remove('on','dock');}
    es3WalkSet(false);ES.yaw=0;ES.pitch=o.pitch||0;ES.focus=null;ES.vy=0;stage.appendChild(hud);cv.addEventListener('pointerdown',dn);cv.addEventListener('pointermove',mv);document.addEventListener('keydown',kd,true);o.start(api);};
  o.build(api);
  mgxOpen(p,`<div class="sub">${esc(p.intro||'')}</div><div class="btns">${mgxBtn('go',0,0,TX('Empezar','Start','Los')+' ▶','pri')}</div>`);
  MGX={iv:0,drive:true,camY:1.6,to,on(k){if(k==='go')start();},step(dt){if(!started||over)return;el+=dt;o.step(api,dt);},off,dbg:{start,click:(x,y)=>o.click(api,x,y),key:k=>o.key&&o.key(api,k),api}};
}

/* ---------- ESQUIVAR: corres en primera persona; A/D (o ←/→, o tocar a un lado) cambia de carril ---------- */
const _mgLane2D=mgLane;
mgLane=function(p,done){
  if(!mg3OK())return _mgLane2D(p,done);
  const L=p.lanes||3,T=p.time||16,lives=p.lives||2,obs=p.obs&&p.obs.length?p.obs:['🧱'],sp=p.speed||.9,LW=1.7,V=5+sp*3+(p.lvl||0)*.12;
  let lane=Math.floor(L/2),px=0,hits=0,nx=.9,os=[];const laneX=i=>(i-(L-1)/2)*LW,PZ=1.6;
  const cols=['#7a5a3a','#5a6a7a','#7a3a3a','#4a6a4a'];
  const top=a=>a.top(TX('Golpes: ','Hits: ','Treffer: ')+hits+'/'+(lives+1),1-a.el/T);
  mg5Core(p,done,{
    hint:TX('A/D o ←/→: cambiar de carril (o toca a izquierda/derecha)','A/D or ←/→: change lane (or tap left/right)','A/D oder ←/→: Spur wechseln'),pitch:-.08,
    build(a){for(let i=0;i<L;i++){const m=a.add(new THREE.Mesh(new THREE.PlaneGeometry(LW-.12,13),new THREE.MeshBasicMaterial({color:'#d8d0b0',transparent:true,opacity:.16,depthWrite:false,depthTest:false})));m.rotation.x=-Math.PI/2;m.position.set(laneX(i),.035,-4.5);m.renderOrder=4;}},
    start(a){a.pos(0,1.45,PZ);top(a);a.say(TX('¡Esquiva!','Dodge!','Ausweichen!'),1500);},
    key(a,k){if(k==='ArrowLeft'||k==='a'||k==='A')lane=Math.max(0,lane-1);else if(k==='ArrowRight'||k==='d'||k==='D')lane=Math.min(L-1,lane+1);},
    click(a,x){lane=Math.max(0,Math.min(L-1,lane+(x<0?-1:1)));},
    step(a,dt){const tx=laneX(lane);px+=(tx-px)*Math.min(1,dt*9);a.pos(px,1.45+Math.sin(a.el*9)*.025,PZ);
      nx-=dt;if(nx<=0&&a.el<T-1.6){nx=Math.max(.38,.82-(p.lvl||0)*.025)+Math.random()*.5;const A=Math.floor(Math.random()*L),set=[A];if(L>2&&Math.random()<.3)set.push((A+1+Math.floor(Math.random()*(L-1)))%L);
        for(const ln of set){const g=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(1.1,.9,.8),new THREE.MeshStandardMaterial({color:cols[Math.floor(Math.random()*cols.length)],roughness:.9}));b.position.y=.45;g.add(b);
          const s=mg4Emoji(obs[Math.floor(Math.random()*obs.length)],.8);s.position.y=1.25;g.add(s);g.position.set(laneX(ln),0,-11);a.add(g);os.push({g,ln,hit:false,z:-11});}}
      for(const o of os){o.z+=V*dt;o.g.position.z=o.z;const k=Math.max(.15,Math.min(1,(o.z+11)/3));o.g.scale.setScalar(k);
        if(!o.hit&&Math.abs(o.z-PZ)<.65&&Math.abs(o.g.position.x-px)<.85){o.hit=true;hits++;a.say(TX('¡Golpe!','Hit!','Treffer!'),600);a.cam.position.y-=.12;top(a);o.g.children[0].material.color.set('#c33');if(hits>lives)return a.fin({score:0,hits},TX('Derribado','Knocked down','Niedergeschlagen'));}}
      os=os.filter(o=>{if(o.z>PZ+3){a.sc.remove(o.g);return false;}return true;});
      top(a);if(a.el>=T)a.fin({score:Math.max(0,(lives+1-hits)/(lives+1)),hits},TX('¡Has pasado!','Made it!','Geschafft!'));}
  });
};

/* ---------- ESCALADA: pared con agarres; apunta con el ratón y pulsa un agarre al alcance ---------- */
const _mgClimb2D=mgClimb;
mgClimb=function(p,done){
  if(!mg3OK())return _mgClimb2D(p,done);
  const R=p.rows||7,C=p.cols||4,S0=p.stamina||11,RH=.45,CW=.9;let r=0,c=Math.floor(C/2),st=S0,tests=p.hint||0;
  const wk=[];for(let i=0;i<R;i++){wk.push([]);for(let j=0;j<C;j++)wk[i].push(i>0&&i<R-1&&Math.random()<.28);}
  const holds={},gone=new Set(),hx=j=>(j-(C-1)/2)*CW,hy=i=>.55+i*RH;let tgt=1.5,camy=1.5,hov=null,fall=[],busy=false;
  const reach=(i,j)=>{if(gone.has(i+','+j))return false;const dc=Math.abs(j-c);return !(i===r&&j===c)&&((i===r+1&&dc<=1)||(i===r+2&&dc===0)||(i===r&&dc===1));};
  const paint=()=>{for(const k in holds){if(k==='me')continue;const [i,j]=k.split(',').map(Number),m=holds[k];if(!m.visible)continue;const re=reach(i,j),weak=tests>0&&wk[i][j]&&i>r&&i<=r+2,cur=i===r&&j===c;
    m.material.color.set(cur?'#4aa3ff':weak?'#a04030':'#8a7a6a');m.material.emissive.set(re?(hov===k?'#ffffff':'#665522'):'#000000');m.material.emissiveIntensity=re?(hov===k?.9:.7):0;}};
  const top=a=>a.top(TX('Fuerza: ','Stamina: ','Kraft: ')+'█'.repeat(Math.max(0,st))+' '+st,st/S0);
  mg5Core(p,done,{
    hint:TX('Ratón: apunta a un agarre iluminado y haz clic · los lejanos (2 filas) cuestan doble','Mouse: aim at a lit hold and click · far holds (2 rows) cost double','Maus: leuchtenden Griff anklicken'),pitch:.12,
    build(a){const wallH=R*RH+1.6,w=a.add(new THREE.Mesh(new THREE.BoxGeometry(C*CW+1.2,wallH,.2),new THREE.MeshStandardMaterial({color:'#4a433c',roughness:.95})));w.position.set(0,wallH/2,-3.1);
      for(let i=0;i<R;i++)for(let j=0;j<C;j++){const top=i===R-1,m=a.add(new THREE.Mesh(top?new THREE.BoxGeometry(CW*.8,.12,.3):new THREE.DodecahedronGeometry(.16,0),new THREE.MeshStandardMaterial({color:top?'#3a9a5a':'#8a7a6a',roughness:.9})));
        m.position.set(hx(j),hy(i),-2.92);m.rotation.set(Math.random(),Math.random(),Math.random());holds[i+','+j]=m;m.userData.ij=[i,j];}
      const fl=mg4Emoji(p.top||'⛳',.9);fl.position.set(0,hy(R-1)+.5,-2.8);a.add(fl);
      const me=mg4Emoji(p.icon||'🧗',.7);me.position.set(hx(c),hy(0)+.05,-2.7);a.add(me);holds.me=me;paint();},
    start(a){a.pos(0,1.5,1.3);top(a);a.say(TX('Sube con cabeza: cada movimiento cuesta fuerza','Climb smart: every move costs stamina','Klettere klug'),2200);},
    move(a,x,y){const rc=a.ray(x,y),ms=Object.keys(holds).filter(k=>k!=='me').map(k=>holds[k]).filter(m=>m.visible),h=rc.intersectObjects(ms,false)[0];const nk=h?h.object.userData.ij.join(','):null;if(nk!==hov){hov=nk;paint();}},
    click(a,x,y){if(busy)return;const rc=a.ray(x,y),ms=Object.keys(holds).filter(k=>k!=='me').map(k=>holds[k]).filter(m=>m.visible),h=rc.intersectObjects(ms,false)[0];if(!h)return;const [i,j]=h.object.userData.ij;if(!reach(i,j)){a.say(TX('Demasiado lejos','Out of reach','Zu weit'),700);return;}
      const cost=i===r+2?2:1;st-=cost;
      if(wk[i][j]){st-=2;gone.add(i+','+j);fall.push({m:h.object,v:0});a.say(TX('¡Se desmorona!','It crumbles!','Es bricht!'),900);}
      else{r=i;c=j;tgt=1.5+Math.max(0,r*RH-.2);holds.me.position.set(hx(c),hy(r)+.05,-2.7);}
      paint();top(a);
      if(r===R-1&&!wk[i][j]){busy=true;a.fin({score:.6+.4*Math.max(0,st)/S0,st},TX('¡Cima!','Summit!','Gipfel!'));}else if(st<=0){busy=true;a.fin({score:Math.min(.5,r/(R-1)*.5),st},TX('Sin fuerzas','Out of strength','Keine Kraft mehr'));}},
    step(a,dt){camy+=(tgt-camy)*Math.min(1,dt*3);a.pos(0,camy,1.3);for(const f of fall){f.v+=9*dt;f.m.position.y-=f.v*dt;f.m.position.z+=.3*dt;if(f.m.position.y<-1)f.m.visible=false;}}
  });
};
