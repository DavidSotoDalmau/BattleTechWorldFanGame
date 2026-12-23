/* ====== CIUDAD JUGABLE · coches y tiroteos ======
   Coches aparcados que se conducen por las calles (E para subir y bajar), disparo en primera persona (clic / R recargar) con las
   estadísticas de Armas ligeras, peatones que huyen, atropellos y una policía que reacciona al "nivel de búsqueda". */
const CFA={car:null,cars:[],hp:100,heat:0,cops:[],ammo:6,reload:0,gap:0,tr:[],flash:0,hit:0,dead:0,st:null,kills:0,sirt:0};
function cfaCarMesh(col){
  const g=new THREE.Group(),body=cfM(col,{metalness:.5,roughness:.35}),dark=cfM('#1a2230',{metalness:.3,roughness:.2}),glow=new THREE.MeshBasicMaterial({color:'#bfe8ff'}),red=new THREE.MeshBasicMaterial({color:'#ff2a2a'});
  const bx=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;};
  bx(1.9,.55,4.2,body,0,.62,0);bx(1.7,.5,2.2,dark,0,1.12,-.15);bx(1.75,.1,2.3,body,0,1.4,-.15);
  bx(1.7,.08,.5,glow,0,.72,2.11);bx(1.7,.08,.3,red,0,.72,-2.11);
  [[-.95,1.3],[.95,1.3],[-.95,-1.3],[.95,-1.3]].forEach(([x,z])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.28,12),cfM('#101010'));w.rotation.z=Math.PI/2;w.position.set(x,.38,z);g.add(w);});
  bx(2.0,.05,.3,glow,0,.42,0).visible=false;
  return g;
}
function cfaInit(){
  const m=CW.m;CFA.cars.forEach(c=>CF.root.remove(c.g));CFA.cars=[];CFA.cops.forEach(c=>CF.root.remove(c.g));CFA.cops=[];CFA.car=null;CF.car=null;
  const P=cfPalOf(OWN(S.loc)||'def'),cols=['#c8c8d0','#2a4a8a','#8a2a2a','#2a7a5a','#d8b030','#303038'];
  const road=CF.orgOn?m.nodes.map((n,k)=>k).filter(k=>cfoWalk(m.nodes[k].wx*CFK,m.nodes[k].wz*CFK)&&cfoSdf(m.nodes[k].wx*CFK,m.nodes[k].wz*CFK)<-1):m.cells.filter(c=>c.rd&&!c.br);
  for(let i=0;i<Math.min(8,Math.max(4,road.length>>2));i++){
    let x,z,yw,sd=i%2?1:-1;
    if(CF.orgOn){const k=road[Math.floor(hash2(i,31,9)*road.length)],nd=m.nodes[k],nb=m.adj[k],j=nb.length?nb[Math.floor(hash2(i,33,9)*nb.length)][0]:k,n2=m.nodes[j],dx=n2.wx-nd.wx,dz=n2.wz-nd.wz,l=Math.hypot(dx,dz)||1;yw=Math.atan2(dx/l,-dz/l);x=nd.wx*CFK+(-dz/l)*2.2*sd;z=nd.wz*CFK+(dx/l)*2.2*sd;if(!cfOK(x,z)){x=nd.wx*CFK;z=nd.wz*CFK;}}
    else{const c=road[Math.floor(hash2(i,31,9)*road.length)],[cx,cz]=cfWorld(c),nb=cityNb(m,c),ds=[0,1,2,3,4,5].filter(d=>nb[d]&&nb[d].rd),d0=ds.length?ds[Math.floor(hash2(i,33,9)*ds.length)]:0,[dx,dz]=toPx(DIRS[d0][0],DIRS[d0][1]),l=Math.hypot(dx,dz)||1;yw=Math.atan2(dx/l,-dz/l);
      x=cx+Math.cos(yw)*1.8*sd;z=cz+Math.sin(yw)*1.8*sd;if(!cfOK(x,z)){x=cx;z=cz;}}
    const g=cfaCarMesh(cols[i%cols.length]);g.position.set(x,.58,z);g.rotation.y=Math.PI-yw;CF.root.add(g);CFA.cars.push({g,x,z,yaw:yw,v:0});
  }
  cfaHover();
  CFA.st=mgFpsStats();CFA.ammo=CFA.st.mag;CFA.reload=0;CFA.hp=Math.max(CFA.hp,1);
  if(!CF.hud){CF.hud=1;}
}
/* yaw del coche: rotation.y de three; hacia delante = (sin ry, cos ry). */
function cfaNearCar(){let b=null,bd=3.6;for(const c of CFA.cars){const d=Math.hypot(c.x-CF.px,c.z-CF.pz);if(d<bd){bd=d;b=c;}}return b;}
function cfaPrompt(best){
  if(CF.car)return `<kbd>E</kbd> ${TX('Bajar del coche','Get out','Aussteigen')} · ${Math.round(Math.abs(CF.car.v)*3.6)} km/h`;
  if(!best&&cfaNearCar())return `<kbd>E</kbd> 🚗 ${TX('Conducir','Drive','Fahren')}`;return null;}
function cfaEnter(){const c=cfaNearCar();if(!c)return;CF.car=c;CFA.car=c;CF.v=0;cfMsg(TX('W/S acelerar · A/D girar · Mayús turbo · E bajar','W/S gas · A/D steer · Shift boost · E exit','W/S Gas · A/D lenken · Umschalt Turbo · E aus'),2600);}
function cfaExit(){const c=CF.car;if(!c)return;const ca=Math.cos(c.yaw),sa=Math.sin(c.yaw);
  for(const s of [1,-1]){const x=c.x+ca*2.2*s,z=c.z+sa*2.2*s;if(cfOK(x,z)){CF.px=x;CF.pz=z;break;}}
  if(!cfOK(CF.px,CF.pz)){CF.px=c.x;CF.pz=c.z;}CF.yaw=c.yaw;c.v=0;CF.car=null;CFA.car=null;}
function cfaDrive(dt){
  const c=CF.car,k=CF.keys,mx=k.shift?22:15,fw=((k.up||k.w)?1:0)-((k.down||k.s)?1:0),st=(k.d||k.right?1:0)-(k.a||k.left?1:0);
  c.v+=(fw*(fw>0?16:11)*dt);if(!fw)c.v-=Math.sign(c.v)*Math.min(Math.abs(c.v),7*dt);c.v=Math.max(-6,Math.min(mx,c.v));
  c.yaw+=st*Math.min(1,Math.abs(c.v)/5)*1.7*dt*(c.v<0?-1:1);
  const fx=Math.sin(c.yaw),fz=-Math.cos(c.yaw),nx=c.x+fx*c.v*dt,nz=c.z+fz*c.v*dt,pf=Math.sign(c.v||1)*2.2;
  if(cfOK(nx+fx*pf,nz+fz*pf)&&cfOK(nx,nz)){c.x=nx;c.z=nz;}else{if(Math.abs(c.v)>9){CFA.hp-=Math.round(Math.abs(c.v)*.8);CFA.hit=.5;}c.v*=-.25;}
  c.g.position.set(c.x,.58,c.z);c.g.rotation.y=Math.PI-c.yaw;CF.px=c.x;CF.pz=c.z;CF.yaw=c.yaw;
  if(Math.abs(c.v)>4)for(const p of CF.peds){if(p.dead)continue;if(Math.hypot(p.x-c.x,p.z-c.z)<1.7){cfaKill(p,'car');}}
}
function cfaCam(cam){
  const c=CF.car;if(!c)return false;const fx=Math.sin(c.yaw),fz=-Math.cos(c.yaw);
  cam.position.set(c.x-fx*6.4,3.1,c.z-fz*6.4);cam.rotation.set(-.2,-c.yaw,0);return true;
}
/* ---------- disparo ---------- */
function cfaRay(){
  const cam=CF.cam,o=new THREE.Vector3(),d=new THREE.Vector3();cam.getWorldPosition(o);cam.getWorldDirection(d);
  const sp=CFA.st.spread;d.x+=(Math.random()-.5)*sp*2;d.y+=(Math.random()-.5)*sp*2;d.z+=(Math.random()-.5)*sp*2;d.normalize();
  let best=null,bt=90;const tg=[...CF.peds.filter(p=>!p.dead).map(p=>({p,k:'ped',x:p.x,z:p.z})),...CFA.cops.filter(p=>!p.dead).map(p=>({p,k:'cop',x:p.x,z:p.z}))];
  for(const t of tg){const vx=t.x-o.x,vz=t.z-o.z,vy=.9-o.y,tt=vx*d.x+vy*d.y+vz*d.z;if(tt<0||tt>bt)continue;
    const px=o.x+d.x*tt-t.x,py=o.y+d.y*tt-.9,pz=o.z+d.z*tt-t.z;if(Math.hypot(px,pz)<.5&&Math.abs(py)<1){bt=tt;best=t;}}
  return {o,d,t:bt,hit:best};
}
function cfaFire(){
  if(!CF.on||CF.car||CF.menu||cfBusy()||!CFA.st)return;if(CFA.reload>0||CFA.gap>0||CFA.hp<=0)return;
  if(CFA.ammo<=0){CFA.reload=CFA.st.reload;return;}
  CFA.ammo--;CFA.gap=CFA.st.gap;CFA.flash=.07;const r=cfaRay();
  const end=r.o.clone().add(r.d.clone().multiplyScalar(Math.min(r.t,60))),s=r.o.clone().add(new THREE.Vector3(0,-.25,0));
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([s.add(r.d.clone().multiplyScalar(.8)),end]),new THREE.LineBasicMaterial({color:'#ffe9a0',transparent:true,opacity:.9}));CF.root.add(ln);CFA.tr.push({ln,t:.08});
  if(r.hit){if(r.hit.k==='ped'){cfaKill(r.hit.p,'gun');}else{r.hit.p.hp-=1+Math.floor(CFA.st.wl/3);if(r.hit.p.hp<=0)cfaCopDown(r.hit.p);else cfaCopHit(r.hit.p);}CFA.hit=0;CF.hitm=.18;}
  cfaScare(CF.px,CF.pz,26);if(CFA.ammo<=0)CFA.reload=CFA.st.reload;
}
function cfaScare(x,z,rad){for(const p of CF.peds){if(!p.dead&&Math.hypot(p.x-x,p.z-z)<rad)p.panic=7;}}
function cfaFall(g){g.rotation.x=-Math.PI/2;g.position.y=.25;}
function cfaKill(p,how){if(p.dead)return;p.dead=true;cfaFall(p.g);cfaScare(p.x,p.z,18);CFA.kills++;
  CFA.heat=Math.min(5,CFA.heat+(how==='car'?.7:1.2));S.rep=Math.max(0,S.rep-1);cfMsg(TX('¡Has herido a un civil! La policía te busca.','You hurt a civilian! Police are after you.','Zivilist verletzt! Die Polizei sucht dich.'),2200);}
function cfaCopDown(c){if(c.dead)return;c.dead=true;cfaFall(c.g);CFA.heat=Math.min(5,CFA.heat+.5);setTimeout(()=>{try{CF.root.remove(c.g);}catch(e){}},9000);}
function cfaReload(){if(CF.car||CFA.reload>0||CFA.ammo>=CFA.st.mag)return;CFA.reload=CFA.st.reload;}
/* ---------- policía ---------- */
function cfaSpawnCop(){
  const m=CW.m,nodes=m.nodes.filter(n=>Math.hypot(n.wx*CFK-CF.px,n.wz*CFK-CF.pz)>45&&Math.hypot(n.wx*CFK-CF.px,n.wz*CFK-CF.pz)<95);if(!nodes.length)return;
  const n=nodes[Math.floor(Math.random()*nodes.length)],g=new THREE.Group(),cap=new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.0,4,8),cfM('#1d3b8a',{roughness:.7}));cap.position.y=.9;g.add(cap);
  const vs=new THREE.Mesh(new THREE.BoxGeometry(.4,.14,.1),new THREE.MeshBasicMaterial({color:'#6fd4ff'}));vs.position.set(0,1.55,.24);g.add(vs);
  const lt=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:'#ff2a2a'}));lt.position.set(0,2.0,0);g.add(lt);
  const c={g,x:n.wx*CFK,z:n.wz*CFK,hp:3,t:Math.random()*2,lt};g.position.set(c.x,0,c.z);CF.root.add(g);CFA.cops.push(c);
  const key=['guardiad','guardiai','inspectora'][Math.floor(Math.random()*3)];cap.visible=vs.visible=false;let got=false;
  const fb=setTimeout(()=>{if(!got){cap.visible=vs.visible=true;}},2500);
  if(typeof charLoad==='function')charLoad('civil',()=>{});
  if(typeof charLoad==='function')charLoad(key,()=>{try{const ch=charSpawn(key,'stand','#ffffff',.96);try{const A=ch.userData.acts;c.walk=A.cc0_sprint||A.cc0_jog||null;c.idle=A.cc0_pistol||A.idle_de_pie||null;c.hitA=A.cc0_hit||null;if(c.walk&&c.idle){c.walk.setLoop(THREE.LoopRepeat,Infinity);c.idle.setLoop(THREE.LoopRepeat,Infinity);c.walk.timeScale=4/4.2;c.idle.reset().play();c.mv=false;}
      let hb=null;{const J=charM(key).J,ix=J?J.nodes.findIndex(n=>/RightHand$/.test(n.name)):-1;if(ix>=0)hb=ch.getObjectByName('n'+ix);}if(hb&&c.idle===A.cc0_pistol){const gun=new THREE.Group();{const mt=cfM('#15181c',{metalness:.5,roughness:.4});gun.add(cfBox(.032,.04,.17,mt,0,.02,.07,1,1),cfBox(.03,.075,.04,mt,0,-.035,.0,1,1));}hb.updateWorldMatrix(true,false);const ws=Math.max(1e-4,hb.getWorldScale(new THREE.Vector3()).x);gun.scale.setScalar(1/ws);gun.position.set(0,.075/ws,0);hb.add(gun);c.gun=gun;}}catch(e){}got=true;clearTimeout(fb);g.remove(cap);g.remove(vs);lt.scale.setScalar(.001);g.add(ch);CF.mix.push(ch.userData.mix);c.body=ch;}catch(e){cap.visible=vs.visible=true;}});else{cap.visible=vs.visible=true;}
}
function cfaCopHit(c){if(!c.hitA||c.stun>0)return;c.stun=.55;const cur=c.mv?c.walk:c.idle;if(cur)cur.fadeOut(.08);c.hitA.reset();c.hitA.setLoop(THREE.LoopOnce,1);c.hitA.clampWhenFinished=true;c.hitA.fadeIn(.08).play();c.mv=null;}
function cfaDamage(n){CFA.hp-=n;CFA.hit=.4;}
function cfaCops(dt){
  const want=CFA.heat>=1?Math.min(6,1+Math.floor(CFA.heat*1.5)):0;let alive=CFA.cops.filter(c=>!c.dead);
  if(alive.length<want&&(CFA.spw=(CFA.spw||0)-dt)<=0){cfaSpawnCop();CFA.spw=3.5;}
  CFA.sirt+=dt;
  for(const c of alive){const dx=CF.px-c.x,dz=CF.pz-c.z,d=Math.hypot(dx,dz);
    if(c.stun>0){c.stun-=dt;if(c.stun<=0&&c.hitA)c.hitA.fadeOut(.2);c.g.position.set(c.x,0,c.z);c.g.rotation.y=Math.atan2(dx,dz);continue;}
    if(d>14){const s=(CF.car?0:1)*0+4.0*dt,nx=c.x+dx/d*s,nz=c.z+dz/d*s;if(cfOK(nx,nz)){c.x=nx;c.z=nz;}else if(cfOK(nx,c.z))c.x=nx;else if(cfOK(c.x,nz))c.z=nz;}
    if(c.walk&&c.idle){const mvn=d>14;if(mvn!==c.mv){c.mv=mvn;const a=mvn?c.walk:c.idle,b=mvn?c.idle:c.walk;a.reset().fadeIn(.25).play();b.fadeOut(.25);}}
    c.g.position.set(c.x,0,c.z);c.g.rotation.y=Math.atan2(dx,dz);
    if(c.gun&&c.gun.parent&&d<=14){const pq=new THREE.Quaternion();c.gun.parent.getWorldQuaternion(pq);const hw=new THREE.Vector3();c.gun.parent.getWorldPosition(hw);const dir=new THREE.Vector3(CF.px-hw.x,(1.4-hw.y)*.6,CF.pz-hw.z).normalize();c.gun.quaternion.copy(pq.invert().multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir)));c.gun.visible=true;}else if(c.gun)c.gun.visible=false;c.lt.visible=((CFA.sirt*4|0)%2)===0;
    c.t-=dt;if(d<28&&c.t<=0&&CFA.hp>0){c.t=1.1+Math.random()*.7;if(Math.random()<.4)cfaDamage(7);else CF.miss=.2;}}
  if(CFA.heat>0&&!alive.length)CFA.heat=Math.max(0,CFA.heat-dt*.03);else if(CFA.heat>0&&!CFA.cops.some(c=>!c.dead&&Math.hypot(CF.px-c.x,CF.pz-c.z)<60))CFA.heat=Math.max(0,CFA.heat-dt*.08);
  CFA.cops=CFA.cops.filter(c=>!c.dead||c.g.parent);
}
function cfaDown(){
  const fine=Math.min(S.cb,20000+Math.round(CFA.heat*10000));S.cb-=fine;S.out.t=(S.out.t||0)+60;CFA.hp=100;CFA.heat=0;CFA.cops.forEach(c=>CF.root.remove(c.g));CFA.cops=[];
  if(CF.car){CF.car.v=0;CF.car=null;CFA.car=null;}
  const m=CW.m,st=m.nodes[m.start];CF.px=st.wx*CFK;CF.pz=st.wz*CFK;CFA.ammo=CFA.st.mag;save();
  cfMsg(TX('Te han abatido. Despiertas en el puerto; multa de ','You were shot down. You wake at the port; fine of ','Niedergeschossen. Du erwachst am Hafen; Strafe ')+fmt(fine)+' C',4200);
}
function cfaStep(dt){
  if(!CFA.st)return;
  CFA.gap=Math.max(0,CFA.gap-dt);CFA.flash=Math.max(0,CFA.flash-dt);CFA.hit=Math.max(0,CFA.hit-dt);CF.hitm=Math.max(0,(CF.hitm||0)-dt);
  if(CFA.reload>0){CFA.reload-=dt;if(CFA.reload<=0){CFA.reload=0;CFA.ammo=CFA.st.mag;}}
  if(CF.mouse&&!CF.car&&(CF.locked||CF.nolock))cfaFire();
  for(let i=CFA.tr.length-1;i>=0;i--){const t=CFA.tr[i];t.t-=dt;if(t.t<=0){CF.root.remove(t.ln);CFA.tr.splice(i,1);}}
  /* peatones asustados corren; cadáveres quietos */
  cfaCops(dt);cfaHoverStep(dt);
  if(CFA.hp<=0)cfaDown();
  if(CFA.hp<100&&CFA.heat<=0&&!CFA.cops.some(c=>!c.dead))CFA.hp=Math.min(100,CFA.hp+dt*1.5);
  cfaHud();
}
function cfaHud(){
  let h=document.getElementById('cfhud');if(!h&&CF.box){h=document.createElement('div');h.id='cfhud';h.className='cf-hud';h.innerHTML='<div class="cf-xh" id="cfxh"></div><div class="cf-vig" id="cfvig"></div><div class="cf-st" id="cfst"></div>';CF.box.appendChild(h);}
  if(!h)return;const xh=document.getElementById('cfxh'),vg=document.getElementById('cfvig'),st=document.getElementById('cfst');
  xh.style.display=CF.car||CF.menu?'none':'block';xh.className='cf-xh'+(CF.hitm>0?' hit':'');
  vg.style.opacity=Math.min(.75,CFA.hit*1.5+(CFA.hp<35?.25:0))+'';vg.className='cf-vig'+(CFA.flash>0?' fl':'');
  const stars='★'.repeat(Math.ceil(Math.min(5,CFA.heat)))+'☆'.repeat(5-Math.ceil(Math.min(5,CFA.heat)));
  st.innerHTML=`<div class="hp"><i style="width:${Math.max(0,CFA.hp)}%"></i></div><div class="heat${CFA.heat>0?' on':''}">${stars}</div>`+(CF.car?`<div class="am">🚗 ${Math.round(Math.abs(CF.car.v)*3.6)} km/h</div>`:`<div class="am">${CFA.reload>0?TX('Recargando…','Reloading…','Nachladen…'):'▮ '+CFA.ammo+'/'+CFA.st.mag}</div>`);
}

/* ---------- tráfico aéreo y hologramas (estética ultrafuturista) ---------- */
function cfaHover(){
  (CFA.hv||[]).forEach(h=>CF.root.remove(h.g));CFA.hv=[];const e=CF.ext,P=cfPalOf(OWN(S.loc)||'def'),W=e[2]-e[0],H=e[3]-e[1];
  for(let i=0;i<14;i++){
    const g=new THREE.Group(),col=P.neon[i%3],body=new THREE.Mesh(new THREE.BoxGeometry(1.5,.45,3.4),cfM(['#d8dde6','#2a3140','#8a93a4'][i%3],{metalness:.7,roughness:.3})),
      gl=new THREE.Mesh(new THREE.BoxGeometry(1.2,.1,2.8),new THREE.MeshBasicMaterial({color:col})),cb=new THREE.Mesh(new THREE.BoxGeometry(1.1,.35,1.4),cfM('#10182a',{metalness:.5,roughness:.1}));
    gl.position.y=-.3;cb.position.set(0,.35,-.2);g.add(body,gl,cb);
    const ax=i%2,lane=hash2(i,41,3),y=16+hash2(i,42,3)*22,sp=(9+hash2(i,43,3)*9)*(hash2(i,44,3)<.5?-1:1);
    CFA.hv.push({g,ax,lane,y,sp,t:hash2(i,45,3)});CF.root.add(g);
  }
  CFA.hvE=e;
}
function cfaHoverStep(dt){
  if(!CFA.hv)return;const e=CFA.hvE;
  for(const h of CFA.hv){const L=h.ax?e[3]-e[1]:e[2]-e[0];h.t=((h.t+h.sp*dt/L)%1+1)%1;
    if(h.ax){h.g.position.set(e[0]+h.lane*(e[2]-e[0]),h.y,e[1]+h.t*L);h.g.rotation.y=h.sp>0?0:Math.PI;}
    else{h.g.position.set(e[0]+h.t*L,h.y,e[1]+h.lane*(e[3]-e[1]));h.g.rotation.y=h.sp>0?Math.PI/2:-Math.PI/2;}}
}
