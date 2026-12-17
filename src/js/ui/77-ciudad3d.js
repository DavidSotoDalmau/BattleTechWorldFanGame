/* ====== CIUDAD 3D: el distrito como tablero de hexágonos con edificios, parques, río y farolas ====== */
const CT3={ok:null,r:null,sc:null,cam:null,cv:null,key:null,map:null,dyn:null,zoom:1,pan:[0,0],raf:0,av:null,pick:[],board:null,dest:null,win:[],bulb:[],last:null};
const CT3SKY=[{bg:'#a9c6da',hc:'#e8f0ff',hi:.85,dc:'#ffd9a8',di:.95,dp:[-9,12,7],wi:0,bi:.1,ai:0},
              {bg:'#8fb8e0',hc:'#f2f6ff',hi:.9,dc:'#fff3df',di:1.05,dp:[5,18,7],wi:0,bi:.1,ai:0},
              {bg:'#0c1226',hc:'#6f86c8',hi:.42,dc:'#8da4e0',di:.45,dp:[0,20,2],wi:1.4,bi:2.4,ai:1.3}];
const CT3F={};
function ct3Facade(){
  if(!CT3F.map){const mk=lit=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle=lit?'#000':'#d4d7dc';g.fillRect(0,0,w,h);
    for(let y=0;y<4;y++)for(let x=0;x<3;x++){g.fillStyle=lit?(hash2(x,y,9)<.7?'#fff':'#3a3a3a'):'#2b3442';g.fillRect(10+x*38,10+y*30,24,18);}
    if(!lit){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,h-6,w,6);}});
    CT3F.map=mk(false);CT3F.em=mk(true);}
  return CT3F;
}
function ct3Facmat(col,o){const f=ct3Facade(),m=new THREE.MeshStandardMaterial(Object.assign({map:f.map,color:col||'#ffffff',roughness:.85,metalness:.04,emissive:'#ffcf8a',emissiveMap:f.em,emissiveIntensity:0},o||{}));CT3.win.push(m);return m;}
function ct3Init(){
  if(CT3.ok===false||typeof THREE==='undefined')return false;
  if(CT3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.domElement.className='ct3cv';r.domElement.setAttribute('aria-label','Mapa de la ciudad');
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,300);
    CT3.hemi=new THREE.HemisphereLight(0xffffff,0x4c4a50,.8);CT3.dl=new THREE.DirectionalLight(0xffffff,1);CT3.dl.castShadow=true;CT3.dl.shadow.mapSize.set(2048,2048);CT3.dl.shadow.bias=-.0006;
    CT3.al=new THREE.PointLight('#ffcf8a',0,7,1.6);
    sc.add(CT3.hemi,CT3.dl,CT3.dl.target,CT3.al);
    GFX3.setup(r,sc,{exp:1.05});CT3.r=r;CT3.sc=sc;CT3.cam=cam;CT3.cv=r.domElement;CT3.map=new THREE.Group();CT3.dyn=new THREE.Group();sc.add(CT3.map,CT3.dyn);
    ct3Bind(CT3.cv);CT3.ok=true;return true;
  }catch(e){CT3.ok=false;CT3.r=null;return false;}
}
const ct3W=(m,x,y)=>[x/CHS+m.ox,y/CHS+m.oz];
function ct3Tiles(list,mat,h,y,scl){
  if(!list.length)return;const im=new THREE.InstancedMesh(hexG,mat,list.length),d=new THREE.Object3D(),col=new THREE.Color();
  list.forEach((c,i)=>{d.position.set(c.wx,y,c.wz);d.scale.set(scl||1,h,scl||1);d.rotation.set(0,0,0);d.updateMatrix();im.setMatrixAt(i,d.matrix);if(c.col){col.set(c.col);im.setColorAt(i,col);}});
  im.receiveShadow=true;if(h>.1)im.castShadow=false;CT3.map.add(im);
}
function ct3Build(){
  const m=CW.m,th=THEMES[m.th]||['#222b36','#2f3a48'],G=CT3.map;
  fc3Clear(G);fc3Clear(CT3.dyn);CT3.win=[];CT3.bulb=[];CT3.pick=[];CT3.av=null;CT3.dest=null;
  const tone=(h,k)=>'#'+new THREE.Color(h).lerp(new THREE.Color('#c4c9d2'),k).getHexString();
  /* suelo por tipo */
  const by={res:[],park:[],plaza:[],road:[],br:[],w:[],poi:[]};
  m.cells.forEach(c=>{if(c.br){by.br.push(c);by.w.push(c);}else if(c.t==='w')by.w.push(c);else if(c.t==='road')by.road.push(c);else if(c.t==='plaza')by.plaza.push(c);else if(c.t==='park'||c.id==='parque')by.park.push(c);else if(c.t==='res')by.res.push(c);else by.poi.push(c);});
  by.res.forEach(c=>{c.col=tone(th[1],.6+hash2(c.i,3,3)*.15);});by.poi.forEach(c=>{c.col='#8c9098';});
  ct3Tiles(by.res,new THREE.MeshStandardMaterial({map:fc3Tex('concrete',1,1),roughness:.95}),.14,.07,.995);
  ct3Tiles(by.poi,new THREE.MeshStandardMaterial({map:fc3Tex('concrete',1,1),roughness:.95}),.14,.07,.995);
  ct3Tiles(by.park,new THREE.MeshStandardMaterial({map:fc3Tex('grass',1,1),roughness:1}),.14,.07,.995);
  ct3Tiles(by.plaza,new THREE.MeshStandardMaterial({map:fc3Tex('marble',1,1),roughness:.6}),.16,.08,.995);
  ct3Tiles(by.road,fc3Mat('#6f6d66'),.14,.07,.995);
  ct3Tiles(by.br,fc3Mat('#8a8d93'),.12,.12,.97);
  ct3Tiles(by.w,new THREE.MeshStandardMaterial({color:'#2d6a98',roughness:.25,metalness:.25,emissive:'#12425f',emissiveIntensity:.5}),.08,.03,1);
  /* asfalto con líneas: la misma losa de las batallas, por máscara de vecinos */
  m.cells.filter(c=>c.rd&&c.t!=='plaza').forEach(c=>{
    let mask=0;cityNb(m,c).forEach((n,d)=>{if(n&&n.rd)mask|=1<<d;});if(!mask)mask=0;
    const tx=CT3.rtex||(CT3.rtex=new Map());let mt=tx.get(mask);
    if(!mt){const t=new THREE.CanvasTexture(rd3Canvas(mask||63));t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace||t.colorSpace;mt=new THREE.MeshStandardMaterial({map:t,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});tx.set(mask,mt);}
    const p=new THREE.Mesh(RD3G,mt);p.position.set(c.wx,c.br?.19:.145,c.wz);p.receiveShadow=true;G.add(p);});
  /* casas */
  const hs=[],hm=ct3Facmat('#ffffff');
  by.res.forEach(c=>{const dt=Math.max(0,4-hdist(c,m.hub))*.32,n=1+Math.floor(hash2(c.i,1,1)*2.4);
    for(let k=0;k<n;k++){const a=hash2(c.i,k,2)*6.28+k*2.1,rr=.18+hash2(c.i,k,3)*.3,w=.38+hash2(c.i,k,4)*.2,d=.36+hash2(c.i,k,5)*.2,h=.45+hash2(c.i,k,6)*.65+dt;
      hs.push({x:c.wx+Math.cos(a)*rr,z:c.wz+Math.sin(a)*rr,w,d,h,ry:Math.floor(hash2(c.i,k,7)*6)*Math.PI/6,col:tone(th[1],.5+hash2(c.i,k,8)*.4)});}});
  if(hs.length){const im=new THREE.InstancedMesh(BOXG,hm,hs.length),o=new THREE.Object3D(),col=new THREE.Color();
    hs.forEach((h,i)=>{o.position.set(h.x,.14+h.h/2,h.z);o.scale.set(h.w,h.h,h.d);o.rotation.set(0,h.ry,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,col.set(h.col));});
    im.castShadow=im.receiveShadow=true;G.add(im);}
  /* árboles */
  const trees=[];by.park.forEach(c=>{for(let k=0;k<4;k++){const a=hash2(c.i,k,11)*6.28,rr=.15+hash2(c.i,k,12)*.55;trees.push([c.wx+Math.cos(a)*rr,c.wz+Math.sin(a)*rr,.8+hash2(c.i,k,13)*.6]);}});
  if(trees.length){const fo=new THREE.InstancedMesh(SPHG,fc3Mat('#3f8a4e',{roughness:1}),trees.length),tr=new THREE.InstancedMesh(CYLG,fc3Mat('#5a3d26'),trees.length),o=new THREE.Object3D();
    trees.forEach((t,i)=>{o.rotation.set(0,0,0);o.position.set(t[0],.14+.55*t[2],t[1]);o.scale.set(.2,.2,.2).multiplyScalar(t[2]);o.scale.y*=1.25;o.updateMatrix();fo.setMatrixAt(i,o.matrix);
      o.position.set(t[0],.14+.15*t[2],t[1]);o.scale.set(.04,.3*t[2],.04);o.updateMatrix();tr.setMatrixAt(i,o.matrix);});
    fo.castShadow=tr.castShadow=true;G.add(fo,tr);}
  /* farolas */
  const lamps=[];m.cells.filter(c=>c.rd&&hash2(c.i,5,5)<.4).forEach(c=>{const a=Math.floor(hash2(c.i,6,6)*6)*Math.PI/3+Math.PI/6;lamps.push([c.wx+Math.cos(a)*.78,c.wz+Math.sin(a)*.78]);});
  if(lamps.length){const po=new THREE.InstancedMesh(CYLG,fc3Mat('#2b2f36'),lamps.length),bu=new THREE.InstancedMesh(SPHG,new THREE.MeshStandardMaterial({color:'#fff2c0',emissive:'#ffd27a',emissiveIntensity:.1}),lamps.length),o=new THREE.Object3D();
    CT3.bulb.push(bu.material);lamps.forEach((l,i)=>{o.rotation.set(0,0,0);o.position.set(l[0],.14+.45,l[1]);o.scale.set(.025,.45,.025);o.updateMatrix();po.setMatrixAt(i,o.matrix);o.position.set(l[0],.14+.95,l[1]);o.scale.setScalar(.07);o.updateMatrix();bu.setMatrixAt(i,o.matrix);});G.add(po,bu);}
  /* plaza con fuente */
  if(m.hub.t==='plaza'){const h=m.hub;G.add(fc3Cyl(fc3Mat('#b8bcc4'),.5,.26,h.wx,.28,h.wz),fc3Cyl(new THREE.MeshStandardMaterial({color:'#3a86b8',emissive:'#1b5a82',emissiveIntensity:.5,roughness:.2}),.42,.05,h.wx,.42,h.wz),fc3Cyl(fc3Mat('#c9ccd2'),.07,.6,h.wx,.6,h.wz));}
  /* parque singular: fuente */
  m.cells.filter(c=>c.id==='parque').forEach(c=>G.add(fc3Cyl(fc3Mat('#b8bcc4'),.3,.14,c.wx,.2,c.wz),fc3Cyl(new THREE.MeshStandardMaterial({color:'#3a86b8',emissive:'#1b5a82',emissiveIntensity:.4}),.25,.04,c.wx,.28,c.wz)));
  /* edificios singulares */
  m.cells.filter(c=>(c.t==='poi'&&c.id!=='parque')||c.t==='lm').forEach(c=>{const g=ct3Bldg(m,c);G.add(g);});
  const w=m.W/CHS,d=m.H/CHS;CT3.board={w,d,cx:m.ox+w/2,cz:m.oz+d/2};
  const e=Math.max(w,d)/2+2,sc=CT3.dl.shadow.camera;sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=1;sc.far=70;sc.updateProjectionMatrix();
  CT3.key=m;CT3.pan=[0,0];CT3.zoom=1;ct3Cam();
}
function ct3Bldg(m,c){
  const lm=c.t==='lm',p=lm?{id:c.id,col:c.lm.col}:POIS.find(q=>q.id===c.id),g=new THREE.Group(),dir=[-90,-30,30,90,150,210][c.side]*Math.PI/180;
  const bw=lm?1.3:1.15,bd=lm?1.1:.95,hh=lm?2.2+hash2(c.i,1,1)*.4:1.1+hash2(c.i,2,2)*.5;
  const col='#'+new THREE.Color(p.col).lerp(new THREE.Color('#ffffff'),.18).getHexString();
  const body=new THREE.Mesh(BOXG,ct3Facmat(col));body.scale.set(bw,hh,bd);body.position.y=hh/2;body.castShadow=body.receiveShadow=true;g.add(body);
  g.add(fc3Box(fc3Mat('#2a2d33'),bw+.08,.08,bd+.08,0,hh+.04,0));
  g.add(fc3Box(fc3Mat('#ffd98a',{emissive:'#ffcf7a',emissiveIntensity:.9}),.24,.4,.04,0,.2,bd/2+.02));
  g.add(fc3Box(fc3Mat('#' + new THREE.Color(p.col).offsetHSL(0,0,.12).getHexString()),.6,.08,.3,0,.46,bd/2+.12));
  const id=c.id,E=(...a)=>g.add(...a);
  if(lm){for(const s of [-1,1]){E(fc3Cyl(fc3Mat('#cfc7b4'),.17,hh+.5,s*bw/2,(hh+.5)/2,-bd/2+.1));const t=new THREE.Mesh(CYLG,fc3Mat('#c9a227',{metalness:.5,roughness:.4}));t.scale.set(.22,.3,.22);t.position.set(s*bw/2,hh+.65,-bd/2+.1);E(t);}
    E(fc3Cyl(fc3Mat('#9aa0aa'),.015,.9,0,hh+.5,0),fc3Box(fc3Mat(p.col,{emissive:p.col,emissiveIntensity:.3}),.4,.22,.02,.22,hh+.78,0));}
  else if(id==='puerto'){['#b5651d','#2f6f8f','#a02f2f'].forEach((cc,k)=>E(fc3Box(fc3Mat(cc,{metalness:.3}),.5,.28,.24,-.3+k*.0,.28*(k+.5)+.0,-bd/2-.15)));E(fc3Box(fc3Mat('#c2761f'),.06,1.6,.06,.55,.8,-.2),fc3Box(fc3Mat('#c2761f'),.8,.06,.06,.2,1.6,-.2));}
  else if(id==='hpg'){const dsh=new THREE.Mesh(SPHG,fc3Mat('#d8dde4',{metalness:.5}));dsh.scale.set(.32,.12,.32);dsh.position.set(0,hh+.3,0);dsh.rotation.x=-.5;E(dsh,fc3Cyl(fc3Mat('#9aa0aa'),.015,.6,.3,hh+.4,-.2));}
  else if(id==='arena'||id==='gym'){E(fc3Cyl(fc3Mat('#6a4a3a'),.5,.5,0,hh+.3,0));}
  else if(id==='clinica'){E(fc3Box(fc3Mat('#d33',{emissive:'#d33',emissiveIntensity:.8}),.3,.08,.03,0,hh*.7,bd/2+.03),fc3Box(fc3Mat('#d33',{emissive:'#d33',emissiveIntensity:.8}),.08,.3,.03,0,hh*.7,bd/2+.03));}
  else if(id==='casino'||id==='disco'||id==='bar'){const nc={casino:'#ff3355',disco:'#c050ff',bar:'#35d0ff'}[id];E(fc3Box(fc3Mat(nc,{emissive:nc,emissiveIntensity:1.4}),bw,.06,.04,0,hh-.12,bd/2+.03));}
  else if(id==='mercado'){for(let k=0;k<4;k++)E(fc3Box(fc3Mat(k%2?'#f2f2ee':'#b8352f'),.28,.05,.4,-.42+k*.28,.78,bd/2+.22));}
  else if(id==='armeria'){for(let k=0;k<3;k++)E(fc3Box(fc3Mat('#a08a5a'),.34,.2,.22,-.35+k*.35,.1,bd/2+.2));}
  else if(id==='cafe'||id==='taberna'){for(const s of [-1,1])E(fc3Cyl(fc3Mat('#6a4a2b'),.14,.05,s*.4,.38,bd/2+.34),fc3Cyl(fc3Mat('#4e351f'),.02,.28,s*.4,.2,bd/2+.34));}
  g.position.set(c.wx,.14,c.wz);g.rotation.y=Math.atan2(Math.cos(dir),Math.sin(dir));g.userData.top=hh+.14;
  body.userData.cid=c.i;CT3.pick.push(body);g.traverse(o=>{if(o.isMesh&&o!==body)o.userData.cid=c.i;if(o.isMesh)CT3.pick.push(o);});
  c.top=hh+.14;return g;
}
function ct3Label(txt,ic,col,dim){
  const k=txt+'|'+ic+col+(dim?1:0);let t=FC3.lab[k];
  if(!t){const cv=document.createElement('canvas');cv.width=320;cv.height=72;const g=cv.getContext('2d');g.globalAlpha=dim?.55:1;
    g.fillStyle='rgba(12,16,26,.82)';g.strokeStyle=col;g.lineWidth=3;const r=14,w=316,h=60;g.beginPath();g.moveTo(r+2,6);g.arcTo(w,6,w,h,r);g.arcTo(w,h,2,h,r);g.arcTo(2,h,2,6,r);g.arcTo(2,6,w,6,r);g.fill();g.stroke();
    g.font='34px sans-serif';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(ic,14,34);g.font='bold 26px sans-serif';g.fillStyle=dim?'#aab':'#fff';g.fillText(txt.length>17?txt.slice(0,16)+'…':txt,62,34);
    t=FC3.lab[k]=new THREE.CanvasTexture(cv);t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace);}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(2.5,.56,1);s.renderOrder=10;return s;
}
/* iluminación y marcadores según franja del día y lo ya visitado */
function ct3Sync(){
  if(!CW||!CT3.r||CT3.key!==CW.m)return;const m=CW.m,o=S.out,sl=clamp(o.slot,0,2),K=CT3SKY[sl];
  CT3.sc.background=new THREE.Color(K.bg);CT3.sc.fog=new THREE.Fog(K.bg,38,95);
  CT3.hemi.color.set(K.hc);CT3.hemi.intensity=K.hi;CT3.dl.color.set(K.dc);CT3.dl.intensity=K.di;
  const b=CT3.board;CT3.dl.position.set(b.cx+K.dp[0],K.dp[1]+4,b.cz+K.dp[2]);CT3.dl.target.position.set(b.cx,0,b.cz);
  CT3.win.forEach(w=>w.emissiveIntensity=K.wi);CT3.bulb.forEach(w=>w.emissiveIntensity=K.bi);CT3.al.intensity=K.ai;
  fc3Clear(CT3.dyn);CT3.dest=null;
  m.cells.filter(c=>c.t==='poi'||c.t==='lm').forEach(c=>{
    const lm=c.t==='lm',p=lm?{id:c.id,n:LT(c.lm.n),ic:c.lm.ic,col:c.lm.col,s:[0,1,2]}:POIS.find(q=>q.id===c.id),lock=lm&&effRep()<c.lm.rep,open=p.s.includes(sl)&&!lock,vis=!lm&&o.vis.includes(p.id)||(lm&&o.vis.includes(c.id));
    const lab=ct3Label(p.n,lock?'🔒':p.ic,vis?'#5ad07c':lm?'#ffd166':'#7a8699',!open);lab.position.set(c.wx,(c.top||1.4)+.55,c.wz+.1);CT3.dyn.add(lab);
    if(vis){const rg=new THREE.Mesh(new THREE.RingGeometry(.86,.98,6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#5ad07c',transparent:true,opacity:.9}));rg.position.set(c.wx,.17,c.wz);CT3.dyn.add(rg);}
    else if(open){const rg=new THREE.Mesh(new THREE.RingGeometry(.86,.98,6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:lm?'#ffd166':'#e8c36a',transparent:true,opacity:.7}));rg.position.set(c.wx,.17,c.wz);CT3.dyn.add(rg);}
  });
  if(!CT3.avg){CT3.avg=fc3Soldier('p',true);CT3.avg.scale.setScalar(1.15);}
  CT3.dyn.add(CT3.avg);const nd=m.nodes[o.node];ct3Av(nd.x,nd.y,true);
}
function ct3Av(x,y,still){
  if(!CT3.r||!CW||CT3.key!==CW.m||!CT3.avg)return;const [wx,wz]=ct3W(CW.m,x,y),g=CT3.avg;
  if(!still&&CT3.last){const dx=wx-CT3.last[0],dz=wz-CT3.last[1];if(Math.hypot(dx,dz)>1e-4)g.rotation.y=Math.atan2(dx,dz);}
  CT3.last=[wx,wz];g.position.set(wx,.14+(still?0:Math.abs(Math.sin(performance.now()/90))*.07),wz);CT3.al.position.set(wx,1.6,wz);
}
function ct3Dest(c){
  if(!CT3.r||!CW||CT3.key!==CW.m)return;if(CT3.dest)CT3.dyn.remove(CT3.dest);
  const rg=new THREE.Mesh(new THREE.RingGeometry(.5,.8,6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#4ab0ff',transparent:true,opacity:.95,depthTest:false}));rg.position.set(c.wx,.2,c.wz);rg.renderOrder=9;CT3.dest=rg;CT3.dyn.add(rg);
}
function ct3Cam(){
  const b=CT3.board;if(!b||!CT3.cam)return;
  const w=CT3.cv.clientWidth||600,h=CT3.cv.clientHeight||400,asp=w/h,fv=CT3.cam.fov*Math.PI/180,el=52*Math.PI/180;
  const needV=(b.d*Math.sin(el)+1.4)/2/Math.tan(fv/2),needH=(b.w+1.4)/2/(Math.tan(fv/2)*asp),dist=Math.max(needV,needH)*1.2/CT3.zoom;
  const cx=b.cx+CT3.pan[0],cz=b.cz+CT3.pan[1]+.4;
  CT3.cam.aspect=asp;CT3.cam.position.set(cx,Math.sin(el)*dist,cz+Math.cos(el)*dist);CT3.cam.lookAt(cx,0,cz);CT3.cam.updateProjectionMatrix();
}
function ct3Loop(){
  if(!CT3.r||!CT3.cv.isConnected){CT3.raf=0;return;}
  CT3.raf=requestAnimationFrame(ct3Loop);
  if(CT3.dest){const s=1+.12*Math.sin(performance.now()/180);CT3.dest.scale.set(s,1,s);}
  const cv=CT3.cv;if(cv.clientWidth&&(cv.width!==Math.round(cv.clientWidth*CT3.r.getPixelRatio())||cv.height!==Math.round(cv.clientHeight*CT3.r.getPixelRatio()))){CT3.r.setSize(cv.clientWidth,cv.clientHeight,false);ct3Cam();}
  CT3.r.render(CT3.sc,CT3.cam);
}
function ct3Start(){if(!CT3.raf)CT3.raf=requestAnimationFrame(ct3Loop);}
function ct3Bind(cv){
  const pts=new Map();let moved=0,startD=0,startZ=1;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;if(pts.size===2){const [a,b]=[...pts.values()];startD=Math.hypot(a[0]-b[0],a[1]-b[1]);startZ=CT3.zoom;}});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
    if(pts.size===2){pts.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...pts.values()];CT3.zoom=clamp(startZ*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(1,startD),.8,2.8);moved=9;ct3Cam();return;}
    moved+=Math.abs(dx)+Math.abs(dy);if(moved>8&&CT3.zoom>1.02){const k=.025/CT3.zoom;CT3.pan[0]=clamp(CT3.pan[0]-dx*k,-12,12);CT3.pan[1]=clamp(CT3.pan[1]-dy*k,-10,10);ct3Cam();}
    pts.set(e.pointerId,[e.clientX,e.clientY]);});
  cv.addEventListener('pointerup',e=>{const was=pts.has(e.pointerId);pts.delete(e.pointerId);if(!was||moved>8||pts.size)return;ct3Pick(e.clientX,e.clientY);});
  cv.addEventListener('pointercancel',e=>pts.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();CT3.zoom=clamp(CT3.zoom*(e.deltaY<0?1.12:.89),.8,2.8);if(CT3.zoom<=1)CT3.pan=[0,0];ct3Cam();},{passive:false});
}
function ct3Pick(cx,cy){
  if(!CW||!outLive()||CT3.key!==CW.m)return;const m=CW.m;
  const rc=CT3.cv.getBoundingClientRect(),ndc=new THREE.Vector2((cx-rc.left)/rc.width*2-1,-((cy-rc.top)/rc.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(ndc,CT3.cam);
  let c=null;const hit=ray.intersectObjects(CT3.pick,false)[0];
  if(hit&&hit.object.userData.cid!=null)c=m.cells[hit.object.userData.cid];
  if(!c){const pt=new THREE.Vector3();if(!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.14),pt))return;const h=worldHex(pt.x,pt.z);c=m.at[hk(h.q,h.r)];}
  if(c)cityTap(c.cx,c.cy);
}
