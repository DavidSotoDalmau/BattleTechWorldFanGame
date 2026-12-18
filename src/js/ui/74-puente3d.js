/* ====== PUENTE DE MANDO 3D (estilo Wing Commander): una cabina real por la que se mira con el dedo/ratón.
   Cada puerta o consola es un acceso: hangar, tripulación, mercado, esclusa a la ciudad, navegación, comunicaciones… ====== */
const BR3={ok:null,r:null,sc:null,cam:null,cv:null,raf:0,yaw:0,pitch:-.1,vy:0,vp:0,hs:{},pick:[],hov:null,go:null,cx:0,cz:2.6,built:false,planet:null,atm:null,sun:null,stars:null,holo:null,t0:0,drag:null,key:''};
const BR3_IDS=['nav','com','hangar','crew','market','lock','shop','board','chron','diary'];
/* destinos: etiqueta, color y acción */
function br3Def(){return {
  nav:{t:TX('Navegación','Navigation','Navigation'),c:'#3cd8ff',a:()=>ACT.tab({k:'mp'})},
  com:{t:TX('Comunicaciones','Comms','Funk'),c:'#4dff9a',a:()=>ACT.tab({k:'ct'})},
  hangar:{t:TX('Hangar','Hangar','Hangar'),c:'#4dff9a',a:()=>ACT.tab({k:'un'})},
  crew:{t:TX('Tripulación','Crew','Besatzung'),c:'#3cd8ff',a:()=>ACT.tab({k:'pe'})},
  market:{t:TX('Bodega y mercado','Cargo & market','Fracht & Markt'),c:'#c8ff5a',a:()=>ACT.tab({k:'ma'})},
  lock:{t:TX('Esclusa · ciudad','Airlock · city','Schleuse · Stadt'),c:'#ff5a42',a:()=>ACT.city({})},
  shop:{t:TX('Ingeniería','Engineering','Technik'),c:'#4dff9a',a:()=>ACT.tab({k:'ta'})},
  board:{t:TX('La Junta','The Board','Das Gremium'),c:'#3cd8ff',a:()=>ACT.tab({k:'mrb'})},
  chron:{t:TX('Crónica','Chronicle','Chronik'),c:'#3cd8ff',a:()=>ACT.tab({k:'cr'})},
  diary:{t:TX('Diario','Journal','Tagebuch'),c:'#4dff9a',a:()=>ACT.tab({k:'di'})}};}

/* ---------- texturas procedurales ---------- */
function br3Tex(w,h,fn){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
const BR3TX={};
function br3Metal(rx,ry,base,kind){const key=[rx,ry,base,kind||''].join('|');if(BR3TX[key])return BR3TX[key];
  const t=br3Tex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const rg=GFX.rng(11+(kind?7:0));
    /* grano cepillado + manchas */
    for(let i=0;i<5200;i++){g.fillStyle=`rgba(${rg()<.5?255:0},${rg()<.5?255:0},${rg()<.5?255:0},${.015+rg()*.04})`;g.fillRect(rg()*w,rg()*h,2+rg()*30,1);}
    for(let i=0;i<14;i++){const x=rg()*w,y=rg()*h,gr=g.createRadialGradient(x,y,2,x,y,30+rg()*70);gr.addColorStop(0,'rgba(0,0,0,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}
    if(kind==='floor'){g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=2;for(let y=0;y<h;y+=64){for(let x=0;x<w;x+=64){const o=((x+y)/64)%2?32:0;g.save();g.translate(x+32,y+32);g.rotate(o?Math.PI/4:-Math.PI/4);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(-14,-3,28,6);g.fillStyle='rgba(0,0,0,.4)';g.fillRect(-14,3,28,2);g.restore();}}
      g.strokeStyle='rgba(0,0,0,.7)';g.lineWidth=3;g.strokeRect(1.5,1.5,w-3,h-3);}
    else{
      /* paneles con juntas, remaches, rejillas y marcas */
      g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);g.strokeStyle='rgba(160,215,240,.16)';g.lineWidth=1.5;g.strokeRect(9,9,w-18,h-18);
      g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=2;g.beginPath();g.moveTo(0,h*.5);g.lineTo(w,h*.5);g.moveTo(w*.5,0);g.lineTo(w*.5,h);g.stroke();
      for(const [x,y] of [[22,22],[w-22,22],[22,h-22],[w-22,h-22],[w/2,22],[w/2,h-22],[22,h/2],[w-22,h/2]]){g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.fillStyle='rgba(190,225,245,.28)';g.beginPath();g.arc(x-1.2,y-1.2,3,0,7);g.fill();}
      if(rg()<.8){g.fillStyle='rgba(0,0,0,.5)';const vx=70+rg()*200,vy=70+rg()*150;for(let i=0;i<6;i++)g.fillRect(vx,vy+i*12,90,5);}
      g.font='600 20px "Share Tech Mono",monospace';g.fillStyle='rgba(255,255,255,.2)';g.fillText(String(100+Math.floor(rg()*899))+'-'+String.fromCharCode(65+Math.floor(rg()*20)),w*.55,h*.88);}
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return BR3TX[key]=t;}
function br3Hazard(){const t=br3Tex(128,128,(g,w,h)=>{g.fillStyle='#10161c';g.fillRect(0,0,w,h);g.fillStyle='#4dff9a';for(let i=-2;i<8;i++){g.beginPath();g.moveTo(i*32,h);g.lineTo(i*32+16,h);g.lineTo(i*32+16+h,0);g.lineTo(i*32+h,0);g.closePath();g.fill();}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,1);return t;}
function br3Sign(txt,col){return br3Tex(1024,256,(g,w,h)=>{g.fillStyle='rgba(2,9,14,.94)';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=9;g.strokeRect(9,9,w-18,h-18);
  g.fillStyle=col;g.fillRect(9,9,44,h-18);g.fillStyle='rgba(255,255,255,.05)';for(let y=14;y<h;y+=8)g.fillRect(58,y,w-76,2);
  let px=118;g.font=`700 ${px}px "Big Shoulders Display","Arial Narrow",Rajdhani,sans-serif`;g.textBaseline='middle';g.textAlign='center';const s=txt.toUpperCase();
  while(g.measureText(s).width>w-190&&px>40){px-=4;g.font=`700 ${px}px "Big Shoulders Display","Arial Narrow",Rajdhani,sans-serif`;}
  g.shadowColor=col;g.shadowBlur=26;g.fillStyle='#f2fcff';g.fillText(s,w/2+26,h/2+6);g.shadowBlur=0;});}
function br3Back(kind,col){return br3Tex(256,384,(g,w,h)=>{const rg=GFX.rng(kind.length*131+9);
  const sky=g.createLinearGradient(0,0,0,h);
  if(kind==='lock'){sky.addColorStop(0,'#18305a');sky.addColorStop(.55,'#d88a52');sky.addColorStop(1,'#3a2a36');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.fillStyle='#fff';g.globalAlpha=.8;for(let i=0;i<25;i++)g.fillRect(rg()*w,rg()*h*.4,1.5,1.5);g.globalAlpha=1;
    for(let L=0;L<3;L++){let x=-10;const base=h*(.62+L*.07),c=['#2a2f48','#1b1f33','#0e1020'][L];while(x<w){const bw=18+rg()*34,bh=40+rg()*(120-L*25);g.fillStyle=c;g.fillRect(x,base-bh,bw,bh+h);
      if(L>0){g.fillStyle='#ffd27a';for(let wy=base-bh+6;wy<base-4;wy+=9)for(let wx=x+4;wx<x+bw-4;wx+=7)if(rg()<.45)g.fillRect(wx,wy,3,4);}x+=bw+2;}}
    g.fillStyle='#10131f';g.fillRect(0,h*.9,w,h*.1);g.fillStyle='#4dff9a';for(let x=6;x<w;x+=34)g.fillRect(x,h*.945,16,3);}
  else if(kind==='hangar'){sky.addColorStop(0,'#10202e');sky.addColorStop(1,'#23323f');g.fillStyle=sky;g.fillRect(0,0,w,h);
    const sp=g.createRadialGradient(w/2,h*.15,5,w/2,h*.5,w);sp.addColorStop(0,'rgba(255,240,200,.85)');sp.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=sp;g.fillRect(0,0,w,h);
    g.fillStyle='#05090d';g.beginPath();g.moveTo(70,h*.82);g.lineTo(70,h*.52);g.lineTo(100,h*.45);g.lineTo(100,h*.38);g.lineTo(156,h*.38);g.lineTo(156,h*.45);g.lineTo(186,h*.52);g.lineTo(186,h*.82);g.lineTo(166,h*.82);g.lineTo(166,h*.6);g.lineTo(90,h*.6);g.lineTo(90,h*.82);g.fill();
    g.fillStyle=col;g.fillRect(0,h*.83,w,4);g.fillStyle='#0c141b';g.fillRect(0,h*.84,w,h);}
  else{sky.addColorStop(0,'#0e1a26');sky.addColorStop(1,'#1d2d3b');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.strokeStyle=col;g.globalAlpha=.55;g.lineWidth=3;for(let i=1;i<6;i++){g.strokeRect(w/2-i*20,h*.1+i*18,i*40,h*.6-i*30);}g.globalAlpha=1;
    const gl=g.createRadialGradient(w/2,h*.4,4,w/2,h*.4,w*.8);gl.addColorStop(0,col+'aa');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(0,0,w,h);g.fillStyle='#0b131a';g.fillRect(0,h*.82,w,h);}
});}
const BR3SC={};
function br3Paint(g,w,h,kind,col,t){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#02090e';g.fillRect(0,0,w,h);g.globalAlpha=.16;g.strokeStyle=col;g.lineWidth=1;for(let x=0;x<=w;x+=48){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<=h;y+=48){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.globalAlpha=1;
  const rg=GFX.rng(kind.length*97+5);g.fillStyle=col;g.strokeStyle=col;g.lineWidth=3;
  if(kind==='nav'){const cx=250,cy=270;for(let r=1;r<=4;r++){g.globalAlpha=.55;g.beginPath();g.arc(cx,cy,r*52,0,7);g.stroke();}g.globalAlpha=.4;g.beginPath();g.moveTo(cx-230,cy);g.lineTo(cx+230,cy);g.moveTo(cx,cy-230);g.lineTo(cx,cy+230);g.stroke();
    const a=t*1.2,gr=g.createConicGradient?g.createConicGradient(a,cx,cy):null;if(gr){gr.addColorStop(0,col+'aa');gr.addColorStop(.12,col+'00');gr.addColorStop(1,col+'00');g.fillStyle=gr;g.globalAlpha=1;g.beginPath();g.arc(cx,cy,208,0,7);g.fill();}
    g.globalAlpha=1;g.fillStyle=col;for(let i=0;i<9;i++){const an=rg()*6.28,rr=40+rg()*160;g.globalAlpha=.4+.6*Math.abs(Math.sin(t*1.4+i));g.beginPath();g.arc(cx+Math.cos(an)*rr,cy+Math.sin(an)*rr,5,0,7);g.fill();}g.globalAlpha=1;
    g.font='600 26px "Share Tech Mono",monospace';g.fillText('NAV  '+(1000+Math.floor(t*7)%9000),540,70);g.fillRect(540,92,380,3);for(let i=0;i<7;i++){g.globalAlpha=.8;g.fillRect(540,130+i*46,60+((i*97+Math.floor(t*30))%280),14);g.globalAlpha=.35;g.fillRect(540,150+i*46,40+((i*53)%160),6);}g.globalAlpha=1;}
  else if(kind==='com'){for(let i=0;i<64;i++){const bh=14+Math.abs(Math.sin(t*3+i*.45)*Math.cos(t*1.3+i*.2))*210;g.fillRect(24+i*15.4,h/2-bh/2,9,bh);}g.fillRect(24,h-60,w-48,4);g.font='600 26px "Share Tech Mono",monospace';g.fillText('COMM · '+(Math.floor(t*10)%100)+' MHz',30,50);}
  else if(kind==='board'){g.font='600 24px "Share Tech Mono",monospace';for(let i=0;i<8;i++){g.globalAlpha=.9;g.fillRect(36,48+i*52,140+rg()*520,18);g.globalAlpha=.45;g.fillRect(36,72+i*52,90+rg()*300,7);g.globalAlpha=.9;g.fillText(String(Math.floor(rg()*99)).padStart(2,'0'),w-90,64+i*52);}g.globalAlpha=1;}
  else{g.font='600 24px "Share Tech Mono",monospace';for(let i=0;i<10;i++){g.globalAlpha=.8;g.fillRect(36,40+i*44,40+rg()*640,12);}g.globalAlpha=1;g.fillRect(w-220,40,150,150);g.fillStyle='#02090e';g.fillRect(w-212,48,134,134);g.fillStyle=col;g.fillRect(w-196,64,102,16);g.fillRect(w-196,96,70,10);}
  g.globalAlpha=.08;g.fillStyle='#fff';for(let y=0;y<h;y+=4)g.fillRect(0,y,w,1);g.globalAlpha=1;
}
function br3Screen(kind,col){const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d');br3Paint(g,1024,512,kind,col,0);
  const t=new THREE.CanvasTexture(cv);t.anisotropy=8;BR3SC[kind]={g,t,col,tm:0};return t;}
/* ---------- construcción de la sala (una sola vez) ---------- */
function br3Init(){
  if(BR3.ok===false||typeof THREE==='undefined')return false;if(BR3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.setPixelRatio(Math.max(1.5,Math.min(window.devicePixelRatio||1,2)));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.domElement.className='br3cv';r.domElement.setAttribute('aria-label','Puente de mando en 3D');
    if(THREE.SRGBColorSpace)r.outputColorSpace=THREE.SRGBColorSpace;
    BR3.r=r;BR3.cv=r.domElement;BR3.sc=new THREE.Scene();GFX3.tone(r,1.0);BR3.cam=new THREE.PerspectiveCamera(70,1.6,.05,400);BR3.cam.position.set(0,1.62,2.6);
    br3Bind(BR3.cv);br3Build();GFX3.env(r,BR3.sc,'bridge');GFX3.mats(BR3.sc,r,.5);BR3.ok=true;return true;
  }catch(e){BR3.ok=false;BR3.r=null;return false;}
}
function br3Set(f,x,z,ry,sz,ax){try{const C=br3Set.c||(br3Set.c={}),t=C[f]||(C[f]=glbParse(mdBytes('set_'+f+'.glb'))),c=t.clone(true),bb=new THREE.Box3().setFromObject(c),d=bb.getSize(new THREE.Vector3()),k=sz/(ax==='h'?d.y:ax==='w'?d.x:Math.max(d.x,d.y,d.z)),ct=bb.getCenter(new THREE.Vector3()),g=new THREE.Group();c.scale.multiplyScalar(k);c.position.set(-ct.x*k,-bb.min.y*k,-ct.z*k);g.add(c);g.position.set(x,0,z);g.rotation.y=ry||0;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g;}catch(e){return null;}}
function br3Build(){
  const sc=BR3.sc,M=(col,o)=>{o=o||{};const bp=o.bump;delete o.bump;delete o.nb;const m=new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.58,metalness:.6},o));if(m.map&&bp){m.bumpMap=m.map;m.bumpScale=.55;}return m;};
  const box=(w,h,d,mat,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;return m;};
  const glow=(col,k)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:k==null?1:k});
  const wallM=()=>M('#ffffff',{map:br3Metal(3,2,'#2a3b4d'),bump:1}),floorM=M('#ffffff',{map:br3Metal(4,5,'#2c3b4a','floor'),roughness:.55,metalness:.7,bump:1}),ceilM=M('#ffffff',{map:br3Metal(5,6,'#1b2a38'),roughness:.8,bump:1});
  sc.background=new THREE.Color('#02060b');sc.fog=new THREE.Fog('#02060b',14,34);
  sc.add(new THREE.HemisphereLight(0x7fb4d8,0x34485a,1.25));
  sc.add(new THREE.AmbientLight(0x6a8aa6,.35));const sun=new THREE.DirectionalLight(0xffeedd,1.25);sun.position.set(-3,6.5,-12);sc.add(sun);BR3.sun=sun;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;{const c=sun.shadow.camera;c.left=-8;c.right=8;c.top=7;c.bottom=-7;c.near=1;c.far=40;}sun.target.position.set(0,0,-1);sc.add(sun.target);
  const pl=(col,i,d,x,y,z)=>{const l=new THREE.PointLight(col,i,d,1.6);l.position.set(x,y,z);sc.add(l);return l;};
  pl(0x3cd8ff,2.2,9,0,2.9,-3);pl(0x4dff9a,1.6,8,4.3,2.5,-3.5);pl(0x4dff9a,1.4,8,-4.6,2.4,-2.5);pl(0xff5a42,1.4,7,0,2.6,3.8);pl(0x3cd8ff,1.1,8,-4.4,2.5,2);pl(0xc8ff5a,1.1,8,4.4,2.5,2);
  /* suelo, techo y cuatro muros (el frontal con ventanal) */
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(11,12),floorM);fl.rotation.x=-Math.PI/2;fl.position.set(0,0,-1);sc.add(fl);
  const ce=new THREE.Mesh(new THREE.PlaneGeometry(11,12),ceilM);ce.rotation.x=Math.PI/2;ce.position.set(0,3.6,-1);sc.add(ce);
  /* muros con huecos para las puertas: tramos llenos y dinteles, de modo que detrás de cada puerta se vea un exterior */
  const wallRun=(alongX,fixed,lo,hi,holes)=>{let c=lo;const seg=(a,b,y0,y1)=>{if(b-a<.01)return;const L=b-a,H=y1-y0,m=(a+b)/2,y=(y0+y1)/2;sc.add(alongX?box(L,H,.4,wallM(),m,y,fixed):box(.4,H,L,wallM(),fixed,y,m));};
    holes.sort((x,y)=>x[0]-y[0]).forEach(([a,b,h])=>{seg(c,a,0,3.6);seg(a,b,h,3.6);c=b;});seg(c,hi,0,3.6);};
  wallRun(false,-5.5,-7,5,[[-3.55,-1.65,2.5],[1.15,2.45,2.4]]);wallRun(false,5.5,-7,5,[[1.15,2.45,2.4]]);wallRun(true,5,-5.5,5.5,[[-3.85,-2.75,2.3],[-.8,.8,2.5]]);
  sc.add(box(11,.95,.4,wallM(),0,.475,-7),box(11,.65,.4,wallM(),0,3.275,-7),box(1.7,2,.4,wallM(),-4.65,1.95,-7),box(1.7,2,.4,wallM(),4.65,1.95,-7));
  sc.add(box(.14,2.1,.2,M('#0e1620'),0,1.95,-6.9)); /* parteluz central */
  const trim=(x,y,z,w,h,d,col)=>sc.add(box(w,h,d,glow(col),x,y,z));
  for(const z of [-5.5,-3,-.5,2,4.4]){sc.add(box(10.6,.16,.22,M('#0d151d'),0,3.5,z));trim(0,3.4,z,10.4,.05,.05,'#3cd8ff');}
  trim(-5.28,.12,-1,.04,.05,11.6,'#4dff9a');trim(5.28,.12,-1,.04,.05,11.6,'#4dff9a');
  trim(-3.9,1.95,-6.82,.05,2.05,.05,'#3cd8ff');trim(3.9,1.95,-6.82,.05,2.05,.05,'#3cd8ff');trim(0,.97,-6.82,7.8,.05,.05,'#4dff9a');trim(0,2.98,-6.82,7.8,.05,.05,'#3cd8ff');
  /* espacio exterior: estrellas, planeta, luna y estación */
  const sp=[];const rg=GFX.rng(4242);for(let i=0;i<900;i++){const a=rg()*Math.PI*2,b=(rg()-.35)*1.6,d=120;sp.push(Math.cos(a)*Math.cos(b)*d,Math.sin(b)*d,-Math.abs(Math.sin(a)*Math.cos(b))*d-8);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));BR3.stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfe6ff,size:.9,sizeAttenuation:false,fog:false}));sc.add(BR3.stars);
  BR3.planet=new THREE.Mesh(new THREE.SphereGeometry(15,48,32),new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0,emissive:0x0a1620,emissiveIntensity:.8,fog:false}));BR3.planet.position.set(5,-6.5,-34);sc.add(BR3.planet);
  BR3.atm=new THREE.Mesh(new THREE.SphereGeometry(15.7,48,32),new THREE.MeshBasicMaterial({color:0x8fc7ff,transparent:true,opacity:.2,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));BR3.atm.position.copy(BR3.planet.position);sc.add(BR3.atm);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(1.5,24,16),new THREE.MeshStandardMaterial({color:0xa8a39a,roughness:1,fog:false}));moon.position.set(-14,7,-45);sc.add(moon);
  BR3.stn=new THREE.Group();BR3.stn.add(new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,2.2,12),M('#c8d2dc')),box(.1,.1,2.6,M('#4a79b8'),0,0,0),box(1.8,.06,.7,M('#4a79b8'),0,.9,0),box(1.8,.06,.7,M('#4a79b8'),0,-.9,0));BR3.stn.position.set(-6,3.4,-26);BR3.stn.rotation.z=.5;sc.add(BR3.stn);
  /* ---- puertas y consolas ---- */
  const H=BR3.hs;
  const reg=(id,g,anchor)=>{H[id]={g,anchor,open:0,tgt:0,doors:[],glow:[],base:{}};g.traverse(o=>{if(o.isMesh){o.userData.hs=id;BR3.pick.push(o);}});sc.add(g);return H[id];};
  const door=(id,x,z,ry,w,h,col)=>{
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;const hzm=(rx,ry2)=>{const t=br3Hazard().clone();t.needsUpdate=true;t.repeat.set(rx,ry2);return M('#ffffff',{map:t,roughness:.7,metalness:.3});},fp=hzm(.5,Math.round(h*2.2)),ft=hzm(Math.round(w*2.2),.5);
    g.add(box(.2,h+.2,.34,fp,-w/2-.1,(h+.2)/2,.05),box(.2,h+.2,.34,fp,w/2+.1,(h+.2)/2,.05),box(w+.4,.2,.34,ft,0,h+.1,.05));
    g.add(box(w,h,.08,new THREE.MeshBasicMaterial({map:br3Back(id,col)}),0,h/2,-.34));
    const dm=M('#1d2b38',{map:br3Metal(1,2,'#26384a')}),dl=box(w/2,h,.1,dm,-w/4,h/2,0),dr=box(w/2,h,.1,dm,w/4,h/2,0);g.add(dl,dr);
    const gl=glow(col,.9);g.add(box(w+.1,.06,.06,gl,0,h+.22,.2),box(.06,h,.06,gl,-w/2-.1,h/2,.24),box(.06,h,.06,gl,w/2+.1,h/2,.24));
    const sm=new THREE.MeshBasicMaterial({map:br3Sign('..',col),transparent:true});const sg_=new THREE.Mesh(new THREE.PlaneGeometry(1.7,.43),sm);sg_.position.set(0,h+.62,.2);g.add(sg_);
    const hsx=reg(id,g,new THREE.Vector3(0,h+.62,.2));hsx.doors=[dl,dr];hsx.dw=w;hsx.glow=[gl];hsx.sign=sm;hsx.signMesh=sg_;return hsx;};
  const consoleBox=(id,x,z,ry,w,kind,col)=>{
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;
    g.add(box(w,.95,.9,M('#1b2a38',{map:br3Metal(2,1,'#22313f')}),0,.475,0),box(w+.1,.07,.98,M('#0d151d'),0,.97,0));
    const sl=new THREE.Mesh(new THREE.BoxGeometry(w-.12,.62,.06),M('#101a24'));sl.position.set(0,1.28,-.2);sl.rotation.x=-.52;g.add(sl);
    const sm=new THREE.MeshBasicMaterial({map:br3Screen(kind,col)});const sc_=new THREE.Mesh(new THREE.PlaneGeometry(w-.3,.5),sm);sc_.position.set(0,1.28,-.165);sc_.rotation.x=-.52;g.add(sc_);
    const gl=glow(col,.95);g.add(box(w,.04,.04,gl,0,.99,.46));
    for(let i=0;i<6;i++)g.add(box(.09,.03,.09,glow(i%2?col:'#ff5a42',.9),-w/2+.3+i*.2,1.0,.22));
    const smS=new THREE.MeshBasicMaterial({map:br3Sign('..',col),transparent:true});const sg_=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.38),smS);sg_.position.set(0,2.2,-.25);sg_.rotation.x=0;g.add(sg_);
    const hsx=reg(id,g,new THREE.Vector3(0,2.2,-.2));hsx.glow=[gl];hsx.screen=sm;hsx.sign=smS;hsx.signMesh=sg_;return hsx;};
  consoleBox('nav',0,-5.2,0,3.4,'nav','#3cd8ff');
  {const ch=br3Set('cmdseat',0,-3.3,0,1.45,'h');if(ch)sc.add(ch);const c1=br3Set('cmdcon',-2.5,-2.9,.5,2.0,'w');if(c1)sc.add(c1);const c2=br3Set('cmdcon',-2.9,-.4,1.1,1.8,'w');if(c2)sc.add(c2);}
  const com=consoleBox('com',3.9,-4.1,-.7,2.4,'com','#4dff9a');
  door('hangar',-5.3,-2.6,Math.PI/2,1.9,2.5,'#4dff9a');
  door('crew',-5.3,1.8,Math.PI/2,1.3,2.4,'#3cd8ff');
  door('market',5.3,1.8,-Math.PI/2,1.3,2.4,'#c8ff5a');
  door('lock',0,4.8,Math.PI,1.6,2.5,'#ff5a42');
  door('shop',-3.3,4.8,Math.PI,1.1,2.3,'#4dff9a');
  consoleBox('board',-3.9,-4.2,.7,2.2,'board','#3cd8ff');
  consoleBox('diary',3.3,4.5,Math.PI,2.0,'diary','#4dff9a');
  /* mesa holográfica central (crónica y noticias) */
  const hg=new THREE.Group();hg.position.set(2,0,-1.8);{const ht=br3Set('holotab',0,0,0,1.9,'w');if(ht)hg.add(ht);BR3.htm=!!ht;}if(!BR3.htm)hg.add(new THREE.Mesh(new THREE.CylinderGeometry(.8,.95,.85,24),M('#2d4256',{map:br3Metal(2,1,'#35506a')})).translateY(.425),new THREE.Mesh(new THREE.CylinderGeometry(.74,.74,.05,24),glow('#3cd8ff',.85)).translateY(.88));
  const holo=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color:0x3cd8ff,wireframe:true,transparent:true,opacity:.8}));holo.position.y=1.5;hg.add(holo);BR3.holo=holo;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.012,6,48),glow('#4dff9a',.9));ring.rotation.x=Math.PI/2;ring.position.y=1.5;hg.add(ring);
  const hsc=new THREE.MeshBasicMaterial({map:br3Sign('..','#3cd8ff'),transparent:true});const hsg=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.33),hsc);hsg.position.set(0,2.75,0);hg.add(hsg);
  const hh=reg('chron',hg,new THREE.Vector3(0,2.75,0));hh.glow=[];hh.sign=hsc;hh.signMesh=hsg;hh.holo=true;
  /* cartel que siempre mira a cámara */
  BR3.signs=Object.values(H).map(h=>h.signMesh);br3Detail(M,box,glow);BR3.built=true;
}
/* ---------- datos que cambian con la partida: planeta, etiquetas, estación ---------- */
function br3Sync(){
  if(!BR3.built)return;const ks=['tem','des','arc','vol','pan','alt'],bk=BIOFIX[S.loc]||ks[hashS(String(S.loc))%6],pal=(BIOMES[bk]&&BIOMES[bk].pal)||{c:'#4f8a52',wa:'#2f6f99'};
  const base=bk==='tem'?'#4f8a52':pal.c,sea=pal.wa||'#2f6f99',key=S.loc+'|'+LANG;
  if(BR3.key!==key){BR3.key=key;
    const rg=GFX.rng(GFX.hashStr('br3'+S.loc));
    const tex=br3Tex(1024,512,(g,w,h)=>{g.fillStyle=sea;g.fillRect(0,0,w,h);
      for(let k=0;k<46;k++){g.fillStyle=rg()<.5?GFX.shade(base,-.2):GFX.shade(base,.15);g.globalAlpha=.9;g.beginPath();const cx=rg()*w,cy=h*(.15+rg()*.7),rx=30+rg()*110,ry=14+rg()*50;g.ellipse(cx,cy,rx,ry,rg()*3,0,7);g.fill();g.beginPath();g.ellipse(cx+w,cy,rx,ry,0,0,7);g.fill();}
      g.globalAlpha=.34;g.fillStyle='#ffffff';for(let k=0;k<60;k++){g.beginPath();g.ellipse(rg()*w,rg()*h,40+rg()*110,3+rg()*7,0,0,7);g.fill();}g.globalAlpha=1;
      const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(.18,'rgba(255,255,255,0)');gr.addColorStop(.82,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(255,255,255,.5)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
    if(BR3.planet.material.map)BR3.planet.material.map.dispose();BR3.planet.material.map=tex;BR3.planet.material.needsUpdate=true;
    const D=br3Def();for(const id of BR3_IDS){const h=BR3.hs[id];if(!h)continue;const d=D[id];if(h.sign.map)h.sign.map.dispose();h.sign.map=br3Sign(d.t,d.c);h.sign.needsUpdate=true;}
  }
  BR3.stn.visible=hasStation(S.loc);
}

/* ---------- cámara, entrada y bucle ---------- */
function br3Fov(){const cv=BR3.cv,asp=Math.max(.4,(cv.clientWidth||600)/(cv.clientHeight||400)),hf=72*Math.PI/180;const vf=2*Math.atan(Math.tan(hf/2)/asp);BR3.cam.aspect=asp;BR3.cam.fov=Math.min(78,Math.max(46,vf*180/Math.PI));BR3.cam.updateProjectionMatrix();}
function br3Bind(cv){
  let moved=0,last=null,id0=null;
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture&&cv.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY,performance.now()];id0=e.pointerId;moved=0;BR3.vy=BR3.vp=0;});
  cv.addEventListener('pointermove',e=>{
    if(last&&e.pointerId===id0){const dx=e.clientX-last[0],dy=e.clientY-last[1],dt=Math.max(8,performance.now()-last[2]);moved+=Math.abs(dx)+Math.abs(dy);
      if(moved>6){const k=BR3.cam.fov*Math.PI/180/Math.max(200,cv.clientHeight);BR3.yaw-=dx*k;BR3.pitch=Math.max(-.42,Math.min(.25,BR3.pitch-dy*k*.7));BR3.vy=-dx*k/dt*16;}last=[e.clientX,e.clientY,performance.now()];}
    else if(e.pointerType==='mouse'){const h=br3Ray(e.clientX,e.clientY);BR3.hov=h;cv.style.cursor=h?'pointer':'grab';}});
  cv.addEventListener('pointerup',e=>{if(e.pointerId!==id0)return;const was=moved;last=null;id0=null;if(was<=6){const h=br3Ray(e.clientX,e.clientY);if(h)br3Go(h);}});
  cv.addEventListener('pointercancel',()=>{last=null;id0=null;});
  cv.addEventListener('wheel',e=>{e.preventDefault();BR3.yaw+=e.deltaY*.0012;},{passive:false});
  cv.setAttribute('tabindex','0');cv.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')BR3.yaw-=.25;else if(e.key==='ArrowRight')BR3.yaw+=.25;});
}
function br3Ray(cx,cy){
  const rc=BR3.cv.getBoundingClientRect(),ndc=new THREE.Vector2((cx-rc.left)/rc.width*2-1,-((cy-rc.top)/rc.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(ndc,BR3.cam);
  const hit=ray.intersectObjects(BR3.pick,false)[0];return hit?hit.object.userData.hs:null;
}
function br3Go(id){
  if(BR3.go)return;const h=BR3.hs[id];if(!h)return;BR3.go=id;
  const p=new THREE.Vector3();h.g.getWorldPosition(p);const ry=h.g.rotation.y,isD=h.doors.length>0,dist=isD?1.1:1.5;
  br3Look(id);BR3.cx=p.x+Math.sin(ry)*dist;BR3.cz=p.z+Math.cos(ry)*dist;
  setTimeout(()=>{h.tgt=1;},isD?650:0);
  setTimeout(()=>{BR3.go=null;h.tgt=0;BR3.cx=0;BR3.cz=2.6;const d=br3Def()[id];if(d&&typeof S==='object'&&S&&!B)d.a();},isD?1350:900);
}
/* gira hasta mirar a una puerta (botones del pie) */
function br3Look(id){
  const h=BR3.hs[id];if(!h)return;const p=new THREE.Vector3();h.g.getWorldPosition(p);const cp=BR3.cam.position;
  let ty=Math.atan2(p.x-cp.x,-(p.z-cp.z));const two=Math.PI*2;ty=ty-Math.round((ty-BR3.yaw)/two)*two;BR3.look=ty;
}
function br3Loop(){
  if(!BR3.r||!BR3.cv.isConnected){BR3.raf=0;return;}
  BR3.raf=requestAnimationFrame(br3Loop);const t=performance.now()/1000,cv=BR3.cv;
  if(cv.clientWidth&&(cv.width!==Math.round(cv.clientWidth*BR3.r.getPixelRatio())||cv.height!==Math.round(cv.clientHeight*BR3.r.getPixelRatio()))){BR3.r.setSize(cv.clientWidth,cv.clientHeight,false);br3Fov();}
  if(BR3.look!=null){BR3.yaw+=(BR3.look-BR3.yaw)*.14;if(Math.abs(BR3.look-BR3.yaw)<.004)BR3.look=null;}
  BR3.yaw+=BR3.vy;BR3.vy*=.93;
  BR3.cam.position.x+=(BR3.cx-BR3.cam.position.x)*.07;BR3.cam.position.z+=(BR3.cz-BR3.cam.position.z)*.07;
  const cam=BR3.cam;cam.rotation.order='YXZ';cam.rotation.y=-BR3.yaw+Math.sin(t*.35)*.012;cam.rotation.x=BR3.pitch+Math.sin(t*.5)*.006;cam.position.y=1.62+Math.sin(t*.8)*.012;
  if(BR3.planet){BR3.planet.rotation.y=t*.012;}if(BR3.holo){BR3.holo.rotation.y=t*.7;BR3.holo.rotation.x=t*.3;}if(BR3.stn)BR3.stn.rotation.y=t*.2;
  if(BR3.clouds)BR3.clouds.rotation.y=t*.02;
  if(BR3.dust){const p=BR3.dust.geometry.attributes.position,a=p.array;for(let i=0;i<a.length;i+=3){a[i+1]+=Math.sin(t*.3+i)*.0006+.0004;if(a[i+1]>3.4)a[i+1]=.1;}p.needsUpdate=true;}
  for(const k in BR3SC){const c=BR3SC[k];if((k==='nav'||k==='com')&&t-c.tm>.12){c.tm=t;br3Paint(c.g,1024,512,k,c.col,t);c.t.needsUpdate=true;}}
  for(const id in BR3.hs){const h=BR3.hs[id],hot=BR3.hov===id||BR3.go===id;
    h.open+=((h.tgt?1:hot?.12:0)-h.open)*.16;
    if(h.doors.length){const w=h.dw;h.doors[0].position.x=-w/4-h.open*w*.46;h.doors[1].position.x=w/4+h.open*w*.46;}
    for(const m of h.glow)m.opacity=hot?1:.7+.25*Math.sin(t*2.2+id.length);
    if(h.signMesh){const s=hot?1.08:1;h.signMesh.scale.set(s,s,1);}}
  BR3.r.render(BR3.sc,cam);
}
function br3Start(){if(!BR3.raf)BR3.raf=requestAnimationFrame(br3Loop);}

/* ---------- vista HTML + montaje del lienzo ---------- */
function bridge3View(){
  if(typeof mdOff==='function'&&mdOff())return bridgeView();
  if(!br3Init())return bridgeView();
  const ds=DROPS[S.ds],own=OWN(S.loc),fn=own&&FAC[own]?FAC[own].n:TX('Sin dueño','Unowned','Ohne Besitzer'),D=br3Def();
  const jk=jumpKeys().length?' · JumpShip: '+esc(Object.entries(jumpKeys().reduce((a,k)=>{const n=JUMPS[k].n;a[n]=(a[n]||0)+1;return a;},{})).map(([n,c])=>c>1?n+' ×'+c:n).join(', ')):'';
  return `<div class="bridge br3">
  <div class="br3stage" id="br3stage"><div class="br3hud tl"><small>${TX('Sistema','System','System')}</small><b>${esc(SYS[S.loc].n)}</b><span>${esc(fn)}</span></div><div class="br3hud tr"><small>${TX('Fecha','Date','Datum')}</small><b>${esc(dateStr())}</b></div>
    <button class="br3arr l" data-act="br3turn" data-d="-1" aria-label="${TX('Mirar a la izquierda','Look left','Nach links')}">‹</button><button class="br3arr r" data-act="br3turn" data-d="1" aria-label="${TX('Mirar a la derecha','Look right','Nach rechts')}">›</button>
    <div class="br3tip">${TX('Arrastra para mirar · pulsa una puerta o consola','Drag to look around · tap a door or console','Ziehen zum Umsehen · Tür oder Konsole antippen')}</div></div>
  <div class="bplate"><div><b>${esc(ds.n)}</b> <span class="sub">DropShip · ${ds.t} t · ${fleetBays()} ${TX('bahías','bays','Buchten')}${fleetKeys().length>1?' ('+fleetKeys().length+' '+TX('naves','ships','Schiffe')+')':''}${jk}</span></div></div>
  <div class="br3bar">${BR3_IDS.map(id=>`<button class="btn sm" data-act="br3dest" data-id="${id}" style="--c:${D[id].c}">${esc(D[id].t)}</button>`).join('')}
    <span class="br3wait"><button class="btn sm" data-act="wait" data-n="1">${TX('Esperar 1 día','Wait 1 day','1 Tag warten')}</button><button class="btn sm" data-act="wait" data-n="7" ${weekLocked()?'disabled':''}>${TX('1 semana','1 week','1 Woche')}</button></span></div></div>`;
}
function br3Mount(){
  const st=document.getElementById('br3stage');if(!st||!BR3.r)return;
  if(BR3.cv.parentNode!==st)st.insertBefore(BR3.cv,st.firstChild);
  br3Sync();BR3.r.setSize(st.clientWidth||600,st.clientHeight||400,false);br3Fov();br3Start();
}

/* ---------- detalle y realismo: tuberías, sillones, barandilla, cristal, nubes, polvo, brillos ---------- */
function br3GlowTex(){if(BR3.gtex)return BR3.gtex;return BR3.gtex=br3Tex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});}
function br3Spr(sc,col,x,y,z,s,o){const m=new THREE.SpriteMaterial({map:br3GlowTex(),color:col,transparent:true,opacity:o||.5,blending:THREE.AdditiveBlending,depthWrite:false});const sp=new THREE.Sprite(m);sp.position.set(x,y,z);sp.scale.set(s,s,1);sp.userData.noPick=1;sc.add(sp);return sp;}
function br3Detail(M,box,glow){
  const sc=BR3.sc,dark=M('#10161d',{roughness:.45,metalness:.85}),steel=M('#4a5c6c',{roughness:.35,metalness:.9});
  const cyl=(r,l,mat,x,y,z,rx,rz)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,14),mat);m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;sc.add(m);return m;};
  /* tuberías y conductos en el techo */
  for(const x of [-4.6,-3.4,3.4,4.6]){cyl(.09,12,steel,x,3.3,-1,Math.PI/2);for(const z of [-5.5,-2.5,.5,3.5])cyl(.115,.12,dark,x,3.3,z,Math.PI/2);}
  cyl(.2,10.6,dark,0,3.38,-1,0,Math.PI/2);for(const x of [-4,-2,0,2,4])cyl(.23,.14,steel,x,3.38,-1,0,Math.PI/2);
  /* paneles de luz del techo */
  for(const z of [-4.2,-.8,2.6])for(const x of [-2.2,2.2]){sc.add(box(1.6,.04,.5,glow('#d6f0ff',.95),x,3.57,z));br3Spr(sc,0x9fd8ff,x,3.45,z,2.6,.34);}
  /* pilastras en los muros laterales */
  for(const z of [-5.6,-.5,3.6]){sc.add(box(.3,3.6,.5,dark,-5.2,1.8,z),box(.3,3.6,.5,dark,5.2,1.8,z));sc.add(box(.05,3.4,.06,glow('#3cd8ff',.8),-5.03,1.8,z),box(.05,3.4,.06,glow('#3cd8ff',.8),5.03,1.8,z));}
  /* rejilla central con luces guía hacia las puertas */
  const gu=(x,z,w,d,c)=>{const m=box(w,.012,d,glow(c,.85),x,.02,z);sc.add(m);};
  gu(0,.8,.06,6.4,'#3cd8ff');gu(0,-3.2,3.2,.06,'#3cd8ff');gu(-2.6,2,.06,5,'#4dff9a');gu(2.6,2,.06,5,'#4dff9a');
  for(let i=0;i<6;i++){br3Spr(sc,0x3cd8ff,0,.15,-2.2+i*1.1,.9,.16);}
  /* sillones de mando junto a navegación */
  for(const x of [-1.5,1.5]){const g=new THREE.Group();g.position.set(x,0,-3.7);g.rotation.y=Math.PI;const leath=M('#202a33',{roughness:.8,metalness:.1,nb:1});
    g.add(box(.55,.1,.55,leath,0,.55,0),box(.55,.8,.12,leath,0,.95,-.28),box(.1,.5,.5,dark,-.34,.7,0),box(.1,.5,.5,dark,.34,.7,0),(()=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.5,10),steel);c.position.y=.27;return c;})(),(()=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.34,.05,18),dark);c.position.y=.03;return c;})());
    g.traverse(o=>{if(o.isMesh)o.userData.hs=undefined;});sc.add(g);}
  /* barandilla del ventanal */
  cyl(.035,8.2,steel,0,1.05,-6.3,0,Math.PI/2);cyl(.025,8.2,steel,0,.6,-6.3,0,Math.PI/2);for(let x=-4;x<=4;x+=1)cyl(.03,1.05,steel,x,.52,-6.3);
  /* cristal del ventanal: reflejos suaves */
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(7.9,2.05),new THREE.MeshStandardMaterial({color:0x88b8d8,metalness:1,roughness:.04,transparent:true,opacity:.1,depthWrite:false,envMapIntensity:1.3}));gl.position.set(0,1.98,-6.76);gl.userData.noPick=1;sc.add(gl);
  /* nubes sobre el planeta */
  const ct=br3Tex(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);const rg=GFX.rng(77);for(let i=0;i<150;i++){const x=rg()*w,y=h*(.12+rg()*.76),rx=30+rg()*120,ry=5+rg()*18;const gr=g.createRadialGradient(x,y,2,x,y,rx);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.save();g.translate(x,y);g.scale(1,ry/rx);g.translate(-x,-y);g.fillStyle=gr;g.fillRect(x-rx,y-rx,rx*2,rx*2);g.restore();}});
  BR3.clouds=new THREE.Mesh(new THREE.SphereGeometry(15.25,48,32),new THREE.MeshBasicMaterial({map:ct,transparent:true,depthWrite:false,fog:false}));BR3.clouds.position.copy(BR3.planet.position);sc.add(BR3.clouds);
  /* polvo flotando en la luz */
  const n=260,pa=new Float32Array(n*3),rg=GFX.rng(31);for(let i=0;i<n;i++){pa[i*3]=(rg()-.5)*9;pa[i*3+1]=rg()*3.3;pa[i*3+2]=-6+rg()*10;}
  const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(pa,3));BR3.dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xcfe9ff,size:.025,transparent:true,opacity:.55,depthWrite:false}));sc.add(BR3.dust);
  /* brillos aditivos sobre consolas y puertas (falso bloom) */
  for(const id in BR3.hs){const h=BR3.hs[id],p=new THREE.Vector3();h.g.getWorldPosition(p);const c=br3Def()[id];br3Spr(sc,new THREE.Color(c.c),p.x,p.y+(h.doors.length?1.3:1.25),p.z,h.doors.length?2.8:2.2,.22);}
  /* sombras en todo lo que sea sólido */
  sc.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true;}});
  sc.traverse(o=>{if(o.isSprite||(o.isMesh&&o.material&&o.material.isMeshBasicMaterial))o.castShadow=false;});
}
HOOK.on('hub:after',()=>{if(typeof TAB!=='undefined'&&TAB==='co')br3Mount();});
ACT.br3turn=d=>{BR3.look=null;BR3.look=BR3.yaw+(+d.d)*Math.PI/3;};
ACT.br3dest=d=>br3Go(d.id);
