/* ================= combate a pie en 3D hexagonal ================= */
/* Escena propia (no toca la de los mechs): suelo continuo con textura, paredes, mobiliario y soldados de cada escenario, resaltados de alcance y objetivos,
   trazadoras de disparo y avisos de daño. La lógica del combate sigue en 30-trabajos-locales.js; aquí solo se dibuja y se traducen los toques en casillas. */
const FC3={ok:null,r:null,sc:null,cam:null,cv:null,key:null,map:null,dyn:null,ovl:null,fx:[],units:new Map(),tex:{},mat:{},lab:{},zoom:1,pan:[0,0],raf:0,t0:0};
const fc3Hex=(x,y)=>{const a=fromOff(x,y),p=toPx(a.q,a.r);return {x:p[0],z:p[1],q:a.q,r:a.r};};
const fc3Rng=(a,b,c)=>hash2(a,b,c);
function fc3Canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g,w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace);t.anisotropy=4;return t;}
function fc3Noise(g,w,h,n,cols,sz){for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];g.globalAlpha=.25;g.fillRect(fc3Rng(i,1,7)*w,fc3Rng(i,2,7)*h,sz,sz);}g.globalAlpha=1;}
/* texturas procedurales: suelos y paredes */
const FC3TEX={
  asphalt:()=>fc3Canvas(256,256,(g,w,h)=>{g.fillStyle='#41454b';g.fillRect(0,0,w,h);fc3Noise(g,w,h,900,['#555a61','#33363b','#4c5057'],3);g.strokeStyle='#2b2d31';g.lineWidth=1.5;for(let i=0;i<4;i++){g.beginPath();let x=fc3Rng(i,3,1)*w,y=fc3Rng(i,4,1)*h;g.moveTo(x,y);for(let k=0;k<6;k++){x+=(fc3Rng(i,k,5)-.5)*50;y+=(fc3Rng(i,k,6)-.5)*50;g.lineTo(x,y);}g.stroke();}}),
  wood:()=>fc3Canvas(256,256,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=['#6b4a2b','#7a5632','#5e4025','#6f4e2e'][i%4];g.fillRect(0,i*32,w,32);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,i*32,w,2);for(let k=0;k<5;k++){g.fillStyle='rgba(255,255,255,.05)';g.fillRect(fc3Rng(i,k,2)*w,i*32+4+k*5,60+fc3Rng(i,k,3)*80,1);}g.fillStyle='rgba(0,0,0,.3)';g.fillRect(((i*91)%256),i*32,2,32);}}),
  marble:()=>fc3Canvas(256,256,(g,w,h)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#cfcac0':'#e4e0d6';g.fillRect(x*64,y*64,64,64);}g.strokeStyle='rgba(120,110,100,.35)';g.lineWidth=1;for(let i=0;i<14;i++){g.beginPath();let x=fc3Rng(i,1,2)*w,y=fc3Rng(i,2,2)*h;g.moveTo(x,y);g.lineTo(x+(fc3Rng(i,3,2)-.5)*80,y+(fc3Rng(i,4,2)-.5)*80);g.stroke();}g.strokeStyle='rgba(60,50,40,.5)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}}),
  concrete:()=>fc3Canvas(256,256,(g,w,h)=>{g.fillStyle='#7d8084';g.fillRect(0,0,w,h);fc3Noise(g,w,h,1200,['#8d9094','#6d7074','#84878b'],3);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();}),
  tile:()=>fc3Canvas(256,256,(g,w,h)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x*3+y*5)%7<3?'#b9c4d2':'#a8b6c8';g.fillRect(x*64,y*64,64,64);}g.strokeStyle='#6c7a8c';g.lineWidth=3;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,h);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}}),
  plate:()=>fc3Canvas(256,256,(g,w,h)=>{g.fillStyle='#4b4f55';g.fillRect(0,0,w,h);g.fillStyle='#62676e';for(let y=0;y<8;y++)for(let x=0;x<8;x++){g.save();g.translate(x*32+16,y*32+16);g.rotate((x+y)%2?.78:-.78);g.fillRect(-9,-2,18,4);g.restore();}g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);fc3Noise(g,w,h,300,['#2c2f33'],2);}),
  dirt:()=>fc3Canvas(256,256,(g,w,h)=>{g.fillStyle='#6a5a3e';g.fillRect(0,0,w,h);fc3Noise(g,w,h,1500,['#7c6b4b','#5a4b32','#8a7856'],3);fc3Noise(g,w,h,80,['#9a9a90'],4);}),
  brick:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#4a3a33';g.fillRect(0,0,w,h);for(let r=0;r<8;r++)for(let c=0;c<4;c++){const o=r%2?16:0;g.fillStyle=['#8a4c3a','#7a4232','#9a5a44'][(r*3+c)%3];g.fillRect(c*32+o+1,r*16+1,30,14);}fc3Noise(g,w,h,200,['#000'],2);}),
  plank:()=>fc3Canvas(128,128,(g,w,h)=>{for(let i=0;i<6;i++){g.fillStyle=['#5b3d24','#6a4729','#533720'][i%3];g.fillRect(i*22,0,22,h);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(i*22,0,2,h);}g.fillStyle='#c9b38a';for(let i=0;i<6;i++)for(const y of [8,120])g.fillRect(i*22+10,y,3,3);}),
  panel:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#d9cfbf';g.fillRect(0,0,w,h);g.fillStyle='#8a6a4a';g.fillRect(0,h*.62,w,h*.38);g.strokeStyle='#6b4f36';g.lineWidth=3;for(let i=0;i<2;i++)g.strokeRect(6+i*64,h*.68,52,h*.26);g.fillStyle='#b9a98f';g.fillRect(0,h*.58,w,5);}),
  shelf:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#5d6670';g.fillRect(0,0,w,h);for(let s=0;s<3;s++){g.fillStyle='#8b6a3b';g.fillRect(0,s*42+36,w,5);for(let b=0;b<4;b++){g.fillStyle=['#b3834a','#9a6f3c','#c29a63','#a5753d'][(s+b)%4];g.fillRect(4+b*31,s*42+8,26,28);g.strokeStyle='rgba(0,0,0,.4)';g.strokeRect(4+b*31,s*42+8,26,28);}}}),
  bunker:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#5f6862';g.fillRect(0,0,w,h);fc3Noise(g,w,h,500,['#6c756e','#515a54'],3);g.fillStyle='#caa43a';for(let i=0;i<8;i++){g.save();g.translate(i*18,h-12);g.rotate(-.5);g.fillRect(0,0,9,24);g.restore();}g.fillStyle='#2f3531';for(let y=12;y<h-20;y+=28)for(let x=10;x<w;x+=34){g.beginPath();g.arc(x,y,3,0,7);g.fill();}}),
  glass:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='rgba(150,190,225,1)';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.moveTo(10,h);g.lineTo(50,0);g.lineTo(70,0);g.lineTo(30,h);g.fill();g.strokeStyle='#2c3440';g.lineWidth=6;g.strokeRect(2,2,w-4,h-4);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();}),
  steel:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#6d7278';g.fillRect(0,0,w,h);g.fillStyle='#3a3e43';for(let i=0;i<5;i++)g.fillRect(14,14+i*20,100,8);g.fillStyle='#c2761f';g.fillRect(0,0,w,8);g.fillRect(0,h-8,w,8);g.strokeStyle='#2b2e32';g.lineWidth=3;g.strokeRect(1,1,w-2,h-2);}),
  grass:()=>fc3Canvas(256,256,(g,w,h)=>{g.fillStyle='#4a7a42';g.fillRect(0,0,w,h);fc3Noise(g,w,h,1600,['#5a8c4e','#3d6a38','#67994f'],3);}),
  sandbag:()=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle='#8c7a52';g.fillRect(0,0,w,h);for(let r=0;r<5;r++)for(let c=0;c<3;c++){const o=r%2?21:0;g.fillStyle=['#b39c68','#a18c5c','#bda874'][(r+c)%3];g.beginPath();g.ellipse(c*42+o+21,r*26+13,20,11,0,0,7);g.fill();g.strokeStyle='rgba(60,45,20,.5)';g.stroke();}})
};
function fc3Tex(k,rx,ry){const key=k+rx+'x'+ry;if(!FC3.tex[key]){const t=FC3TEX[k]();t.repeat.set(rx||1,ry||1);FC3.tex[key]=t;}return FC3.tex[key];}
const fc3Mat=(c,o)=>{const k=c+(o?JSON.stringify(o):'');return FC3.mat[k]||(FC3.mat[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:.05},o||{})));};
const fc3Box=(m,w,h,d,x,y,z)=>{const b=new THREE.Mesh(BOXG,m);b.scale.set(w,h,d);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b;};
const fc3Cyl=(m,r,h,x,y,z)=>{const b=new THREE.Mesh(CYLG,m);b.scale.set(r,h,r);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;return b;};
/* mobiliario que da cobertura */
/* modelos GLB ligeros (models/light): se normalizan a una altura (h) o a una anchura (w) y se clonan */
function fc3Model(f,o){
  f+='.glb';
  if(typeof glbParse!=='function'||typeof mdBytes!=='function'||typeof MODELS_LIGHT==='undefined'||!MODELS_LIGHT[f])return null;
  const mt=FC3.mt||(FC3.mt=new Map());let t=mt.get(f);
  if(t===undefined){t=0;try{const root=glbParse(mdBytes(f));if(root.userData&&root.userData.texs){const tx=root.userData.texs;delete root.userData.texs;Object.defineProperty(root.userData,'texs',{value:tx,enumerable:false});}
    root.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>{if(x&&x.map){x.emissiveMap=x.map;x.emissive=new THREE.Color('#ffffff');x.emissiveIntensity=.38;x.needsUpdate=true;}});});
    const w=new THREE.Group();w.add(root);w.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(w),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());w.position.set(-c.x,-b.min.y,-c.z);const g=new THREE.Group();g.add(w);t={g,sz};}catch(e){t=0;}mt.set(f,t);}
  if(!t)return null;
  const g=t.g.clone(true),s=o.h?o.h/Math.max(t.sz.y,1e-6):o.w/Math.max(t.sz.x,t.sz.z,1e-6);g.scale.setScalar(s);g.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true;});return g;
}
const FC3DUMP=['prop_dump_a','prop_dump_b','prop_dump_c','prop_dump_d'];
const FC3PPL={p:['people_f_rifle_1','people_f_rifle_2','people_m_pistol_1','people_f_pistol_1'],e:['people_m_pistol_2','people_f_smg_1','people_m_pistol_1'],c:['people_m_pistol_3','people_f_pistol_1']};
function fc3Prop(kind,seed){
  const g=new THREE.Group(),j=fc3Rng(seed,1,3),rr=fc3Rng(seed,9,9);
  if(kind==='car'&&rr<.45)kind='dump';else if(kind==='crate'&&rr<.6)kind='cargo';else if(kind==='barrel'&&rr<.4)kind='cargo';else if(kind==='barricade'&&rr<.25)kind='cargo';
  if(kind==='dump'){const m=fc3Model(FC3DUMP[Math.floor(j*4)%4],{w:1.55});if(m){m.rotation.y=Math.floor(j*6)*Math.PI/3;g.add(m);return g;}kind='car';}
  if(kind==='cargo'){const m=fc3Model('prop_cargo',{w:1.5});if(m){m.rotation.y=Math.floor(j*6)*Math.PI/3;g.add(m);return g;}kind='crate';}
  if(kind==='crate'){const n=1+Math.floor(fc3Rng(seed,2,3)*2.5),m=new THREE.MeshStandardMaterial({map:fc3Tex('plank',1,1),roughness:.9});for(let i=0;i<n;i++){const s=.5+fc3Rng(seed,i,4)*.25;g.add(fc3Box(m,s,s,s,(i-.5*(n-1))*.5,s/2+(i===2?.45:0),(fc3Rng(seed,i,5)-.5)*.35));}}
  else if(kind==='car'){g.add(fc3Box(fc3Mat(['#7a2e2a','#3d5a73','#6c6f72','#8a7a3a'][Math.floor(j*4)],{metalness:.4,roughness:.5}),1.55,.34,.74,0,.33,0),fc3Box(fc3Mat('#2b3138',{metalness:.3}),.8,.3,.64,-.1,.64,0),fc3Box(fc3Mat('#9fb4c8',{roughness:.2,metalness:.6}),.7,.2,.66,-.1,.65,0));for(const [x,z] of [[-.5,.36],[.5,.36],[-.5,-.36],[.5,-.36]])g.add(fc3Cyl(fc3Mat('#15171a'),.17,.14,x,.17,z)),g.children[g.children.length-1].rotation.x=Math.PI/2;g.rotation.y=Math.floor(j*6)*Math.PI/3;}
  else if(kind==='table'){g.add(fc3Box(fc3Mat('#6a4a2b'),1.1,.1,.7,0,.62,0));for(const [x,z] of [[-.45,-.25],[.45,-.25],[-.45,.25],[.45,.25]])g.add(fc3Box(fc3Mat('#4e351f'),.08,.58,.08,x,.3,z));g.add(fc3Cyl(fc3Mat('#a8c0d0',{roughness:.3}),.07,.2,.1,.77,.05));g.rotation.y=Math.floor(j*6)*Math.PI/3;}
  else if(kind==='sofa'){const m=fc3Mat(['#7a3040','#305a7a','#4a6a3a'][Math.floor(j*3)]);g.add(fc3Box(m,1.3,.35,.6,0,.25,0),fc3Box(m,1.3,.45,.18,0,.55,-.3),fc3Box(m,.2,.45,.6,-.55,.4,0),fc3Box(m,.2,.45,.6,.55,.4,0));g.rotation.y=Math.floor(j*6)*Math.PI/3;}
  else if(kind==='bunk'){const m=fc3Mat('#56604f');g.add(fc3Box(m,1.2,.12,.6,0,.35,0),fc3Box(m,1.2,.12,.6,0,.85,0),fc3Box(fc3Mat('#2d322b'),.08,1,.08,-.55,.5,-.25),fc3Box(fc3Mat('#2d322b'),.08,1,.08,.55,.5,.25),fc3Box(fc3Mat('#a4a58a'),1.1,.1,.5,0,.46,0));g.rotation.y=Math.floor(j*6)*Math.PI/3;}
  else if(kind==='desk'){g.add(fc3Box(fc3Mat('#9aa3ad'),1.2,.1,.7,0,.6,0),fc3Box(fc3Mat('#6e7780'),.1,.6,.7,-.55,.3,0),fc3Box(fc3Mat('#6e7780'),.1,.6,.7,.55,.3,0),fc3Box(fc3Mat('#1b2230'),.5,.35,.05,0,.9,-.15),fc3Box(fc3Mat('#5aa0e0',{emissive:'#2a6aa8',emissiveIntensity:.8}),.44,.28,.02,0,.9,-.12));g.rotation.y=Math.floor(j*6)*Math.PI/3;}
  else if(kind==='barrel'){const m=fc3Mat(['#8a3a2a','#3a5a7a','#6a6a30'][Math.floor(j*3)],{metalness:.4,roughness:.5});g.add(fc3Cyl(m,.32,.85,-.2,.43,0),fc3Cyl(m,.32,.85,.3,.43,.25));if(j>.5)g.add(fc3Cyl(m,.32,.85,.1,.43,-.4));}
  else{const m=new THREE.MeshStandardMaterial({map:fc3Tex('sandbag',1,1),roughness:1});for(let i=0;i<3;i++)g.add(fc3Box(m,.7,.3,.45,(i-1)*.6,.15,0));for(let i=0;i<2;i++)g.add(fc3Box(m,.7,.3,.45,(i-.5)*.6,.45,0));g.rotation.y=Math.floor(j*3)*Math.PI/3+Math.PI/2;}
  return g;
}
/* soldado de primitivas */
function fc3Soldier(side,ob,bound,ic,key){
  if(!ic&&!bound&&key!=null){const pool=FC3PPL[side]||FC3PPL.p,mdl=fc3Model(pool[Math.floor(fc3Rng(String(key).length*31+(+String(key).replace(/\D/g,'')||0),7,7)*pool.length)%pool.length],{h:1.7});
    if(mdl){const g=new THREE.Group(),col={p:'#3d78c8',e:'#c04a3a',c:'#d6b84a'}[side]||'#888';g.add(mdl);
      const disc=new THREE.Mesh(new THREE.CircleGeometry(.46,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.6,depthWrite:false}));disc.position.y=.03;g.add(disc);
      if(ob){const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.65,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.9,depthWrite:false}));ring.position.y=.04;g.add(ring);}
      g.userData.h=1.75;return g;}}
  const g=new THREE.Group(),col={p:'#3d78c8',e:'#c04a3a',c:'#d6b84a'}[side]||'#888',skin=fc3Mat(['#e0b894','#c99a72','#8a5e40'][Math.floor(Math.random()*3)]),dark=fc3Mat('#262a30');
  if(ic){g.add(fc3Box(fc3Mat('#8a8f96',{metalness:.5}),1.1,.9,1,0,.45,0),fc3Cyl(fc3Mat('#c2761f'),.25,.5,0,1.1,0));g.scale.setScalar(1.3);g.userData.h=1.5;return g;}
  const body=fc3Mat(bound?'#8a8a84':col);
  g.add(fc3Box(dark,.14,.42,.16,-.1,.21,0),fc3Box(dark,.14,.42,.16,.1,.21,0),fc3Box(body,.4,.46,.26,0,.67,0),fc3Box(body,.11,.4,.12,-.26,.66,0),fc3Box(body,.11,.4,.12,.26,.66,0));
  const hd=new THREE.Mesh(SPHG,skin);hd.scale.setScalar(.15);hd.position.set(0,1.05,0);hd.castShadow=true;g.add(hd);
  if(!bound){const hm=new THREE.Mesh(SPHG,fc3Mat(side==='e'?'#3a2a28':'#2c3a4c'));hm.scale.set(.17,.1,.17);hm.position.set(0,1.12,0);g.add(hm);g.add(fc3Box(dark,.07,.07,.5,.2,.7,.28));}
  if(ob){const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.65,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.9,depthWrite:false}));ring.position.y=.04;g.add(ring);}
  g.scale.setScalar(1.4);g.userData.h=1.25;return g;
}
function fc3Label(txt,col,sc){
  const k=txt+'|'+col;let t=FC3.lab[k];
  if(!t){const c=document.createElement('canvas');c.width=192;c.height=48;const g=c.getContext('2d');g.font='bold 28px sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(txt,96,24);g.fillStyle=col;g.fillText(txt,96,24);t=FC3.lab[k]=new THREE.CanvasTexture(c);t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace);}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(2.2*(sc||1),.55*(sc||1),1);s.renderOrder=10;return s;
}
/* --- arranque --- */
function fc3Init(){
  if(FC3.ok===false||typeof THREE==='undefined')return false;
  if(FC3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.domElement.className='fc3cv';r.domElement.setAttribute('aria-label','Escenario del combate a pie');
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(36,1,.1,200);
    FC3.hemi=new THREE.HemisphereLight(0xdfe8ff,0x4c4a50,.62);FC3.dl=new THREE.DirectionalLight(0xfff2dd,.8);FC3.dl.castShadow=true;FC3.dl.shadow.mapSize.set(2048,2048);FC3.dl.shadow.bias=-.0006;
    const d=FC3.dl.shadow.camera;d.left=-14;d.right=14;d.top=14;d.bottom=-14;d.near=1;d.far=60;
    sc.add(FC3.hemi,FC3.dl,FC3.dl.target);
    GFX3.setup(r,sc,{exp:1.05});FC3.r=r;FC3.sc=sc;FC3.cam=cam;FC3.cv=r.domElement;FC3.map=new THREE.Group();FC3.dyn=new THREE.Group();FC3.ovl=new THREE.Group();sc.add(FC3.map,FC3.dyn,FC3.ovl);
    fc3Bind(FC3.cv);FC3.ok=true;return true;
  }catch(e){FC3.ok=false;FC3.r=null;return false;}
}
function fc3Clear(g){while(g.children.length){const c=g.children.pop();c.traverse&&c.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep&&!o.userData.keepGeo)o.geometry.dispose();});}}
/* escenario estático: suelo, paredes y mobiliario */
function fc3Build(){
  fc3Clear(FC3.map);fc3Clear(FC3.dyn);fc3Clear(FC3.ovl);FC3.units.clear();FC3.fx=[];
  const th=fcTheme(FC.k),C=FC.C,R=FC.R,sc=FC3.sc;
  sc.background=new THREE.Color(th.bg);sc.fog=new THREE.Fog(th.bg,34,70);
  FC3.hemi.color.set(th.amb).lerp(new THREE.Color('#fff'),.55);FC3.dl.color.set(th.sun).lerp(new THREE.Color('#fff'),.45);
  const cells=[];for(let y=0;y<R;y++)for(let x=0;x<C;x++)cells.push(Object.assign(fc3Hex(x,y),{v:FC.g[y][x]}));   // x,z = posición en el mundo
  /* suelo: una malla con UV por coordenadas del mundo, para que la textura sea continua entre casillas */
  const pos=[],uv=[],nrm=[],idx=[];let vi=0;const T=.22;
  for(const c of cells){const wx=c.q*1.5,wz=Math.sqrt(3)*(c.r+c.q/2);
    pos.push(wx,0,wz);uv.push(wx*T,wz*T);nrm.push(0,1,0);const b=vi++;
    for(let i=0;i<6;i++){const a=i*Math.PI/3,x=wx+Math.cos(a)*.99,z=wz+Math.sin(a)*.99;pos.push(x,0,z);uv.push(x*T,z*T);nrm.push(0,1,0);vi++;}
    for(let i=0;i<6;i++)idx.push(b,b+1+((i+1)%6),b+1+i);}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));fg.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));fg.setIndex(idx);
  const floor=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:fc3Tex(th.floor,1,1),color:'#c2c2c2',roughness:.95,metalness:.02}));floor.receiveShadow=true;FC3.map.add(floor);
  /* rejilla fina entre casillas */
  const lp=[];for(const c of cells){const wx=c.q*1.5,wz=Math.sqrt(3)*(c.r+c.q/2);for(let i=0;i<6;i++){const a=i*Math.PI/3,b=(i+1)*Math.PI/3;lp.push(wx+Math.cos(a)*.99,.01,wz+Math.sin(a)*.99,wx+Math.cos(b)*.99,.01,wz+Math.sin(b)*.99);}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));FC3.map.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#000',transparent:true,opacity:.22})));
  /* paredes */
  const wh={brick:1.5,plank:1.3,panel:1.4,shelf:1.25,bunker:1.6,glass:.95,steel:1.5,sandbag:.6}[th.wall]||1.4,walls=cells.filter(c=>c.v===1);
  if(walls.length){
    const side=new THREE.MeshStandardMaterial({map:fc3Tex(th.wall,3,1),roughness:.85,transparent:th.wall==='glass',opacity:th.wall==='glass'?.75:1,emissive:'#ffffff',emissiveMap:fc3Tex(th.wall,3,1),emissiveIntensity:.42}),cap=fc3Mat(th.wall==='glass'?'#4a5668':'#77726a');
    const im=new THREE.InstancedMesh(hexG,[side,cap,cap],walls.length),d=new THREE.Object3D();
    walls.forEach((c,i)=>{d.position.set(c.x,wh/2,c.z);d.scale.set(.96,wh,.96);d.rotation.y=0;d.updateMatrix();im.setMatrixAt(i,d.matrix);});
    im.castShadow=th.wall!=='glass';im.receiveShadow=true;FC3.map.add(im);
  }
  /* cobertura */
  cells.filter(c=>c.v===2).forEach((c,i)=>{const p=fc3Prop(th.cover,c.x*31+c.z*7+i);p.position.set(c.x,0,c.z);FC3.map.add(p);});
  /* farolas y postes en el borde norte (decoración, no ocupan casilla) */
  if(['calle','recinto','planta'].includes(th.id)){const nl=th.id==='calle'?4:2;for(let i=0;i<nl;i++){const x=2+Math.floor((C-3)*(i+.5)/nl),h0=fc3Hex(x,0),f=th.id==='calle'?['prop_lamp_a','prop_lamp_b'][i%2]:'prop_pole',m=fc3Model(f,{h:th.id==='calle'?2.3:2.8});if(m){m.position.set(h0.x,0,h0.z-1.35);FC3.map.add(m);}}}
  /* luces del interior */
  if(!['calle','recinto'].includes(th.id)){for(const [fx,fz] of [[.3,.3],[.7,.7]]){const L=new THREE.PointLight(new THREE.Color(th.sun).lerp(new THREE.Color('#fff'),.5),.3,16,1.6);L.position.set(fx*1.5*(C-1),4,fz*Math.sqrt(3)*(R-1));FC3.map.add(L);}}
  FC3.board={w:1.5*(C-1),d:Math.sqrt(3)*(R-1)+.9};
  FC3.dl.position.set(FC3.board.w*.3,16,FC3.board.d*.1);FC3.dl.target.position.set(FC3.board.w/2,0,FC3.board.d/2);
  FC3.key=FC;FC3.pan=[0,0];FC3.zoom=1;fc3Cam();
}
function fc3Cam(){
  const b=FC3.board;if(!b||!FC3.cam)return;
  const w=FC3.cv.clientWidth||600,h=FC3.cv.clientHeight||400,asp=w/h,fv=FC3.cam.fov*Math.PI/180,el=54*Math.PI/180;
  const needV=(b.d*Math.sin(el)+1.6)/2/Math.tan(fv/2),needH=(b.w+1.6)/2/(Math.tan(fv/2)*asp),dist=Math.max(needV,needH)*1.14/FC3.zoom;
  const cx=b.w/2+FC3.pan[0],cz=b.d/2+FC3.pan[1]+.6;
  FC3.cam.aspect=asp;FC3.cam.position.set(cx,Math.sin(el)*dist,cz+Math.cos(el)*dist);FC3.cam.lookAt(cx,0,cz);FC3.cam.updateProjectionMatrix();
}
/* unidades y resaltados: se rehace cada vez que cambia el estado */
function fc3Sync(){
  if(!FC||!FC3.r||FC3.key!==FC)return;
  const sel=FC.units.find(u=>u.id===FC.sel&&u.st==='ok'),mine=FC.phase==='p'&&!FC.busy&&sel&&sel.ap>0;
  fc3Clear(FC3.ovl);
  const disc=new THREE.CircleGeometry(.88,6).rotateX(-Math.PI/2);disc.userData.keep=1;
  const hl=(x,y,c,o,yy)=>{const h=fc3Hex(x,y),m=new THREE.Mesh(disc,new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}));m.position.set(h.x,yy||.04,h.z);FC3.ovl.add(m);return h;};
  if(mine)for(const k of fcReach(sel).keys()){const [x,y]=k.split(',').map(Number);hl(x,y,'#5d9be0',.38);}
  const ex=(x)=>(FC.k==='esc'&&x===FC.C-1)||((FC.k==='crg'||FC.k==='hos')&&x===0)||(STL(FC.k)&&x===0&&FC.terms.every(t=>t.done));
  for(let y=0;y<FC.R;y++)for(let x=0;x<FC.C;x++)if(ex(x)&&FC.g[y][x]===0)hl(x,y,'#52c47a',.22);
  if(sel)hl(sel.x,sel.y,'#e8b44a',.55,.05);
  /* objetos del escenario */
  if(FC.cargo){const h=fc3Hex(FC.cargo.x,FC.cargo.y),m=fc3Box(new THREE.MeshStandardMaterial({color:'#e0a030',emissive:'#a06a10',emissiveIntensity:.8,metalness:.3,roughness:.4}),.75,.6,.75,h.x,.32,h.z),bm=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,3,10,1,true),new THREE.MeshBasicMaterial({color:'#ffd060',transparent:true,opacity:.28,depthWrite:false}));bm.position.set(h.x,1.8,h.z);FC3.ovl.add(m,bm);}
  (FC.terms||[]).forEach(t=>{const h=fc3Hex(t.x,t.y);FC3.ovl.add(fc3Box(fc3Mat('#222a34'),.7,1.1,.4,h.x,.55,h.z),fc3Box(fc3Mat(t.done?'#52c47a':'#5ad0e8',{emissive:t.done?'#2a8a4a':'#2aa8c8',emissiveIntensity:1.2}),.56,.4,.05,h.x,.85,h.z+.22));});
  /* unidades */
  const seen=new Set();
  FC.units.forEach(u=>{
    if(u.st==='fled')return;seen.add(u.id);
    let e=FC3.units.get(u.id);
    if(!e){const g=fc3Soldier(u.side,u.ob,u.bound,u.ic,u.id),h=fc3Hex(u.x,u.y);g.position.set(h.x,0,h.z);g.rotation.y=u.side==='e'?-Math.PI/2:Math.PI/2;FC3.dyn.add(g);e={g,tx:h.x,tz:h.z,lab:null,txt:''};FC3.units.set(u.id,e);}
    const h=fc3Hex(u.x,u.y);e.tx=h.x;e.tz=h.z;
    const g=e.g,alive=u.st==='ok';
    g.rotation.x=alive?0:-Math.PI/2.2;g.scale.y=alive&&u.cv?.8:1;g.userData.base=alive?0:.18;
    const txt=(u.ob?'★ ':'')+u.n+(alive?' '+u.hp+'/'+u.mhp:u.st==='cap'?' ⛓':' ✕'),col=u.side==='p'?'#9cc4f4':u.side==='e'?'#f4a29a':'#f0dc8a';
    if(e.txt!==txt){if(e.lab)g.remove(e.lab);e.lab=fc3Label(txt,col,.85);e.lab.position.set(0,(g.userData.h||1.25)+.5,0);g.add(e.lab);e.txt=txt;}
    if(sel&&u.side==='e'&&alive&&mine){const th=FC.mode==='melee'?(fd(sel,u)===1?'cuerpo a cuerpo':null):(()=>{const t=fcTH(sel,u);return t.ok?Math.round(t.p*100)+'%':null;})();
      if(th){const m=hl(u.x,u.y,'#e0584a',.4,.045),s=fc3Label(th,'#fff',.9);s.position.set(m.x,2.2,m.z);FC3.ovl.add(s);}}
  });
  for(const [id,e] of [...FC3.units]){if(!seen.has(id)){FC3.dyn.remove(e.g);FC3.units.delete(id);}}
  /* efectos pendientes del juego (disparos, avisos) */
  const q=FC.fxq||[];FC.fxq=[];for(const f of q)FC3.fx.push(Object.assign({t:0},f));
}
/* bucle: movimiento suave y efectos */
function fc3Loop(){
  if(!FC||!FC3.r){FC3.raf=0;return;}
  FC3.raf=requestAnimationFrame(fc3Loop);
  const now=performance.now(),dt=Math.min(.05,(now-(FC3.t0||now))/1000);FC3.t0=now;
  for(const e of FC3.units.values()){const g=e.g,dx=e.tx-g.position.x,dz=e.tz-g.position.z,dd=Math.hypot(dx,dz);
    if(dd>.02){const st=Math.min(dd,dt*7);g.position.x+=dx/dd*st;g.position.z+=dz/dd*st;if(dd>.2)g.rotation.y=Math.atan2(dx,dz);}
    g.position.y=(g.userData.base||0)+(dd>.05?Math.abs(Math.sin(now/90))*.06:0);}
  for(let i=FC3.fx.length-1;i>=0;i--){const f=FC3.fx[i];f.t+=dt;
    if(f.t===dt){const a=fc3Hex(f.a.x,f.a.y),b=fc3Hex(f.b.x,f.b.y);
      if(f.k==='shot'){const e=FC3.units.get(f.uid);if(e&&dd2(e.g,b))e.g.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
        const gm=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,.85,a.z),new THREE.Vector3(b.x,.8,b.z)]);f.mesh=new THREE.Line(gm,new THREE.LineBasicMaterial({color:f.ok?'#ffd27a':'#aab',transparent:true,opacity:1}));FC3.ovl.add(f.mesh);
        const fl=new THREE.PointLight('#ffcc80',2.5,6,2);fl.position.set(a.x,1,a.z);f.light=fl;FC3.ovl.add(fl);}
      else if(f.k==='txt'){const s=fc3Label(f.txt,f.col||'#fff',1.1);s.position.set(b.x,1.8,b.z);f.mesh=s;FC3.ovl.add(s);}}
    if(f.k==='shot'){if(f.mesh)f.mesh.material.opacity=Math.max(0,1-f.t/.25);if(f.light)f.light.intensity=Math.max(0,2.5*(1-f.t/.12));if(f.t>.3){if(f.mesh){FC3.ovl.remove(f.mesh);f.mesh.geometry.dispose();}if(f.light)FC3.ovl.remove(f.light);FC3.fx.splice(i,1);}}
    else{if(f.mesh){f.mesh.position.y=1.8+f.t*1.2;f.mesh.material.opacity=Math.max(0,1-f.t/1.1);}if(f.t>1.1){if(f.mesh)FC3.ovl.remove(f.mesh);FC3.fx.splice(i,1);}}}
  const cv=FC3.cv;if(cv.clientWidth&&(cv.width!==Math.round(cv.clientWidth*FC3.r.getPixelRatio())||cv.height!==Math.round(cv.clientHeight*FC3.r.getPixelRatio()))){FC3.r.setSize(cv.clientWidth,cv.clientHeight,false);fc3Cam();}
  FC3.r.render(FC3.sc,FC3.cam);
}
const dd2=(g,b)=>!!g&&!!b;
function fc3Start(){if(!FC3.raf)FC3.raf=requestAnimationFrame(fc3Loop);}
function fc3Stop(){if(FC3.raf)cancelAnimationFrame(FC3.raf);FC3.raf=0;if(FC3.map){fc3Clear(FC3.map);fc3Clear(FC3.dyn);fc3Clear(FC3.ovl);}FC3.units.clear();FC3.fx=[];FC3.key=null;if(FC3.cv&&FC3.cv.parentNode)FC3.cv.parentNode.removeChild(FC3.cv);}
/* entrada: tocar una casilla, arrastrar para mover la vista, rueda / pellizco para acercar */
function fc3Bind(cv){
  const pts=new Map();let moved=0,startD=0,startZ=1;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;if(pts.size===2){const [a,b]=[...pts.values()];startD=Math.hypot(a[0]-b[0],a[1]-b[1]);startZ=FC3.zoom;}});
  cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
    if(pts.size===2){pts.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...pts.values()];FC3.zoom=clamp(startZ*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(1,startD),.8,2.6);moved=9;fc3Cam();return;}
    moved+=Math.abs(dx)+Math.abs(dy);if(moved>8&&FC3.zoom>1.02){const k=.02/FC3.zoom;FC3.pan[0]=clamp(FC3.pan[0]-dx*k,-8,8);FC3.pan[1]=clamp(FC3.pan[1]-dy*k,-8,8);fc3Cam();}
    pts.set(e.pointerId,[e.clientX,e.clientY]);});
  const up=e=>{const was=pts.has(e.pointerId);pts.delete(e.pointerId);if(!was||moved>8||pts.size)return;fc3Pick(e.clientX,e.clientY);};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>pts.delete(e.pointerId));
  cv.addEventListener('wheel',e=>{e.preventDefault();FC3.zoom=clamp(FC3.zoom*(e.deltaY<0?1.12:.89),.8,2.6);if(FC3.zoom<=1)FC3.pan=[0,0];fc3Cam();},{passive:false});
}
function fc3Pick(cx,cy){
  if(!FC||FC3.key!==FC)return;
  const rc=FC3.cv.getBoundingClientRect(),ndc=new THREE.Vector2((cx-rc.left)/rc.width*2-1,-((cy-rc.top)/rc.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(ndc,FC3.cam);
  const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-.15),pt=new THREE.Vector3();if(!ray.ray.intersectPlane(pl,pt))return;
  const h=worldHex(pt.x,pt.z),o=toOff(h.q,h.r);if(o.x<0||o.y<0||o.x>=FC.C||o.y>=FC.R)return;
  ACT.fxt({x:o.x,y:o.y});
}
