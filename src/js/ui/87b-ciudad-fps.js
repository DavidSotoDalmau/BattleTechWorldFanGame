/* ====== CIUDAD JUGABLE EN PRIMERA PERSONA ======
   El distrito se recorre en primera persona (WASD + ratón, flechas, Mayús para correr). Un minimapa muestra los lugares accionables
   (punto verde abierto, rojo cerrado), los trabajos locales (icono de contrato 📄) y los contratos de habilidad (admiración amarilla ❗).
   Reloj en tiempo real: el día va de las 06:00 a las 24:00 y las franjas (mañana, tarde, noche) salen de la hora.
   Se reutiliza la rejilla hexagonal de cityGen: cada casilla mide CFK metros de radio. */
const CFK=9,CFEND=1080,CFR=.62;
const CF={ok:null,on:false,r:null,sc:null,cam:null,cv:null,box:null,root:null,key:null,win:[],bulbs:[],spin:[],keys:{},yaw:0,pitch:0,px:0,pz:0,v:0,marks:[],peds:[],mix:[],raf:0,clk:0,wp:null,locked:false,nolock:false,near:null,lamps:[],lpool:[],stars:null,bob:0,paused:false,menu:false,msg:0};
const CFSLOT=['Mañana','Tarde','Noche'];
const cfSlotOf=t=>Math.max(0,Math.min(2,Math.floor(t/360)));
const cfHour=t=>6+t/60;
const cfHM=t=>{const h=cfHour(t),hh=Math.floor(h)%24,mm=Math.floor((h-Math.floor(h))*60);return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');};
/* celdas caminables conectadas con el centro: los bolsillos aislados (parques rodeados de edificios) no sirven para colocar a nadie */
function cfMain(m){if(m.__main)return m.__main;const st=[m.hub&&cfWalk(m.hub)?m.hub:m.cells.find(cfWalk)],seen=new Set(st.map(c=>c&&c.i));
  while(st.length){const a=st.pop();if(!a)break;for(let d=0;d<6;d++){const q=m.at[hk(a.q+DIRS[d][0],a.r+DIRS[d][1])];if(q&&cfWalk(q)&&!seen.has(q.i)){seen.add(q.i);st.push(q);}}}
  return m.__main=seen;}
const cfWalk=c=>!!c&&(c.rd||c.t==='plaza'||c.t==='park');
const cfWorld=c=>[c.wx*CFK,c.wz*CFK];
function cfCell(m,x,z){if(m.org)return cfoCell(m,x,z);const xs=x/CFK,zs=z/CFK,q=xs/1.5,r=zs/Math.sqrt(3)-q/2;let rx=Math.round(q),rz=Math.round(r),ry=Math.round(-q-r);const dx=Math.abs(rx-q),dz=Math.abs(rz-r),dy=Math.abs(ry+q+r);if(dx>dz&&dx>dy)rx=-rz-ry;else if(dz>dy)rz=-rx-ry;return m.at[hk(rx,rz)]||null;}
function cfOK(x,z){if(CW.m.org)return cfoWalk(x,z);const m=CW.m,c=cfCell(m,x,z);if(!cfWalk(c))return false;const [cx,cz]=cfWorld(c),lim=.866*CFK-1.1;
  for(let d=0;d<6;d++){const n=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(n&&cfWalk(n))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez);if(((x-cx)*ex+(z-cz)*ez)/l>lim)return false;}return true;}

function cfInit(){
  if(CF.ok===false||typeof THREE==='undefined')return false;if(CF.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.1,520);cam.rotation.order='YXZ';
    CF.hemi=new THREE.HemisphereLight(0xffffff,0x4c4a50,.9);CF.dl=new THREE.DirectionalLight(0xffffff,1);CF.dl.position.set(40,80,30);sc.add(CF.hemi,CF.dl);
    for(let i=0;i<5;i++){const l=new THREE.PointLight(0xffd9a0,0,26,1.5);sc.add(l);CF.lpool.push(l);}
    GFX3.setup(r,sc,{exp:.9});r.domElement.className='cfcv';CF.r=r;CF.sc=sc;CF.cam=cam;CF.cv=r.domElement;CF.ok=true;return true;
  }catch(e){CF.ok=false;CF.r=null;return false;}
}

/* ---------- construcción del mundo ---------- */
function cfTiles(list,mat,top,h){
  if(CF.orgOn||!list.length)return;const im=new THREE.InstancedMesh(hexG,mat,list.length),d=new THREE.Object3D();
  list.forEach((c,i)=>{d.position.set(c.wx*CFK,top-h/2,c.wz*CFK);d.scale.set(CFK*1.001,h,CFK*1.001);d.updateMatrix();im.setMatrixAt(i,d.matrix);});CF.root.add(im);
}
function cfLabelTex(txt,ic,col){return br3Tex(512,128,(g,W,H)=>{g.fillStyle='rgba(6,10,18,.92)';g.fillRect(0,0,W,H);g.strokeStyle=col;g.lineWidth=7;g.strokeRect(5,5,W-10,H-10);g.fillStyle=col;g.font='64px system-ui';g.textBaseline='middle';g.fillText(ic,22,H/2+4);let fs=58;g.fillStyle='#fff';do{g.font='800 '+fs+'px "Big Shoulders Display","Arial Narrow",sans-serif';fs-=2;}while(g.measureText(txt).width>W-130&&fs>18);g.fillText(txt,112,H/2+4);});}
function cfIconTex(kind,open){
  return br3Tex(128,128,(g,W,H)=>{g.clearRect(0,0,W,H);
    if(kind==='poi'){g.fillStyle=open?'#2fd36a':'#e5383b';g.beginPath();g.arc(64,64,40,0,7);g.fill();g.lineWidth=8;g.strokeStyle='#fff';g.stroke();}
    else if(kind==='job'){g.fillStyle='#2f6fe0';g.beginPath();g.arc(64,64,48,0,7);g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.fillRect(40,28,48,70);g.fillStyle='#2f6fe0';for(let i=0;i<4;i++)g.fillRect(48,40+i*14,32,5);}
    else if(kind==='enc'){g.fillStyle='#ffd23f';g.beginPath();g.arc(64,64,48,0,7);g.fill();g.lineWidth=7;g.strokeStyle='#222';g.stroke();g.fillStyle='#222';g.font='900 82px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('!',64,70);}
    else{g.fillStyle='#c9a227';g.beginPath();g.arc(64,64,44,0,7);g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.font='900 56px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('★',64,68);}});
}
function cfBuildWorld(){
  CF.orgOn=false;CF.blds=[];CF.realN=0;
  const m=CW.m,K=CFK,code=OWN(S.loc)||'def',styles=cfStyleOf(code),P=cfPalOf(code);
  if(CF.root){CF.sc.remove(CF.root);fc3Clear(CF.root);}
  CF.root=new THREE.Group();CF.sc.add(CF.root);CF.win=[];CF.bulbs=[];CF.spin=[];CF.facm=null;CF.mats=null;CF.neon=null;CF.lamps=[];CF.props=[];CF.sanit=null;CF.peds=[];CF.marks=[];CF.anim=[];
  const by={res:[],park:[],plaza:[],w:[],road:[],br:[]};
  m.cells.forEach(c=>{if(c.br)by.br.push(c);else if(c.t==='w')by.w.push(c);else if(c.t==='road')by.road.push(c);else if(c.t==='plaza')by.plaza.push(c);else if(c.t==='park')by.park.push(c);else by.res.push(c);});
  CF.orgOn=false;try{cfoGround(m,by);}catch(e){console.warn('organico',e);CF.orgOn=false;}
  cfTiles(by.res,new THREE.MeshStandardMaterial({color:'#9aa0a8',map:fc3Tex('concrete',4,4),roughness:.95}),.28,.6);
  cfTiles(by.park,new THREE.MeshStandardMaterial({map:fc3Tex('grass',5,5),roughness:1}),.12,.6);
  cfTiles(by.plaza,new THREE.MeshStandardMaterial({map:fc3Tex('marble',3,3),roughness:.5}),.06,.6);
  cfTiles(by.road,new THREE.MeshStandardMaterial({color:'#5d5c57',roughness:1}),0,.6);
  cfTiles(by.br,new THREE.MeshStandardMaterial({color:'#8a8d93',roughness:.8}),0,.6);
  cfTiles(by.w.concat(by.br),new THREE.MeshStandardMaterial({color:'#2d6a98',roughness:.2,metalness:.3,emissive:'#12425f',emissiveIntensity:.6}),-.5,.2);
  const bs=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),new THREE.MeshBasicMaterial({color:'#0b1220'}));bs.rotation.x=-Math.PI/2;bs.position.y=-3;CF.root.add(bs);
  /* asfalto con marcas por máscara de vecinos */
  if(!CF.orgOn)  m.cells.filter(c=>c.rd).forEach(c=>{let mask=0;cityNb(m,c).forEach((n,d)=>{if(n&&n.rd)mask|=1<<d;});
    CF.rtex=CF.rtex||new Map();let mt=CF.rtex.get(mask);
    if(!mt){const t=new THREE.CanvasTexture(rd3Canvas(mask||63));t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;mt=new THREE.MeshStandardMaterial({map:t,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});CF.rtex.set(mask,mt);}
    const p=new THREE.Mesh(RD3G,mt);p.scale.setScalar(K);p.position.set(c.wx*K,.03,c.wz*K);CF.root.add(p);});
  /* edificios */
  const dirTo=(c,d)=>{const [dx,dz]=toPx(DIRS[d][0],DIRS[d][1]);return Math.atan2(dx,dz);};
  const rndOf=(seed)=>{let q=(seed*2654435761)>>>0||1;return()=>{q=(q*16807)%2147483647;return q/2147483647;};};
  (CF.orgOn?m.org.lots:m.cells).forEach(c=>{
    if(!(c.t==='res'||c.t==='poi'||c.t==='lm'))return;
    const nb=CF.orgOn?[]:cityNb(m,c);let d0=CF.orgOn?0:(c.side!=null?c.side:nb.findIndex(n=>n&&n.rd));if(d0<0)d0=nb.findIndex(n=>n&&n.t==='plaza');if(d0<0)d0=0;
    const ry=CF.orgOn?0:dirTo(c,d0),rnd=rndOf(c.i*131+7),poi=c.t!=='res',dt=CF.orgOn?Math.max(0,5-c.dh):Math.max(0,5-hdist(c,m.hub)),
      grp=new THREE.Group(),og=CF.orgOn?cfoBld(c):null;grp.position.set(og?og.x:c.wx*K,og?og.y:.58,og?og.z:c.wz*K);grp.userData.org=1;if(og){grp.userData.bld=1;(CF.blds||(CF.blds=[])).push(grp);}if(og&&c.lw)grp.scale.x=Math.max(.95,Math.min(1.35,(c.lw-.8)/9.6));grp.rotation.y=og?og.ry:ry;if(og&&c.dnn>.35&&c.t==='res'){const hh=hash2(c.i,8,8);grp.scale.y=1+c.dnn*(hh<.35?2.6:hh<.7?1.4:.5);}CF.root.add(grp);
    const mk=(style,w,d,h,x,z,real)=>{const b=cfBuilding(style,w,d,h,code,rnd,real);b.position.set(x,0,z);grp.add(b);return b;};
    if(poi){const st=styles[Math.floor(hash2(c.i,4,4)*styles.length)],h=16+dt*3+rnd()*6,pbld=mk(st,9.5,8.5,h,0,-.8,true);
      const p=c.t==='lm'?{n:LT(c.lm.n),ic:c.lm.ic,col:c.lm.col}:POIS.find(q=>q.id===c.id);
      if(p){const sg=new THREE.Mesh(new THREE.PlaneGeometry(6.4,1.6),new THREE.MeshBasicMaterial({map:cfLabelTex(p.n,p.ic,p.col||'#ffd166'),side:THREE.DoubleSide}));sg.position.set(0,5.6,4.0);grp.add(sg);
        const dr=(typeof cfDoorMesh==='function')?cfDoorMesh(p.col||'#ffd166',pbld,grp,c.i):new THREE.Mesh(new THREE.BoxGeometry(2.6,3.6,.3),new THREE.MeshBasicMaterial({color:p.col||'#ffd166'}));if(!dr.userData.strip){dr.position.set(0,1.8,3.5);}grp.add(dr);c.cfDoor=dr;
        const ht=br3Tex(128,128,(g,W,H)=>{g.clearRect(0,0,W,H);g.font='84px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor=p.col||'#7cf5ff';g.shadowBlur=18;g.fillText(p.ic||'★',64,70);g.strokeStyle=p.col||'#7cf5ff';g.lineWidth=3;g.strokeRect(6,6,116,116);}),hl=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({map:ht,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}));hl.position.set(0,h+4.5,-.8);grp.add(hl);CF.spin.push(hl);c.cfHolo=hl;}}
    else if(typeof cfcBuildRes==='function'&&cfcBuildRes(c,grp,mk,rnd,code,styles,dt)){}
    else{const r=hash2(c.i,2,5),n=r<.4?1:r<.75?2:3,h0=10+dt*5+hash2(c.i,3,6)*14;
      if(n===1)mk(styles[Math.floor(hash2(c.i,5,5)*styles.length)],9.5,8.5,h0,0,-.6,true);
      else if(n===2){[-1,1].forEach((s,k)=>mk(styles[Math.floor(hash2(c.i,6+k,5)*styles.length)],6.2,8,h0*(k?.75:1),s*3.6,-.8,true));}
      else{[[-3.6,-1.5],[3.6,-1.5],[0,2.5]].forEach(([x,z],k)=>mk(styles[Math.floor(hash2(c.i,9+k,5)*styles.length)],5.6,5.4,h0*(.55+.2*k),x,z-1,true));}}
  });
  /* parques, plaza y farolas */
  const lampM=(x,z)=>{const t=(typeof cfcTpl==='function')?cfcTpl('bld_lamp'):null;if(!t)return false;
    if(!t.pole){t.g.updateMatrixWorld(true);const V=[];t.g.traverse(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)V.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));}});
      let sx=0,sz=0,n=0;V.forEach(v=>{if(v.y<t.sz.y*.08){sx+=v.x;sz+=v.z;n++;}});const px=sx/Math.max(1,n),pz=sz/Math.max(1,n);let hx=0;V.forEach(v=>{if(v.y>t.sz.y*.8&&Math.abs(v.x-px)>Math.abs(hx))hx=v.x-px;});t.pole={x:px,z:pz,hx};}
    const k=5.6/t.sz.y,yaw=Math.round(((x*7.3+z*3.1)%4+4)%4)*Math.PI/2,c2=t.g.clone(true),g=new THREE.Group(),w=new THREE.Group();c2.scale.setScalar(k);c2.position.set(-t.pole.x*k,0,-t.pole.z*k);w.add(c2);w.rotation.y=yaw;g.add(w);g.position.set(x,0,z);
    const hx=t.pole.hx*k,b=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),new THREE.MeshBasicMaterial({color:'#ffe3a0'}));b.position.set(Math.cos(yaw)*hx,5.25,-Math.sin(yaw)*hx);g.add(b);
    CF.root.add(g);CF.bulbs.push(b);const lp=[x+Math.cos(yaw)*hx,5.2,z-Math.sin(yaw)*hx];CF.lamps.push(lp);CF.props.push({x,z,parts:[g],bulb:b,lamp:lp,kind:'lamp'});return true;};
  const lamp=(x,z)=>{if(lampM(x,z))return;const pole=cfCyl(.07,.1,5,cfM('#2a2f36',{metalness:.6}),x,2.5,z,6),b=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),new THREE.MeshBasicMaterial({color:'#ffe3a0'}));b.position.set(x,5.1,z);CF.root.add(pole,b);CF.bulbs.push(b);const lp=[x,5,z];CF.lamps.push(lp);CF.props.push({x,z,parts:[pole,b],bulb:b,lamp:lp,kind:'lamp'});};
  by.park.forEach(c=>{const [cx,cz]=cfWorld(c);for(let k=0;k<7;k++){const a=hash2(c.i,k,11)*6.28,rr=2+hash2(c.i,k,12)*5.2,x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr,s=.8+hash2(c.i,k,13)*.7,tr=new THREE.Group();
      tr.add(cfCyl(.22*s,.3*s,3*s,cfM('#5a3f28'),0,1.5*s,0,6));const f=new THREE.Mesh(new THREE.IcosahedronGeometry(1.7*s,0),cfM(k%3?'#2f7a3a':'#3f9a4a',{roughness:1}));f.position.y=3.8*s;f.scale.y=1.2;tr.add(f);tr.position.set(x,.12,z);CF.root.add(tr);}
    const b=cfBox(2,.12,.6,cfM('#6a4a2a'),cx+1.5,.5,cz-1,1,1);CF.root.add(b);});
  by.plaza.forEach(c=>{const [cx,cz]=cfWorld(c);CF.root.add(cfCyl(3.4,3.6,.7,cfM('#cfd6dc'),cx,.4,cz,24));const wt=cfCyl(3,3,.2,new THREE.MeshStandardMaterial({color:'#3a8fd0',emissive:'#1a5a8a',emissiveIntensity:.8,roughness:.1}),cx,.78,cz,24);CF.root.add(wt);
    const tk=new THREE.Mesh(new THREE.TorusKnotGeometry(1.1,.28,80,10),new THREE.MeshBasicMaterial({color:P.neon[0]}));tk.position.set(cx,3.2,cz);CF.root.add(tk);CF.spin.push(tk);});
  cfEdges(m).forEach(e=>{if(hash2(e.i,e.d,21)<.5){const pp=CF.orgOn?cfSnapW(e.cx+e.nx*K*.8,e.cz+e.nz*K*.8,2.3,3.3):[e.cx+e.nx*K*.8,e.cz+e.nz*K*.8];lamp(pp[0],pp[1]);}});
  /* cielo estrellado */
  if(!CF.stars){const pos=[];for(let i=0;i<500;i++){const a=Math.random()*6.28,b=Math.random()*1.3+.1,r=380;pos.push(Math.cos(a)*Math.cos(b)*r,Math.sin(b)*r,Math.sin(a)*Math.cos(b)*r);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));CF.stars=new THREE.Points(g,new THREE.PointsMaterial({color:'#ffffff',size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false}));CF.sc.add(CF.stars);}
  /* extensión del mapa para el minimapa */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;m.cells.forEach(c=>{x0=Math.min(x0,c.wx*K);x1=Math.max(x1,c.wx*K);z0=Math.min(z0,c.wz*K);z1=Math.max(z1,c.wz*K);});
  if(!CF.orgOn)CF.ext=[x0-K,z0-K,x1+K,z1+K];cfMiniBase();
  CF.key=m;
}
/* ---------- marcadores: lugares, trabajos locales y contratos de habilidad ---------- */
function cfPlaceSeed(id){let h=0;String(id).split('').forEach(ch=>{h=(h*31+ch.charCodeAt(0))|0;});return Math.abs(h);}
function cfAddMark(o){
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:cfIconTex(o.kind,o.open),transparent:true,depthTest:false,fog:false}));sp.scale.set(o.kind==='poi'?2.6:3,o.kind==='poi'?2.6:3,1);sp.position.set(o.x,o.y||8,o.z);sp.renderOrder=9;CF.root.add(sp);o.sp=sp;
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.7,2.1,32),new THREE.MeshBasicMaterial({color:o.kind==='poi'?(o.open?'#2fd36a':'#e5383b'):o.kind==='job'?'#2f6fe0':o.kind==='enc'?'#ffd23f':'#c9a227',transparent:true,opacity:.75,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(o.x,.12,o.z);CF.root.add(ring);o.ring=ring;
  CF.marks.push(o);return o;
}
function cfBuildMarks(){
  const m=CW.m,K=CFK;CF.marks.forEach(o=>{CF.root.remove(o.sp);CF.root.remove(o.ring);});CF.marks=[];
  const slot=cfSlotOf(S.out.t||0);
  /* lugares de interés (la puerta está en el borde entre el edificio y la calle) */
  m.cells.filter(c=>c.t==='poi'||c.t==='lm').forEach(c=>{
    const lm=c.t==='lm',p=lm?{id:c.id,n:LT(c.lm.n),ic:c.lm.ic,s:[0,1,2]}:POIS.find(q=>q.id===c.id);if(!p)return;
    const dn=CF.orgOn?null:m.hexNodes?m.hexNodes.nodes[c.door].cell:m.nodes[c.door].cell,[ax,az]=cfWorld(c),[bx,bz]=dn?cfWorld(dn):[ax,az];
    const open=lm?effRep()>=c.lm.rep:p.s.includes(slot);
    const dp=CF.orgOn?cfoDoor(c):[ax*.34+bx*.66,az*.34+bz*.66];cfAddMark({kind:lm?'lm':'poi',id:c.id,cell:c,x:dp[0],z:dp[1],y:7.8,open,name:p.n,ic:p.ic,p,r:5.2});});
  /* trabajos locales y contratos: un cliente en una calle o plaza */
  const mainSet=CF.orgOn?null:cfMain(m),spots=CF.orgOn?cfSpots(m):m.cells.filter(c=>(c.rd||c.t==='plaza'||c.t==='park')&&mainSet.has(c.i)),used=new Set();
  const pickSpot=(id)=>{let k=cfPlaceSeed(id)%spots.length,tries=0;while(used.has(spots[k].i)&&tries++<spots.length)k=(k+1)%spots.length;used.add(spots[k].i);return spots[k];};
  const jobs=(typeof jobsEnsure==='function'?jobsEnsure():[]);
  jobs.forEach(j=>{const c=pickSpot('j'+j.id),[cx,cz]=cfWorld(c),a=cfPlaceSeed('a'+j.id)%628/100;let x=cx+Math.cos(a)*3.2,z=cz+Math.sin(a)*3.2;if(!cfOK(x,z)){x=cx;z=cz;}
    cfAddMark({kind:'job',id:j.id,job:j,x,z,y:3.6,open:true,name:JK[j.k].n,ic:'📄',r:3.4,npc:1});});
  const encs=(typeof encOffers==='function'?encOffers():[]);
  encs.forEach(e=>{const c=pickSpot('e'+e.id),[cx,cz]=cfWorld(c),a=cfPlaceSeed('b'+e.id)%628/100;let x=cx+Math.cos(a)*3.2,z=cz+Math.sin(a)*3.2;if(!cfOK(x,z)){x=cx;z=cz;}
    cfAddMark({kind:'enc',id:e.id,enc:e,x,z,y:3.6,open:true,name:LT(encOp(e.op).n),ic:'❗',r:3.4,npc:1});});
  /* los clientes son personas de pie con el icono encima */
  CF.marks.filter(o=>o.npc).forEach((o,k)=>{if(o.guy){CF.root.remove(o.guy);}const mod=(o.enc&&o.enc.op==='minas')?'granjero':(a=>a[cfPlaceSeed(o.id)%a.length])(['civil','mercader','empleada','inspectora','guardiad','veterano','ejecutiva','tactico','granjera','oficinista','resuelto','camisa','polo']);
    const g=new THREE.Group(),cap=new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.0,4,8),cfM(o.kind==='enc'?'#8a6a1c':'#1f4f9a',{roughness:.8}));cap.position.y=.9;g.add(cap);g.position.set(o.x,0,o.z);CF.root.add(g);o.guy=g;
    charLoad(mod,()=>{try{const c=charSpawn(mod,'stand','#ffffff',.93);g.remove(cap);g.add(c);CF.mix.push(c.userData.mix);o.char=c;}catch(e){}});});
}
function cfRefreshMarks(){const slot=cfSlotOf(S.out.t||0);CF.marks.forEach(o=>{if(o.kind==='poi'){const op=o.p.s.includes(slot);if(op!==o.open){o.open=op;o.sp.material.map=cfIconTex('poi',op);o.sp.material.needsUpdate=true;o.ring.material.color.set(op?'#2fd36a':'#e5383b');}{const dd=o.cell.cfDoor,dm=dd&&(dd.material||(dd.userData.strip&&dd.userData.strip.material));if(dm)dm.color.set(op?(o.p.col||'#ffd166'):'#552222');}}});}
/* ---------- peatones ---------- */
function cfSpawnPeds(){
  const m=CW.m,N=(typeof cfmSmall==='function'&&cfmSmall())?Math.min(16,Math.max(8,Math.floor(m.cells.length/8))):Math.min(32,Math.max(16,Math.floor(m.cells.length/5)));CF.peds=[];CF.mix=CF.mix.filter(x=>x);
  const kinds=['civil','ejecutiva','mercader','tactico','granjera','empleada','resuelto','camisa','oficinista','polo','inspectora','veterano','piloto'];
  for(let i=0;i<N;i++){const ni=Math.floor(hash2(i,7,77)*m.nodes.length),nd=m.nodes[ni],g=new THREE.Group(),cap=new THREE.Mesh(new THREE.CapsuleGeometry(.26,1.0,4,8),cfM(['#6a5a4a','#3a4a6b','#7a2a3a','#2d6a5a'][i%4],{roughness:.9}));cap.position.y=.85;g.add(cap);
    const p={g,node:ni,to:ni,x:nd.wx*CFK+(hash2(i,1,1)-.5)*6,z:nd.wz*CFK+(hash2(i,2,2)-.5)*6,sp:1.1+hash2(i,3,3)*.5,off:[(hash2(i,4,4)-.5)*5,(hash2(i,5,5)-.5)*5],mod:kinds[i%kinds.length]};
    g.position.set(p.x,0,p.z);CF.root.add(g);CF.peds.push(p);
    p.style=hash2(i,8,8)<.3?'walkf':'walk';p.wait=0;p.cur=null;p.t0=hash2(i,9,9)*3;
    charLoad(p.mod,()=>{try{const c=charSpawn(p.mod,'walk',['#ffffff','#f0e0d0','#d6e2ff','#dcf5dc'][i%4],.9+hash2(i,6,6)*.1);g.remove(cap);g.add(c);CF.mix.push(c.userData.mix);p.c=c;cfPedAnim(p,p.style,p.sp);}catch(e){}});}
}
/* animación de un peatón: nombre del clip CC0 (walk, walkf, jog, sprint, idle, talk…), cruza suave y ajusta la velocidad del ciclo al paso real */
function cfPedAnim(p,name,spd){const c=p.c;if(!c||!c.userData.acts)return;const A=c.userData.acts,a=A['cc0_'+name]||(name==='idle'||name==='talk'?A.cc0_idle:null)||(/walk|jog|sprint/.test(name)?A.Walking:null);if(!a)return;
  const ts=CC0_SPEED[name]?Math.max(.5,Math.min(2.2,spd/CC0_SPEED[name])):1;
  if(p.cur!==name||p.act!==a){const o=p.act;if(o&&o!==a)o.fadeOut(.3);a.reset();a.setLoop(THREE.LoopRepeat,Infinity);a.fadeIn(.3).play();a.time=(p.t0||0)%Math.max(.1,a.getClip().duration);p.act=a;p.cur=name;}
  a.timeScale=ts;}
function cfPeds(dt){
  const m=CW.m;for(const p of CF.peds){if(p.dead)continue;const pn=p.panic>0;if(pn)p.panic-=dt;const spd=pn?p.sp*3.2:p.sp;
    if(p.wait>0&&!pn){p.wait-=dt;cfPedAnim(p,p.talk?'talk':'idle',1);continue;}
    cfPedAnim(p,pn?(spd>3.4?'sprint':'jog'):p.style,spd);const tn=m.nodes[p.to],tx=tn.wx*CFK+p.off[0],tz=tn.wz*CFK+p.off[1],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
    if(d<.8){p.node=p.to;const nb=m.adj[p.node];if(nb.length)p.to=nb[Math.floor(Math.random()*nb.length)][0];if(CF.orgOn){const a2=m.nodes[p.node],b2=m.nodes[p.to];if(a2&&b2){const ex=b2.wx-a2.wx,ez=b2.wz-a2.wz,l=Math.hypot(ex,ez)||1,sd=(p.sd=p.sd||(Math.random()<.5?1:-1));p.off=[-ez/l*sd*6.2,ex/l*sd*6.2];}}if(!pn&&Math.random()<.35){p.wait=3+Math.random()*9;p.talk=Math.random()<.5;p.t0=Math.random()*4;}}
    else{const s=Math.min(d,spd*dt);p.x+=dx/d*s;p.z+=dz/d*s;p.g.position.set(p.x,0,p.z);p.g.rotation.y+=(((Math.atan2(dx,dz)-p.g.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*5);}}
}
/* ---------- cielo y luz según la hora ---------- */
const CFSKY=[[6,'#e8b48a',.7,.6,'#ffcf9a',0,0],[9,'#a9c6da',.9,1,'#fff0d8',0,0],[14,'#8fb8e0',1,1.1,'#fff3df',0,0],[17.5,'#e8a070',.8,.8,'#ffb07a',0,.1],[19,'#2a2f55',.45,.25,'#8da4e0',.5,.6],[21,'#0c1226',.35,.15,'#8da4e0',1,1],[24,'#080c1c',.3,.1,'#8da4e0',1,1]];
function cfSky(){
  const h=cfHour(S.out.t||0);let a=CFSKY[0],b=CFSKY[CFSKY.length-1];for(let i=0;i<CFSKY.length-1;i++)if(h>=CFSKY[i][0]&&h<=CFSKY[i+1][0]){a=CFSKY[i];b=CFSKY[i+1];break;}
  const f=b[0]===a[0]?0:(h-a[0])/(b[0]-a[0]),L=(x,y)=>x+(y-x)*f,col=new THREE.Color(a[1]).lerp(new THREE.Color(b[1]),f);
  CF.sc.background=col;CF.sc.fog=CF.sc.fog||new THREE.Fog(col,60,230);CF.sc.fog.color.copy(col);
  CF.hemi.intensity=L(a[2],b[2]);CF.dl.intensity=L(a[3],b[3]);CF.dl.color.set(a[4]).lerp(new THREE.Color(b[4]),f);
  const night=L(a[5],b[5]),lit=L(a[6],b[6]);CF.win.forEach(w=>{w.emissiveIntensity=lit*1.4;});CF.bulbs.forEach(bu=>{if(bu.material.color)bu.visible=true;});if(CF.stars)CF.stars.material.opacity=night;
  const ang=(h-6)/12*Math.PI;CF.dl.position.set(Math.cos(ang)*90,Math.max(12,Math.sin(ang)*90),30);return night;
}
/* ---------- minimapa ---------- */
function cfMiniBase(){
  if(CF.orgOn&&CW.m.org){try{cfoMini();return;}catch(e){console.warn('mini',e);}}
  const m=CW.m,e=CF.ext,S2=2,W=Math.ceil((e[2]-e[0])*S2),H=Math.ceil((e[3]-e[1])*S2),cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  g.fillStyle='#0d121a';g.fillRect(0,0,W,H);
  m.cells.forEach(c=>{const col=c.br?'#7a8089':c.t==='w'?'#2d6a98':c.rd?'#6a7078':c.t==='plaza'?'#9aa0aa':c.t==='park'?'#2f6b3c':(c.t==='poi'||c.t==='lm')?'#3c4453':({centro:'#3a4a6a',museos:'#4a4a7a',sol_ko:'#4a3030',sol_ko2:'#2f4a3a',sol_iz:'#3a4a6a',sol_bh:'#3a3a2a',sol_ca:'#4a3a5a',sol_mo:'#4a4a3a',sol_si:'#34384a',sol_ou:'#2c3a36',casco:'#5a4636',industrial:'#4a4a3a',lujo:'#2f4a3a',barrio:'#2c3a36',humilde:'#4a3030',comercial:'#4a3a5a',residencial:'#34384a'}[c.dn]||'#262c38');
    g.fillStyle=col;g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,x=(c.wx*CFK+Math.cos(a)*CFK*.98-e[0])*S2,y=(c.wz*CFK+Math.sin(a)*CFK*.98-e[1])*S2;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();});
  CF.mb=cv;CF.mbS=S2;
}
function cfGlyph(g,o){
  if(o.kind==='poi'){g.fillStyle=o.open?'#2fd36a':'#e5383b';g.beginPath();g.arc(0,0,5.5,0,7);g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();}
  else if(o.kind==='job'){g.fillStyle='#2f6fe0';g.fillRect(-7,-7,14,14);g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(-7,-7,14,14);g.fillStyle='#fff';g.fillRect(-4,-4.5,8,9);g.fillStyle='#2f6fe0';for(let k=0;k<3;k++)g.fillRect(-2.6,-3+k*2.8,5.2,1);}
  else if(o.kind==='enc'){g.fillStyle='#ffd23f';g.beginPath();g.arc(0,0,7.5,0,7);g.fill();g.lineWidth=1.8;g.strokeStyle='#222';g.stroke();g.fillStyle='#222';g.font='900 12px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('!',0,.8);}
  else if(o.kind==='lm'){g.fillStyle='#c9a227';g.beginPath();g.arc(0,0,6,0,7);g.fill();g.lineWidth=1.8;g.strokeStyle=o.open?'#fff':'#e5383b';g.stroke();g.fillStyle='#fff';g.font='900 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('★',0,.5);}
}
function cfMini(){
  const cv=document.getElementById('cfmm');if(!cv||!CF.mb)return;const g=cv.getContext('2d'),W=cv.width,R=W/2,z=1.3;
  g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(R,R,R-2,0,7);g.clip();g.fillStyle='#0b0f16';g.fillRect(0,0,W,W);
  g.translate(R,R);g.rotate(-CF.yaw);g.scale(z,z);g.translate(-CF.px,-CF.pz);
  g.drawImage(CF.mb,CF.ext[0],CF.ext[1],CF.mb.width/CF.mbS,CF.mb.height/CF.mbS);
  for(const o of CF.marks){if(Math.hypot(o.x-CF.px,o.z-CF.pz)*z>R+10)continue;g.save();g.translate(o.x,o.z);g.rotate(CF.yaw);g.scale(1/z,1/z);cfGlyph(g,o);g.restore();}
  g.restore();
  if(CF.wp){const dx=CF.wp.x-CF.px,dz=CF.wp.z-CF.pz,a=Math.atan2(dx,-dz)-CF.yaw,d=Math.hypot(dx,dz),rr=Math.min(d*z,R-10);g.save();g.translate(R+Math.sin(a)*rr,R-Math.cos(a)*rr);g.rotate(a);g.fillStyle='#ff5ad1';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-8);g.lineTo(6,5);g.lineTo(-6,5);g.closePath();g.fill();g.stroke();g.restore();}
  g.strokeStyle='rgba(180,200,220,.8)';g.lineWidth=3;g.beginPath();g.arc(R,R,R-2,0,7);g.stroke();
  g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.moveTo(R,R-9);g.lineTo(R+6,R+7);g.lineTo(R,R+3);g.lineTo(R-6,R+7);g.closePath();g.fill();g.stroke();
  g.fillStyle='#fff';g.font='700 11px system-ui';g.textAlign='center';g.fillText('N',R+Math.sin(-CF.yaw)*(R-14),R-Math.cos(-CF.yaw)*(R-14)+4);
}
