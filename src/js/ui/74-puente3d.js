/* ====== PUENTE DE MANDO 3D (estilo Wing Commander): una cabina real por la que se mira con el dedo/ratón.
   Cada puerta o consola es un acceso: hangar, tripulación, mercado, esclusa a la ciudad, navegación, comunicaciones… ====== */
const BR3={ok:null,r:null,sc:null,cam:null,cv:null,raf:0,yaw:0,pitch:-.1,vy:0,vp:0,hs:{},pick:[],hov:null,go:null,cx:0,cz:2.6,built:false,planet:null,atm:null,sun:null,stars:null,holo:null,t0:0,drag:null,key:''};
const BR3_IDS=['nav','com','hangar','crew','market','lock','shop','board','chron','diary'];
/* destinos: etiqueta, color y acción */
function br3Def(){return {
  nav:{t:TX('Navegación','Navigation','Navigation'),c:'#3cd8ff',a:()=>ACT.tab({k:'mp'})},
  com:{t:TX('Comunicaciones','Comms','Funk'),c:'#ffb23d',a:()=>ACT.tab({k:'ct'})},
  hangar:{t:TX('Hangar','Hangar','Hangar'),c:'#ffb23d',a:()=>ACT.tab({k:'un'})},
  crew:{t:TX('Tripulación','Crew','Besatzung'),c:'#3cd8ff',a:()=>ACT.tab({k:'pe'})},
  market:{t:TX('Bodega y mercado','Cargo & market','Fracht & Markt'),c:'#4dffa0',a:()=>ACT.tab({k:'ma'})},
  lock:{t:TX('Esclusa · ciudad','Airlock · city','Schleuse · Stadt'),c:'#ff5a42',a:()=>ACT.city({})},
  shop:{t:TX('Ingeniería','Engineering','Technik'),c:'#ffb23d',a:()=>ACT.tab({k:'ta'})},
  board:{t:TX('La Junta','The Board','Das Gremium'),c:'#3cd8ff',a:()=>ACT.tab({k:'mrb'})},
  chron:{t:TX('Crónica','Chronicle','Chronik'),c:'#3cd8ff',a:()=>ACT.tab({k:'cr'})},
  diary:{t:TX('Diario','Journal','Tagebuch'),c:'#ffb23d',a:()=>ACT.tab({k:'di'})}};}

/* ---------- texturas procedurales ---------- */
function br3Tex(w,h,fn){const cv=document.createElement('canvas');cv.width=w;cv.height=h;fn(cv.getContext('2d'),w,h);const t=new THREE.CanvasTexture(cv);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
function br3Metal(rx,ry,base){const t=br3Tex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const rg=GFX.rng(11);
  for(let i=0;i<1500;i++){g.fillStyle=`rgba(${rg()<.5?255:0},${rg()<.5?255:0},${rg()<.5?255:0},${.02+rg()*.045})`;g.fillRect(rg()*w,rg()*h,1+rg()*2,1+rg()*2);}
  g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=3;g.strokeRect(1.5,1.5,w-3,h-3);g.strokeStyle='rgba(120,200,230,.12)';g.lineWidth=1;g.strokeRect(6,6,w-12,h-12);
  g.fillStyle='rgba(0,0,0,.45)';for(const [x,y] of [[13,13],[w-13,13],[13,h-13],[w-13,h-13]]){g.beginPath();g.arc(x,y,3,0,7);g.fill();}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);return t;}
function br3Hazard(){const t=br3Tex(128,128,(g,w,h)=>{g.fillStyle='#10161c';g.fillRect(0,0,w,h);g.fillStyle='#ffb23d';for(let i=-2;i<8;i++){g.beginPath();g.moveTo(i*32,h);g.lineTo(i*32+16,h);g.lineTo(i*32+16+h,0);g.lineTo(i*32+h,0);g.closePath();g.fill();}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,1);return t;}
function br3Sign(txt,col){return br3Tex(512,128,(g,w,h)=>{g.fillStyle='rgba(2,9,14,.92)';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);
  g.fillStyle=col;g.fillRect(5,5,22,h-10);g.font='700 56px "Big Shoulders Display","Arial Narrow",Rajdhani,sans-serif';g.textBaseline='middle';g.textAlign='center';
  g.shadowColor=col;g.shadowBlur=14;g.fillStyle='#f2fcff';let s=txt.toUpperCase();while(g.measureText(s).width>w-90&&g.font.indexOf('px')>0){const n=parseInt(g.font.match(/(\d+)px/)[1])-3;g.font=g.font.replace(/\d+px/,n+'px');if(n<24)break;}g.fillText(s,w/2+12,h/2+3);});}
function br3Back(kind,col){return br3Tex(256,384,(g,w,h)=>{const rg=GFX.rng(kind.length*131+9);
  const sky=g.createLinearGradient(0,0,0,h);
  if(kind==='lock'){sky.addColorStop(0,'#18305a');sky.addColorStop(.55,'#d88a52');sky.addColorStop(1,'#3a2a36');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.fillStyle='#fff';g.globalAlpha=.8;for(let i=0;i<25;i++)g.fillRect(rg()*w,rg()*h*.4,1.5,1.5);g.globalAlpha=1;
    for(let L=0;L<3;L++){let x=-10;const base=h*(.62+L*.07),c=['#2a2f48','#1b1f33','#0e1020'][L];while(x<w){const bw=18+rg()*34,bh=40+rg()*(120-L*25);g.fillStyle=c;g.fillRect(x,base-bh,bw,bh+h);
      if(L>0){g.fillStyle='#ffd27a';for(let wy=base-bh+6;wy<base-4;wy+=9)for(let wx=x+4;wx<x+bw-4;wx+=7)if(rg()<.45)g.fillRect(wx,wy,3,4);}x+=bw+2;}}
    g.fillStyle='#10131f';g.fillRect(0,h*.9,w,h*.1);g.fillStyle='#ffb23d';for(let x=6;x<w;x+=34)g.fillRect(x,h*.945,16,3);}
  else if(kind==='hangar'){sky.addColorStop(0,'#10202e');sky.addColorStop(1,'#23323f');g.fillStyle=sky;g.fillRect(0,0,w,h);
    const sp=g.createRadialGradient(w/2,h*.15,5,w/2,h*.5,w);sp.addColorStop(0,'rgba(255,240,200,.85)');sp.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=sp;g.fillRect(0,0,w,h);
    g.fillStyle='#05090d';g.beginPath();g.moveTo(70,h*.82);g.lineTo(70,h*.52);g.lineTo(100,h*.45);g.lineTo(100,h*.38);g.lineTo(156,h*.38);g.lineTo(156,h*.45);g.lineTo(186,h*.52);g.lineTo(186,h*.82);g.lineTo(166,h*.82);g.lineTo(166,h*.6);g.lineTo(90,h*.6);g.lineTo(90,h*.82);g.fill();
    g.fillStyle=col;g.fillRect(0,h*.83,w,4);g.fillStyle='#0c141b';g.fillRect(0,h*.84,w,h);}
  else{sky.addColorStop(0,'#0e1a26');sky.addColorStop(1,'#1d2d3b');g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.strokeStyle=col;g.globalAlpha=.55;g.lineWidth=3;for(let i=1;i<6;i++){g.strokeRect(w/2-i*20,h*.1+i*18,i*40,h*.6-i*30);}g.globalAlpha=1;
    const gl=g.createRadialGradient(w/2,h*.4,4,w/2,h*.4,w*.8);gl.addColorStop(0,col+'aa');gl.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gl;g.fillRect(0,0,w,h);g.fillStyle='#0b131a';g.fillRect(0,h*.82,w,h);}
});}
function br3Screen(kind,col){return br3Tex(512,256,(g,w,h)=>{g.fillStyle='#02090e';g.fillRect(0,0,w,h);g.globalAlpha=.22;g.strokeStyle=col;for(let x=0;x<=w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<=h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.globalAlpha=1;
  const rg=GFX.rng(kind.length*97+5);g.fillStyle=col;g.strokeStyle=col;g.lineWidth=2;
  if(kind==='nav'){for(let i=0;i<70;i++){g.globalAlpha=.4+rg()*.6;g.fillRect(rg()*w,rg()*h,2+rg()*2,2+rg()*2);}g.globalAlpha=1;g.beginPath();g.arc(120,150,46,0,7);g.stroke();g.beginPath();g.moveTo(120,150);g.quadraticCurveTo(250,40,410,110);g.setLineDash([8,8]);g.stroke();g.setLineDash([]);g.beginPath();g.arc(410,110,9,0,7);g.fill();}
  else if(kind==='com'){for(let i=0;i<46;i++){const bh=10+rg()*110;g.fillRect(14+i*10.6,h/2-bh/2,6,bh);}g.fillRect(14,h-34,w-28,3);}
  else if(kind==='board'){for(let i=0;i<6;i++){g.globalAlpha=.9;g.fillRect(24,34+i*34,100+rg()*280,12);g.globalAlpha=.4;g.fillRect(24,50+i*34,60+rg()*180,4);}}
  else {for(let i=0;i<8;i++){g.fillRect(20,28+i*27,30+rg()*340,8);}}
  g.globalAlpha=1;});}

/* ---------- construcción de la sala (una sola vez) ---------- */
function br3Init(){
  if(BR3.ok===false||typeof THREE==='undefined')return false;if(BR3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));r.domElement.className='br3cv';r.domElement.setAttribute('aria-label','Puente de mando en 3D');
    if(THREE.SRGBColorSpace)r.outputColorSpace=THREE.SRGBColorSpace;
    BR3.r=r;BR3.cv=r.domElement;BR3.sc=new THREE.Scene();GFX3.tone(r,1.0);BR3.cam=new THREE.PerspectiveCamera(70,1.6,.05,400);BR3.cam.position.set(0,1.62,2.6);
    br3Bind(BR3.cv);br3Build();GFX3.env(r,BR3.sc,'bridge');GFX3.mats(BR3.sc,r,.5);BR3.ok=true;return true;
  }catch(e){BR3.ok=false;BR3.r=null;return false;}
}
function br3Build(){
  const sc=BR3.sc,M=(col,o)=>new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.62,metalness:.55},o||{}));
  const box=(w,h,d,mat,x,y,z,ry)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);if(ry)m.rotation.y=ry;return m;};
  const glow=(col,k)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:k==null?1:k});
  const wallM=()=>M('#ffffff',{map:br3Metal(3,2,'#243342')}),floorM=M('#ffffff',{map:br3Metal(5,6,'#1b2733'),roughness:.8,metalness:.35}),ceilM=M('#ffffff',{map:br3Metal(5,6,'#15202b'),roughness:.8});
  sc.background=new THREE.Color('#02060b');sc.fog=new THREE.Fog('#02060b',14,34);
  sc.add(new THREE.HemisphereLight(0x6fa4c8,0x2a3c4c,.9));
  sc.add(new THREE.AmbientLight(0x6a8aa6,.35));const sun=new THREE.DirectionalLight(0xffeedd,1.1);sun.position.set(-6,8,-10);sc.add(sun);BR3.sun=sun;
  const pl=(col,i,d,x,y,z)=>{const l=new THREE.PointLight(col,i,d,1.6);l.position.set(x,y,z);sc.add(l);return l;};
  pl(0x3cd8ff,2.2,9,0,2.9,-3);pl(0xffb23d,1.6,8,4.3,2.5,-3.5);pl(0xffb23d,1.4,8,-4.6,2.4,-2.5);pl(0xff5a42,1.4,7,0,2.6,3.8);pl(0x3cd8ff,1.1,8,-4.4,2.5,2);pl(0x4dffa0,1.1,8,4.4,2.5,2);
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
  trim(-5.28,.12,-1,.04,.05,11.6,'#ffb23d');trim(5.28,.12,-1,.04,.05,11.6,'#ffb23d');
  trim(-3.9,1.95,-6.82,.05,2.05,.05,'#3cd8ff');trim(3.9,1.95,-6.82,.05,2.05,.05,'#3cd8ff');trim(0,.97,-6.82,7.8,.05,.05,'#ffb23d');trim(0,2.98,-6.82,7.8,.05,.05,'#3cd8ff');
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
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;const hz=br3Hazard(),fm=M('#ffffff',{map:hz,roughness:.7,metalness:.3});
    g.add(box(.2,h+.2,.34,fm,-w/2-.1,(h+.2)/2,.05),box(.2,h+.2,.34,fm,w/2+.1,(h+.2)/2,.05),box(w+.4,.2,.34,fm,0,h+.1,.05));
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
  const com=consoleBox('com',3.9,-4.1,-.7,2.4,'com','#ffb23d');
  door('hangar',-5.3,-2.6,Math.PI/2,1.9,2.5,'#ffb23d');
  door('crew',-5.3,1.8,Math.PI/2,1.3,2.4,'#3cd8ff');
  door('market',5.3,1.8,-Math.PI/2,1.3,2.4,'#4dffa0');
  door('lock',0,4.8,Math.PI,1.6,2.5,'#ff5a42');
  door('shop',-3.3,4.8,Math.PI,1.1,2.3,'#ffb23d');
  consoleBox('board',-3.9,-4.2,.7,2.2,'board','#3cd8ff');
  consoleBox('diary',3.3,4.5,Math.PI,2.0,'diary','#ffb23d');
  /* mesa holográfica central (crónica y noticias) */
  const hg=new THREE.Group();hg.position.set(2,0,-1.8);hg.add(new THREE.Mesh(new THREE.CylinderGeometry(.8,.95,.85,24),M('#1b2a38',{map:br3Metal(2,1,'#22313f')})).translateY(.425),new THREE.Mesh(new THREE.CylinderGeometry(.74,.74,.05,24),glow('#3cd8ff',.85)).translateY(.88));
  const holo=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),new THREE.MeshBasicMaterial({color:0x3cd8ff,wireframe:true,transparent:true,opacity:.8}));holo.position.y=1.5;hg.add(holo);BR3.holo=holo;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.012,6,48),glow('#ffb23d',.9));ring.rotation.x=Math.PI/2;ring.position.y=1.5;hg.add(ring);
  const hsc=new THREE.MeshBasicMaterial({map:br3Sign('..','#3cd8ff'),transparent:true});const hsg=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.33),hsc);hsg.position.set(0,2.1,0);hg.add(hsg);
  const hh=reg('chron',hg,new THREE.Vector3(0,2.1,0));hh.glow=[];hh.sign=hsc;hh.signMesh=hsg;hh.holo=true;
  /* cartel que siempre mira a cámara */
  BR3.signs=Object.values(H).map(h=>h.signMesh);BR3.built=true;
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
HOOK.on('hub:after',()=>{if(typeof TAB!=='undefined'&&TAB==='co')br3Mount();});
ACT.br3turn=d=>{BR3.look=null;BR3.look=BR3.yaw+(+d.d)*Math.PI/3;};
ACT.br3dest=d=>br3Go(d.id);
