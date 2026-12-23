/* ====== Ciudad: aceras transitables (con escalón), cielo con degradado, sol y nubes ====== */
/* La acera es la franja de las celdas de edificio pegada a la calle: se puede subir (la cámara asciende suave). */
function cfOKFoot(x,z){
  if(CW&&CW.m&&CW.m.org)return cfOK(x,z);
  if(cfOK(x,z))return true;if(!CW||!CW.m)return false;
  const m=CW.m,c=cfCell(m,x,z);if(!c)return false;const [cx,cz]=cfWorld(c),ap=.866*CFK;
  if(cfWalk(c)){/* borde de la calle hacia una acera: se permite hasta el límite de la celda, salvo hacia agua/puente/vacío */
    for(let d=0;d<6;d++){const n=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(n&&cfWalk(n))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez),pr=((x-cx)*ex+(z-cz)*ez)/l;
      if(pr>ap-1.1-.0001){if(!n||n.br||n.t==='w'||pr>ap-.05)return false;}}
    return true;}
  if(c.br||c.t==='w')return false;
  for(let d=0;d<6;d++){const n=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(!n||!cfWalk(n))continue;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez),pr=((x-cx)*ex+(z-cz)*ez)/l;
    if(pr>=ap-1.9&&pr<=ap-.2)return true;}
  return false;
}
function cfGy(){
  let t=0;try{if(CW.m.org){t=cfoH(CF.px,CF.pz);CF.gy=(CF.gy==null?t:CF.gy)+(t-(CF.gy||0))*.3;return CF.gy;}const c=cfCell(CW.m,CF.px,CF.pz);if(c)t=cfWalk(c)?(c.t==='park'?.12:c.t==='plaza'?.06:0):(c.br||c.t==='w'?0:.28);}catch(e){}
  CF.gy=(CF.gy||0)+(t-(CF.gy||0))*.22;return CF.gy;
}
/* cielo */
function cfcCloudTex(){const cv=document.createElement('canvas');cv.width=cv.height=512;const g=cv.getContext('2d');g.clearRect(0,0,512,512);
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<90;i++){const x=r()*512,y=r()*512,R=30+r()*70;for(const dx of[-512,0,512])for(const dy of[-512,0,512]){const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,R);gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x+dx-R,y+dy-R,R*2,R*2);}}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t;}
function cfcSkyBuild(){
  if(CF.dome&&CF.dome.parent)CF.dome.parent.remove(CF.dome);if(CF.cloud&&CF.cloud.parent)CF.cloud.parent.remove(CF.cloud);
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color('#5d8fd0')},bot:{value:new THREE.Color('#bcd0e0')},sun:{value:new THREE.Vector3(0,1,0)},sunc:{value:new THREE.Color('#fff3df')}},
    vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,bot,sunc,sun;varying vec3 v;void main(){float h=max(v.y,0.);vec3 c=mix(bot,top,pow(h,.5));float d=max(dot(normalize(v),normalize(sun)),0.);c+=sunc*(pow(d,900.)*2.2+pow(d,24.)*.28+pow(d,4.)*.07);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}'});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(470,32,16),mat);dome.renderOrder=-20;dome.frustumCulled=false;CF.root.add(dome);CF.dome=dome;
  const ct=cfcCloudTex(),cm=new THREE.MeshBasicMaterial({map:ct,transparent:true,depthWrite:false,fog:false,opacity:.9}),cl=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),cm);cl.rotation.x=-Math.PI/2;cl.position.y=190;cl.renderOrder=-19;cl.frustumCulled=false;CF.root.add(cl);CF.cloud=cl;CF.cloudT=ct;
}
{const _w=cfBuildWorld;cfBuildWorld=function(){const r=_w.apply(this,arguments);try{cfcSkyBuild();}catch(e){console.warn('sky',e);}return r;};}
{const _s=cfSky;cfSky=function(){const night=_s.apply(this,arguments);try{if(CF.dome){
  const col=CF.sc.background,k=Math.max(0,Math.min(1,(CF.hemi.intensity-.45)/.55)),u=CF.dome.material.uniforms;
  u.bot.value.copy(col);u.top.value.set('#04071a').lerp(new THREE.Color('#4f86cf'),k).lerp(col,k<.6?.18:.05);
  u.sun.value.copy(CF.dl.position).normalize();u.sunc.value.copy(CF.dl.color).multiplyScalar(k>.2?1:.15);
  const cm=CF.cloud.material;cm.color.copy(col).lerp(new THREE.Color('#ffffff'),.55*k+.1);cm.opacity=.25+.65*k;CF.sc.background=col;}}catch(e){}return night;};}
{const _a=cfaStep;cfaStep=function(dt){_a.apply(this,arguments);if(CF.dome){CF.dome.position.set(CF.px,0,CF.pz);CF.cloud.position.x=CF.px;CF.cloud.position.z=CF.pz;CF.cloudT.offset.x+=dt*.0006;}};}

/* ====== Asfalto y aceras con grano, adoquines, grietas y manchas ====== */
const _rd3c=rd3Canvas;
rd3Canvas=function(mask){
  const had=RD3C.has(mask),cv=_rd3c(mask);if(had||cv.__fx)return cv;cv.__fx=1;
  try{const g=cv.getContext('2d'),W=cv.width,H=cv.height,im=g.getImageData(0,0,W,H),d=im.data;let s=mask*977+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const road=new Uint8Array(W*H);for(let i=0;i<W*H;i++)road[i]=d[i*4]<80?1:0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,p=i*4;if(d[p+3]<10)continue;const n=(r()-.5)*(road[i]?22:16);
      let k=0;if(!road[i]){/* adoquín de acera */if(x%22===0||y%22===0)k=-16;if(((x/22|0)+(y/22|0))%2)k+=5;}else if(x>1&&y>1&&x<W-2&&y<H-2&&(!road[i-1]||!road[i+1]||!road[i-W]||!road[i+W]))k=0;
      d[p]=Math.max(0,Math.min(255,d[p]+n+k));d[p+1]=Math.max(0,Math.min(255,d[p+1]+n+k));d[p+2]=Math.max(0,Math.min(255,d[p+2]+n+k));}
    /* bordillo claro en el límite calzada/acera */
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!road[i]&&(road[i-1]||road[i+1]||road[i-W]||road[i+W])&&d[i*4+3]>10){const p=i*4;d[p]=Math.min(255,d[p]+55);d[p+1]=Math.min(255,d[p+1]+52);d[p+2]=Math.min(255,d[p+2]+46);}}
    g.putImageData(im,0,0);
    g.save();g.globalCompositeOperation='source-atop';
    for(let i=0;i<16;i++){const x=r()*W,y=r()*H,R=8+r()*26,gr=g.createRadialGradient(x,y,0,x,y,R);gr.addColorStop(0,'rgba(10,10,12,.20)');gr.addColorStop(1,'rgba(10,10,12,0)');g.fillStyle=gr;g.fillRect(x-R,y-R,R*2,R*2);}
    g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1;for(let i=0;i<7;i++){let x=r()*W,y=r()*H;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*28;y+=(r()-.5)*28;g.lineTo(x,y);}g.stroke();}
    g.restore();}catch(e){}
  return cv;};

/* ====== Mobiliario urbano: bancos, papeleras, hidrantes, bolardos, árboles, quioscos y carteles de neón ====== */
function cfcFurniture(){
  const m=CW.m,K=CFK,H=(a,b,c)=>hash2(a,b,c),neon=['#35e0ff','#ff4fd8','#ffcf4a','#7dff6a'];let n=0;
  const add=o=>{CF.root.add(o);n++;CF.props.push({x:o.position.x,z:o.position.z,parts:[o],kind:'furn'});return o;};
  const pm=(f,x,z,ry,dim,byH)=>{const t=(typeof cfcTpl==='function')?cfcTpl(f):null;if(!t)return null;const g=new THREE.Group(),c2=t.g.clone(true),k=byH?dim/t.sz.y:dim/Math.max(t.sz.x,t.sz.z);c2.scale.setScalar(k);g.add(c2);g.position.set(x,.28,z);g.rotation.y=ry||0;return add(g);};
  const bench=(x,z,ry)=>{if(pm('bld_bench',x,z,ry,1.8))return;const g=new THREE.Group(),w=cfM('#6a4a2a',{roughness:.9}),mt=cfM('#2a2f36',{metalness:.6});g.add(cfBox(1.7,.08,.5,w,0,.46,0,1,1),cfBox(1.7,.5,.07,w,0,.78,-.22,1,1),cfBox(.07,.46,.45,mt,-.75,.23,0,1,1),cfBox(.07,.46,.45,mt,.75,.23,0,1,1));g.position.set(x,.28,z);g.rotation.y=ry;return add(g);};
  const bin=(x,z)=>{if(pm('bld_bin',x,z,H(Math.round(x*5),Math.round(z*5),9)*6.28,.95,true))return;const g=new THREE.Group();g.add(cfCyl(.28,.24,.8,cfM('#2d4a3a',{roughness:.7}),0,.4,0,10),cfCyl(.3,.3,.08,cfM('#1c1f24'),0,.84,0,10));g.position.set(x,.28,z);return add(g);};
  const hyd=(x,z)=>{const t=(typeof cfcTpl==='function')?cfcTpl('bld_hydrant'):null;if(t){const g=new THREE.Group(),c2=t.g.clone(true),k=.85/t.sz.y;c2.scale.setScalar(k);g.add(c2);g.position.set(x,.28,z);g.rotation.y=H(Math.round(x*7),Math.round(z*7),5)*6.28;return add(g);}
    const g=new THREE.Group(),rd=cfM('#c0382b',{roughness:.5});g.add(cfCyl(.14,.17,.6,rd,0,.3,0,10),cfCyl(.17,.17,.07,rd,0,.62,0,10),cfCyl(.05,.05,.5,rd,0,.28,0,6));g.children[2].rotation.z=Math.PI/2;g.position.set(x,.28,z);return add(g);};
  const bol=(x,z,ex,ez)=>{if(typeof cfcTpl==='function'&&cfcTpl('bld_bollard')){for(let i=-1;i<=1;i++)pm('bld_bollard',x+ex*i*.7,z+ez*i*.7,(i+3)*1.7,.9,true);return;}for(let i=-1;i<=1;i++){const b=cfCyl(.09,.09,.8,cfM(i%2?'#e8e6da':'#e0b020',{roughness:.6}),x+ex*i*.7,.68,z+ez*i*.7,8);add(b);}};
  const tree=(x,z,s)=>{const g=new THREE.Group();g.add(cfCyl(.12*s,.18*s,2.4*s,cfM('#5a3f28'),0,1.2*s,0,6));const f=new THREE.Mesh(new THREE.IcosahedronGeometry(1.1*s,0),cfM('#2f7a3a',{roughness:1}));f.position.y=3*s;f.scale.y=1.15;g.add(f);g.position.set(x,.28,z);return add(g);};
  const kiosk=(x,z,ry,c)=>{if(pm('bld_stall',x,z,ry,3,false))return;const g=new THREE.Group(),em=new THREE.MeshStandardMaterial({color:'#1a1f26',emissive:c,emissiveIntensity:.9,roughness:.4});CF.win.push(em);g.add(cfBox(1.8,2.3,1.4,cfM('#3a4048',{metalness:.4}),0,1.15,0,1,1),cfBox(1.9,.12,1.6,cfM('#14181d'),0,2.35,0,1,1),cfBox(1.5,.5,.05,em,0,1.9,.73,1,1),cfBox(1.5,.9,.05,cfM('#8ab4cc',{roughness:.1,metalness:.5}),0,1.0,.73,1,1));g.position.set(x,.28,z);g.rotation.y=ry;return add(g);};
  const sign=(x,z,ry,c)=>{const g=new THREE.Group(),em=new THREE.MeshStandardMaterial({color:'#0e1218',emissive:c,emissiveIntensity:1.0,roughness:.5});CF.win.push(em);g.add(cfCyl(.06,.07,3.6,cfM('#2a2f36',{metalness:.6}),0,1.8,0,6),cfBox(1.3,.7,.08,em,0,3.5,0,1,1));g.position.set(x,.28,z);g.rotation.y=ry;return add(g);};
  cfEdges(m).forEach(({i:ci,d,cx,cz,nx,nz})=>{const c={i:ci};{
    const tx=-nz,tz=nx,base=K*.86-.35,h=H(c.i,d,31),yaw=Math.atan2(-nx,-nz);
    const at=(t,o)=>{const p=[cx+nx*(base+(o||0))+tx*t,cz+nz*(base+(o||0))+tz*t];return CF.orgOn?cfSnapW(p[0],p[1],1.6,3.2):p;};
    if(h<.14){const [x,z]=at(-2.2);bench(x,z,yaw);const [bx,bz]=at(0.1,.3);bin(bx,bz);}
    else if(h<.28){const [x,z]=at(2.4);hyd(x,z);const [tx2,tz2]=at(-2.6,.2);tree(tx2,tz2,1);}
    else if(h<.40){const [x,z]=at(0,-.1);bol(x,z,tx,tz);}
    else if(h<.52){const [x,z]=at(-2,.1);kiosk(x,z,yaw,neon[(c.i+d)%4]);}
    else if(h<.64){const [x,z]=at(2.8);tree(x,z,1.1);const [x2,z2]=at(-2.8);tree(x2,z2,.95);}
    else if(h<.76){const [x,z]=at(1.5,.1);sign(x,z,yaw,neon[(c.i*3+d)%4]);}
    else if(h<.80){const [x,z]=at(0,.3);pm('bld_busstop',x,z,yaw,3.4);}
  }});
  return n;
}
{const _w2=cfBuildWorld;cfBuildWorld=function(){const r=_w2.apply(this,arguments);try{cfcFurniture();}catch(e){console.warn('furn',e);}return r;};}

/* ====== Coches 3D reales (jeep, limusina, camión) en vez de cajas ====== */
const CFC_CARS=[['jeep',4.2],['limo',5.0],['camion',6.4],['jeep',4.2],['limo',5.0],['jeep',4.2]];
function cfcCarTpl(f){
  const C=cfcCarTpl.c||(cfcCarTpl.c={});if(C[f]!==undefined)return C[f];
  try{const t=glbParse(mdBytes('set_'+f+'.glb'));if(typeof GFX3==='object'&&GFX3.mats&&CF.r)GFX3.mats(t,CF.r);return C[f]=t;}catch(e){return C[f]=null;}
}
const _cfaCarMesh=cfaCarMesh;
cfaCarMesh=function(col){
  const k=(cfaCarMesh.n=(cfaCarMesh.n||0)+1)%CFC_CARS.length,[f,len]=CFC_CARS[k],t=cfcCarTpl(f);
  if(!t)return _cfaCarMesh(col);
  try{const c=t.clone(true),bb=new THREE.Box3().setFromObject(c),s=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3()),sc=len/Math.max(s.x,s.z);
    c.scale.multiplyScalar(sc);c.position.set(-ct.x*sc,-bb.min.y*sc,-ct.z*sc);
    const inner=new THREE.Group();inner.add(c);inner.rotation.y=s.x>=s.z?Math.PI/2:Math.PI;const g=new THREE.Group();inner.position.y=-.58;g.add(inner);g.userData.real=1;return g;
  }catch(e){return _cfaCarMesh(col);}
};

/* ====== Coche patrulla real con sirena: llega con los agentes cuando hay búsqueda ====== */
function cfcPolice(){
  const t=cfcCarTpl('police');if(!t)return null;
  try{const c=t.clone(true),bb=new THREE.Box3().setFromObject(c),s=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3()),sc=4.9/Math.max(s.x,s.z);
    c.scale.multiplyScalar(sc);c.position.set(-ct.x*sc,-bb.min.y*sc,-ct.z*sc);
    const g=new THREE.Group(),inner=new THREE.Group();inner.add(c);inner.rotation.y=s.x>=s.z?Math.PI/2:Math.PI;g.add(inner);
    const mk=(col,x)=>{const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.16,.3),new THREE.MeshBasicMaterial({color:col}));l.position.set(x,1.62,.1);g.add(l);
      const pl=new THREE.PointLight(col,0,14);pl.position.set(x,1.9,.1);g.add(pl);return {l,pl};};
    g.userData.sir=[mk('#ff2a2a',-.4),mk('#2a6aff',.4)];return g;
  }catch(e){return null;}
}
const _cfaSpawnCop=cfaSpawnCop;
cfaSpawnCop=function(){
  const n0=CFA.cops.length;_cfaSpawnCop();
  if(CFA.cops.length>n0&&CFA.heat>=1.5&&(CFA.cops.length%2===0)){
    const c=CFA.cops[CFA.cops.length-1],pc=cfcPolice();
    if(pc){pc.position.set(c.x+2.2,.58,c.z);pc.rotation.y=Math.random()*6.28;CF.root.add(pc);c.pcar=pc;CFC_PCARS.push({pc,c});}
  }
};
const CFC_PCARS=[];
const _cfaStep3=cfaStep;
cfaStep=function(dt){
  _cfaStep3.apply(this,arguments);
  const tm=performance.now()/1000,ph=Math.floor(tm*5)%2;
  for(let i=CFC_PCARS.length-1;i>=0;i--){const o=CFC_PCARS[i];
    if(!o.c.g.parent||!CFA.cops.includes(o.c)){CF.root.remove(o.pc);CFC_PCARS.splice(i,1);continue;}
    const s=o.pc.userData.sir;if(s){s[0].l.visible=ph===0;s[1].l.visible=ph===1;s[0].pl.intensity=ph===0?2.2:0;s[1].pl.intensity=ph===1?2.2:0;}}
};

/* ====== Persecución: patrullas que conducen tras el jugador, embisten y sueltan agentes ====== */
const CFC_CHASE=[];
function cfcSiren(pc,ph){const s=pc.userData.sir;if(s){s[0].l.visible=ph===0;s[1].l.visible=ph===1;s[0].pl.intensity=ph===0?2.2:0;s[1].pl.intensity=ph===1?2.2:0;}}
function cfcChaseSpawn(){
  if(!CW||!CW.m)return;const m=CW.m,nodes=m.nodes.filter(n=>{const d=Math.hypot(n.wx*CFK-CF.px,n.wz*CFK-CF.pz);return d>70&&d<120&&cfOK(n.wx*CFK,n.wz*CFK);});
  if(!nodes.length)return;const n=nodes[Math.floor(Math.random()*nodes.length)],pc=cfcPolice();if(!pc)return;
  const x=n.wx*CFK,z=n.wz*CFK;pc.position.set(x,.58,z);CF.root.add(pc);
  CFC_CHASE.push({pc,x,z,yaw:Math.atan2(CF.px-x,CF.pz-z),v:0,hit:0,drop:0});
}
function cfcChaseClear(){CFC_CHASE.forEach(o=>CF.root.remove(o.pc));CFC_CHASE.length=0;}
function cfcChaseStep(dt){
  if(!CW||!CF.root)return;
  const want=CFA.heat>=2?Math.min(3,Math.floor(CFA.heat-1)):0;
  if(CFC_CHASE.length<want&&(cfcChaseStep.t=(cfcChaseStep.t||0)-dt)<=0){cfcChaseSpawn();cfcChaseStep.t=8;}
  const ph=Math.floor(performance.now()/200)%2,inCar=!!CF.car;
  for(let i=CFC_CHASE.length-1;i>=0;i--){const o=CFC_CHASE[i],dx=CF.px-o.x,dz=CF.pz-o.z,d=Math.hypot(dx,dz);
    if(CFA.heat<=0||d>170){CF.root.remove(o.pc);CFC_CHASE.splice(i,1);continue;}
    const ty=Math.atan2(dx,dz);let da=ty-o.yaw;da=Math.atan2(Math.sin(da),Math.cos(da));o.yaw+=Math.max(-2.2*dt,Math.min(2.2*dt,da));
    const stopD=inCar?4.5:9,vmax=inCar?15+CFA.heat:11;
    const tv=d>stopD?vmax:0;o.v+=(tv-o.v)*Math.min(1,dt*1.6);
    const nx=o.x+Math.sin(o.yaw)*o.v*dt,nz=o.z+Math.cos(o.yaw)*o.v*dt;
    if(cfOK(nx,nz)){o.x=nx;o.z=nz;}else if(cfOK(nx,o.z))o.x=nx;else if(cfOK(o.x,nz))o.z=nz;else{o.v*=.4;o.yaw+=dt*1.5;}
    o.pc.position.set(o.x,.58,o.z);o.pc.rotation.y=o.yaw;cfcSiren(o.pc,ph);
    o.hit-=dt;
    if(inCar&&d<5.5&&o.hit<=0){o.hit=1.4;if(CFA.hp>0)cfaDamage(6);CF.car.v*=.6;CF.miss=.2;}
    if(!inCar&&d<=stopD+2&&o.v<1.5){o.drop-=dt;if(o.drop<=0&&CFA.cops.filter(c=>!c.dead).length<8){o.drop=7;const n0=CFA.cops.length;_cfaSpawnCop();const c=CFA.cops[CFA.cops.length-1];if(CFA.cops.length>n0&&c){c.x=o.x+2.5;c.z=o.z;c.g.position.set(c.x,0,c.z);}}}
  }
}
const _cfaStep4=cfaStep;
cfaStep=function(dt){_cfaStep4.apply(this,arguments);try{cfcChaseStep(dt);}catch(e){}};
const _cfaDown2=cfaDown;
cfaDown=function(){cfcChaseClear();return _cfaDown2.apply(this,arguments);};

/* ====== Pasada de ciudad: pasos de cebra, banderas de facción, barriles/cajas y conos de obra ====== */
function cfcCity2(){
  const m=CW.m,K=CFK,H=(a,b,c)=>hash2(a,b,c),P=cfPalOf(OWN(S.loc)||'def'),neon=(P&&P.neon)||['#ffcf4a'],trim=(P&&P.trim)||'#c0392b',roof=(P&&P.roof)||'#2b3b55';let n=0;
  /* pasos de cebra en los cruces (una sola malla instanciada) */
  const mats=[],dummy=new THREE.Object3D();
  m.cells.filter(c=>c.rd).forEach(c=>{const nbs=[];for(let d=0;d<6;d++){const nb=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(nb&&nb.rd)nbs.push(d);}if(nbs.length<3||nbs.length>4)return;
    const rn=h=>{let k=0;for(let e=0;e<6;e++){const q=m.at[hk(h.q+DIRS[e][0],h.r+DIRS[e][1])];if(q&&q.rd)k++;}return k;};
    const [cx,cz]=cfWorld(c);nbs.forEach(d=>{const nn=m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])];if(rn(nn)>2)return;const [ex,ez]=toPx(DIRS[d][0],DIRS[d][1]),l=Math.hypot(ex,ez),nx=ex/l,nz=ez/l,tx=-nz,tz=nx,yaw=Math.atan2(nx,nz);
      for(let t=-2.8;t<=2.81;t+=.62){dummy.position.set(cx+nx*K*.6+tx*t,.03,cz+nz*K*.6+tz*t);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();mats.push(dummy.matrix.clone());}});});
  if(mats.length&&!CF.orgOn){const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.34,.03,1.5),new THREE.MeshStandardMaterial({color:'#e8e6da',roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),mats.length);mats.forEach((mx,i)=>im.setMatrixAt(i,mx));im.instanceMatrix.needsUpdate=true;CF.root.add(im);n+=mats.length;}
  /* banderas, barriles, cajas y conos */
  const flags=[];
  cfEdges(m).forEach(({i:ci,d,cx,cz,nx,nz})=>{const c={i:ci};{
    const tx=-nz,tz=nx,base=K*.86-.35,h=H(c.i,d,77),yaw=Math.atan2(-nx,-nz);
    const at=(t,o)=>{const p=[cx+nx*(base+(o||0))+tx*t,cz+nz*(base+(o||0))+tz*t];return CF.orgOn?cfSnapW(p[0],p[1],1.6,3.2):p;};
    if(h<.1){const [x,z]=at(-1.2,.1),g=new THREE.Group(),col=h<.05?trim:neon[0];g.add(cfCyl(.05,.06,4.2,cfM('#2a2f36',{metalness:.6}),0,2.1,0,6));
      const fl=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.1,6,1),new THREE.MeshStandardMaterial({color:col,side:THREE.DoubleSide,roughness:.8,emissive:col,emissiveIntensity:.18}));fl.position.set(.42,3.5,0);fl.rotation.y=Math.PI/2;g.add(fl);
      g.position.set(x,.28,z);g.rotation.y=yaw;CF.root.add(g);flags.push({fl,ph:Math.random()*6});CF.props.push({x,z,parts:[g],flag:fl,kind:'flag'});n++;}
    else if(h<.2){const [x,z]=at(-1.6,.2);for(let i=0;i<3;i++){const bar=cfCyl(.3,.3,.85,cfM(i===1?'#7a2f2a':'#4a5560',{metalness:.4,roughness:.6}),x+(i-1)*.62+tx*0,.7,z+(i-1)*.0,12);bar.position.x=x+tx*(i-1)*.62;bar.position.z=z+tz*(i-1)*.62;CF.root.add(bar);CF.props.push({x:bar.position.x,z:bar.position.z,parts:[bar],kind:'barrel'});}n++;}
    else if(h<.3){const [x,z]=at(1.9,.2),bx=cfBox(.9,.9,.9,cfM('#7a5a34',{roughness:.9}),x,.74,z,1,1);bx.rotation.y=h*20;const b2=cfBox(.7,.7,.7,cfM('#8a6a40',{roughness:.9}),x+.15,1.55,z,1,1);b2.rotation.y=h*33;CF.root.add(bx,b2);CF.props.push({x,z,parts:[bx,b2],kind:'crate'});n++;}
    else if(h<.36){const [x,z]=at(0,-.9);for(let i=0;i<3;i++){const cone=new THREE.Group(),cx=x+tx*(i-1)*1.2,cz=z+tz*(i-1)*1.2,og=cfM('#ff6a10',{roughness:.7}),wh=cfM('#f2f2ee',{roughness:.6});
      cone.add(cfBox(.5,.04,.5,cfM('#1f2328',{roughness:.8}),0,.02,0,1,1),cfCyl(.05,.2,.7,og,0,.39,0,12),cfCyl(.122,.148,.1,wh,0,.4,0,12),cfCyl(.085,.108,.07,wh,0,.55,0,12));cone.position.set(cx,.28,cz);CF.root.add(cone);CF.props.push({x:cx,z:cz,parts:[cone],kind:'cone'});}n++;}
  }});
  CF.flags=flags;return n;
}
{const _w3=cfBuildWorld;cfBuildWorld=function(){const r=_w3.apply(this,arguments);try{cfcCity2();}catch(e){console.warn('city2',e);}return r;};}
{const _a3=cfaStep;cfaStep=function(dt){_a3.apply(this,arguments);if(CF.flags){const t=performance.now()/1000;CF.flags.forEach(f=>{f.fl.rotation.z=Math.sin(t*2.2+f.ph)*.12;f.fl.scale.x=1+Math.sin(t*3+f.ph)*.05;});}};}

/* ====== Marcadores: sin burbujas verdes/rojas; el cartel flotante solo si el lugar está abierto ====== */
function cfcMarkVis(){if(!CF.marks)return;CF.marks.forEach(o=>{if(o.kind!=='poi')return;o.sp.visible=false;o.ring.visible=false;if(o.cell&&o.cell.cfHolo)o.cell.cfHolo.visible=!!o.open;});}
{const _m1=cfBuildMarks;cfBuildMarks=function(){const r=_m1.apply(this,arguments);try{cfRefreshMarks();cfcMarkVis();}catch(e){}return r;};}
{const _m2=cfRefreshMarks;cfRefreshMarks=function(){const r=_m2.apply(this,arguments);try{cfcMarkVis();}catch(e){}return r;};}

/* ====== Aerodeslizadores con modelo real (Meshy CC0) y árboles realistas instanciados ====== */
const _cfaHover0=cfaHover;
cfaHover=function(){
  _cfaHover0.apply(this,arguments);
  try{const P=cfPalOf(OWN(S.loc)||'def');(CFA.hv||[]).forEach((h,i)=>{const t=cfcCarTpl(i%2?'hover2':'hover1');if(!t)return;
    while(h.g.children.length)h.g.remove(h.g.children[0]);
    const c=t.clone(true),bb=new THREE.Box3().setFromObject(c),s=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3()),sc=(4.6+(i%3)*.5)/Math.max(s.x,s.z);
    c.scale.multiplyScalar(sc);c.position.set(-ct.x*sc,-bb.min.y*sc,-ct.z*sc);const inner=new THREE.Group();inner.add(c);inner.rotation.y=s.x>=s.z?Math.PI/2:Math.PI;h.g.add(inner);
    const col=P.neon[i%3],gl=new THREE.Mesh(new THREE.PlaneGeometry(1.0,2.4),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));gl.rotation.x=-Math.PI/2;gl.position.y=-.15;h.g.add(gl);});}catch(e){console.warn('hover',e);}
};

function cfcTreeTpl(f){const C=cfcTreeTpl.c||(cfcTreeTpl.c={});if(C[f])return C[f];const t=cfcCarTpl(f);if(!t)return null;
  const bb=new THREE.Box3().setFromObject(t),s=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3()),k=1/s.y,base=new THREE.Matrix4().makeScale(k,k,k).multiply(new THREE.Matrix4().makeTranslation(-ct.x,-bb.min.y,-ct.z));
  t.updateMatrixWorld(true);const parts=[];t.traverse(o=>{if(o.isMesh)parts.push({geo:o.geometry,mat:o.material,m:new THREE.Matrix4().copy(base).multiply(o.matrixWorld)});});
  return C[f]={parts};}
function cfcTrees(){
  if(!CF.root)return 0;const found=[];
  CF.root.children.slice().forEach(g=>{if(!g.isGroup||g.children.length<2)return;const f=g.children.find(o=>o.isMesh&&o.geometry&&o.geometry.type==='IcosahedronGeometry');if(!f)return;
    found.push({g,x:g.position.x,z:g.position.z,y:CF.orgOn?cfGroundY(g.position.x,g.position.z):g.position.y,H:(f.position.y+f.geometry.parameters.radius*1.2)*1.45});});
  CF.treePts=found.map(t=>[t.x,t.z]);
  if(!found.length)return 0;const tpls=['tree1','tree2'].map(cfcTreeTpl).filter(Boolean);if(!tpls.length)return 0;
  const buckets={};found.forEach((t,i)=>{CF.root.remove(t.g);const v=i%tpls.length,key=v+':'+Math.floor(t.x/70)+':'+Math.floor(t.z/70);(buckets[key]||(buckets[key]={v,list:[]})).list.push(t);});
  const d=new THREE.Object3D(),mt=new THREE.Matrix4();
  for(const k in buckets){const {v,list}=buckets[k];tpls[v].parts.forEach(pt=>{const im=new THREE.InstancedMesh(pt.geo,pt.mat,list.length);
      list.forEach((t,i)=>{d.position.set(t.x,t.y,t.z);d.rotation.set(0,hash2(Math.round(t.x),Math.round(t.z),9)*6.283,0);const sc=t.H*(.85+hash2(Math.round(t.z),Math.round(t.x),4)*.35);d.scale.set(sc,sc,sc);d.updateMatrix();mt.copy(d.matrix).multiply(pt.m);im.setMatrixAt(i,mt);});
      im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.userData.cx=list[0].x;im.userData.cz=list[0].z;(CF.treeIM||(CF.treeIM=[])).push(im);CF.root.add(im);});}
  return found.length;}
{const _w5=cfBuildWorld;cfBuildWorld=function(){const r=_w5.apply(this,arguments);try{cfcTrees();}catch(e){console.warn('trees',e);}return r;};}

{const _a6=cfaStep;cfaStep=function(dt){_a6.apply(this,arguments);if(CF.treeIM){const tk=(cfaStep.k=(cfaStep.k||0)+1)%10;if(!tk)CF.treeIM.forEach(im=>{im.visible=Math.hypot(im.userData.cx-CF.px,im.userData.cz-CF.pz)<(CF.orgOn?((typeof cfmSmall==='function'&&cfmSmall())?95:(im.userData.far?105:150)):230);});}};}


/* ====== Saneado: nada tapa puertas ni puntos de misión, nada dentro de paredes ====== */
function cfcDoors(){const m=CW.m,out=[];m.cells.filter(c=>c.t==='poi'||c.t==='lm').forEach(c=>{try{const dp=CF.orgOn?cfoDoor(c):(()=>{const dn=(m.hexNodes?m.hexNodes.nodes:m.nodes)[c.door].cell,[ax,az]=cfWorld(c),[bx,bz]=cfWorld(dn);return [ax*.34+bx*.66,az*.34+bz*.66];})();out.push({x:dp[0],z:dp[1],r:3.6});out.push({x:dp[0],z:dp[1],r:3.2});}catch(e){}});
  (CF.marks||[]).forEach(o=>{if(o.x!=null)out.push({x:o.x,z:o.z,r:o.kind==='poi'||o.kind==='lm'?3.6:2.4});});return out;}
function cfcBuildingBoxes(){const pr=new Set();CF.props.forEach(p=>p.parts.forEach(o=>pr.add(o)));const bs=[];
  CF.root.children.forEach(o=>{if(!o.isGroup||pr.has(o)||o.isInstancedMesh)return;const b=new THREE.Box3().setFromObject(o),s=b.getSize(new THREE.Vector3());if(s.y>4&&s.x>3.5&&s.z>3.5)bs.push(b.expandByVector(new THREE.Vector3(-.25,0,-.25)));});return bs;}
function cfcSanitize(){
  if(!CF.props||!CF.root)return {door:0,wall:0};const doors=cfcDoors(),bb=cfcBuildingBoxes();let nd=0,nw=0;const keep=[];
  CF.props.forEach(p=>{let bad=null;for(const d of doors){if(Math.hypot(p.x-d.x,p.z-d.z)<d.r){bad='door';break;}}
    if(!bad){const pb=new THREE.Box3();p.parts.forEach(o=>pb.expandByObject(o));pb.min.y=Math.max(pb.min.y,.3);for(const b of bb){if(b.intersectsBox(pb)){bad='wall';break;}}}
    if(!bad){keep.push(p);return;}
    p.parts.forEach(o=>{if(o.parent)o.parent.remove(o);});if(p.bulb){const i=CF.bulbs.indexOf(p.bulb);if(i>=0)CF.bulbs.splice(i,1);}if(p.lamp){const i=CF.lamps.indexOf(p.lamp);if(i>=0)CF.lamps.splice(i,1);}
    if(p.flag&&CF.flags){const i=CF.flags.findIndex(f=>f.fl===p.flag);if(i>=0)CF.flags.splice(i,1);}
    bad==='door'?nd++:nw++;});
  CF.props=keep;CF.sanit=CF.sanit||{door:0,wall:0};CF.sanit.door+=nd;CF.sanit.wall+=nw;return {door:nd,wall:nw};}
{const _w7=cfBuildWorld;cfBuildWorld=function(){const r=_w7.apply(this,arguments);try{cfcSanitize();}catch(e){console.warn('sanit',e);}return r;};}
{const _m7=cfBuildMarks;cfBuildMarks=function(){const r=_m7.apply(this,arguments);try{cfcSanitize();}catch(e){}return r;};}


/* ====== Fachadas de encargo: edificio completo (bloque alto, ventanas, marquesina, escalones, farolas, maceteros) ====== */
function cfcFacadeDeco(g,w,zf,col,e,dw){
  const rnd=(i)=>hash2(i,(e.id||'x').length*7+(e.op||'').length,77),M=(c,o)=>cfM(c,o||{roughness:.8,metalness:.15});
  const bx=(W,H,D,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(W,H,D),m);q.position.set(x,y,z);g.add(q);return q;};
  const tone={hack:'#4a5a70',subasta:'#7a6a52',sabot:'#6e5a58',contra:'#5d6a5a'}[e.op]||'#66707e',dark=M(new THREE.Color(tone).multiplyScalar(.6).getStyle()),wall=M(tone);
  const W=w+26,H=15;
  /* bloque alto que enmarca la entrada */
  bx(W,H-6,.5,0,6+(H-6)/2,zf-.02,wall);
  bx(10,6,.5,-(w/2+5),3,zf-.02,wall);bx(10,6,.5,w/2+5,3,zf-.02,wall);
  [-1,1].forEach(sd=>{for(let k=0;k<3;k++){const x=sd*(w/2+2.5+k*3.6);bx(.45,H,.8,x,H/2,zf+.2,dark);}});
  /* cornisa y antepecho */
  bx(W+1,.5,1.1,0,H+.25,zf+.25,dark);bx(W,.35,.5,0,H-1,zf+.35,dark);
  /* bandas horizontales */
  for(const y of [6.3,10.5])bx(W,.18,.35,0,y,zf+.3,dark);
  /* ventanas: filas con luz variable */
  const glassOff=new THREE.MeshStandardMaterial({color:'#1b2633',roughness:.2,metalness:.7}),glassOn=new THREE.MeshBasicMaterial({color:'#ffd9a0'}),glassCy=new THREE.MeshBasicMaterial({color:'#8fe6ff'});
  let n=0;
  for(const [y,hh] of [[8.3,1.9],[12.3,1.9]])for(let x=-W/2+2.6;x<W/2-1;x+=3.6){if(Math.abs(x)<2.2&&y<9)continue;
    const r=rnd(n++),m=r<.4?glassOn:r<.55?glassCy:glassOff;bx(2.2,hh,.1,x,y,zf+.32,m);bx(2.4,.12,.25,x,y-hh/2-.06,zf+.4,dark);}
  for(const sd of [-1,1])for(let k=0;k<3;k++){const x=sd*(w/2+3.2+k*3.4),r=rnd(100+k+sd*9);bx(2.0,2.2,.1,x,3.1,zf+.32,r<.5?glassOn:glassOff);}
  /* marquesina sobre la puerta con luz */
  bx(dw+3.4,.15,1.8,0,3.5,zf+.9,dark);bx(dw+3.4,.12,.1,0,3.42,zf+1.8,new THREE.MeshBasicMaterial({color:col}));
  [-1,1].forEach(sd=>bx(.14,3.5,.14,sd*(dw/2+1.55),1.75,zf+1.7,dark));
  const spot=new THREE.PointLight(col,1.3,14);spot.position.set(0,3.2,zf+2);g.add(spot);
  /* escalones y felpudo */
  bx(dw+2.4,.14,1.6,0,.07,zf+1.4,M('#9aa1aa',{roughness:.9}));bx(dw+1.6,.28,.9,0,.14,zf+.85,M('#8d949e',{roughness:.9}));
  /* farolas laterales a la entrada, maceteros, bolardos y banco */
  [-1,1].forEach(sd=>{const x=sd*(dw/2+5.2),z=zf+3.2;
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,4.6,8),M('#2a2f36',{metalness:.6}));pole.position.set(x,2.3,z);g.add(pole);
    const arm=bx(.9,.08,.08,x-sd*.4,4.6,z,M('#2a2f36',{metalness:.6}));const bulb=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),new THREE.MeshBasicMaterial({color:'#ffe3a0'}));bulb.position.set(x-sd*.8,4.5,z);g.add(bulb);
    const pl=new THREE.PointLight('#ffd9a0',.9,12);pl.position.set(x-sd*.8,4.3,z);g.add(pl);
    const pot=new THREE.Mesh(new THREE.CylinderGeometry(.5,.4,.7,10),M('#51473e',{roughness:.9}));pot.position.set(sd*(dw/2+1.9),.35,zf+1.6);g.add(pot);
    const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.55,1),M('#2f5a34',{roughness:1}));bush.position.set(sd*(dw/2+1.9),1.0,zf+1.6);g.add(bush);
    for(let i=0;i<3;i++)bx(.22,.9,.22,sd*(dw/2+7+i*1.6),.45,zf+3.8,M('#d6a82a',{roughness:.6}));});
  bx(2.2,.1,.6,-(dw/2+9),.5,zf+.9,M('#6a4a2c',{roughness:.9}));bx(2.2,.5,.1,-(dw/2+9),.8,zf+.65,M('#6a4a2c',{roughness:.9}));
  bx(.1,.5,.5,-(dw/2+8.0),.25,zf+.9,dark);bx(.1,.5,.5,-(dw/2+10.0),.25,zf+.9,dark);
  /* antena/aire acondicionado en el borde del tejado */
  for(let i=0;i<4;i++){const x=-W/2+4+i*(W/4.2);bx(1.6,.9,1.2,x,H+.9,zf-.2,M('#7d8791',{metalness:.5}));}
  /* edificios vecinos como siluetas para cerrar el horizonte */
  for(const sd of [-1,1])for(let k=0;k<3;k++){const bw=10+rnd(40+k+sd)*8,bh=20+rnd(50+k+sd*3)*26,x=sd*(W/2+bw/2+k*14+2);
    const q=bx(bw,bh,12,x,bh/2,zf-3,M(['#394250','#43394a','#33414a'][k%3],{roughness:.9}));
    for(let r=0;r<Math.floor(bh/3.2);r++)for(let c=0;c<Math.floor(bw/3);c++){if(rnd(r*31+c+k*7+sd)<.35)bx(1.3,1.5,.05,x-bw/2+1.6+c*3,2.4+r*3.2,zf+3.04,glassOn);}}
}


/* ====== Callejón: un pasaje estrecho entre dos muros de ladrillo, no un edificio ====== */
function cfcBrickTex(){if(CF.brickT)return CF.brickT;
  const t=br3Tex(256,256,(g,W,H)=>{g.fillStyle='#4a2f27';g.fillRect(0,0,W,H);const bh=16,bw=40;for(let y=0;y<H/bh;y++)for(let x=-1;x<W/bw+1;x++){const o=(y%2)*bw/2,r=hash2(x+9,y+3,5),l=26+r*14;g.fillStyle=`hsl(${12+r*10},${38+r*14}%,${l}%)`;g.fillRect(x*bw+o+1,y*bh+1,bw-2,bh-2);}
    g.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<40;i++)g.fillRect(Math.random()*W,Math.random()*H,10+Math.random()*30,3+Math.random()*12);});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;CF.brickT=t;return t;}
function cfcAlley(c){
  if(!c.cfDoor||!c.cfDoor.parent)return;const grp=c.cfDoor.parent;
  if(grp.children[0]&&grp.children[0].isGroup)grp.children[0].visible=false;c.cfDoor.visible=false;
  const al=new THREE.Group();grp.add(al);const H=(a,b,k)=>hash2(a,b,k);
  const tex=cfcBrickTex(),brick=(rx,ry)=>{const t=tex.clone();t.needsUpdate=true;t.repeat.set(rx,ry);t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshStandardMaterial({map:t,roughness:.95,color:'#8f8680'});};
  const bx=(W,Hh,D,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(W,Hh,D),m);q.position.set(x,y,z);al.add(q);return q;};
  const hh=17+H(c.i,1,2)*7,pw=3.2,dark=cfM('#1a1c20',{roughness:.8,metalness:.4});
  /* muros laterales (altos), muro del fondo y suelo mojado */
  bx(3.1,hh,8.6,-(pw/2+1.55),hh/2,-.8,brick(2,hh/1.54));bx(3.1,hh,8.6,pw/2+1.55,hh/2,-.8,brick(2,hh/1.54));
  bx(pw,hh*.8,.4,0,hh*.4,-5.0,brick(2,hh*.8/1.54));
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(pw,8.5),new THREE.MeshStandardMaterial({color:'#1b1d22',roughness:.25,metalness:.5}));fl.rotation.x=-Math.PI/2;fl.position.set(0,.03,-.8);al.add(fl);
  /* contenedor, bolsas, cajas */
  bx(1.5,1.1,.8,-.75,.55,.4,cfM('#2f5a3a',{roughness:.7,metalness:.3}));bx(1.6,.1,.9,-.75,1.15,.4,cfM('#244a30'));
  for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.SphereGeometry(.3+H(c.i,i,3)*.14,8,6),cfM(['#15171a','#22262b','#2b3a2b'][i%3],{roughness:.6}));b.position.set(.7+H(c.i,i,4)*.6,.28,1.4+H(c.i,i,5)*1.6);b.scale.y=.8;al.add(b);}
  bx(.8,.7,.8,1.0,.35,-2.4,cfM('#7a5a36'));bx(.7,.6,.7,.95,1.0,-2.45,cfM('#6a4c2c'));bx(.7,.6,.7,-.9,.3,-3.6,cfM('#7a5a36'));
  /* tuberías y escalera de incendios en el muro izquierdo */
  for(const z of [1.4,-.2]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,hh*.9,8),dark);p.position.set(-pw/2+.1,hh*.45,z);al.add(p);}
  for(let k=0;k<4;k++){const y=4.4+k*3.8;bx(1.1,.08,2.8,-pw/2+.55,y,-2.0,dark);bx(1.1,.7,.05,-pw/2+.55,y+.4,-.6,dark);bx(.07,3.6,.07,-pw/2+1.05,y-1.9,-3.3,dark);
    const lad=bx(.5,3.9,.04,-pw/2+.6,y-1.85+(k%2?0:0),-.6,dark);lad.rotation.x=.0;}
  /* ventanas oscuras con alguna luz */
  for(let r=0;r<4;r++){const y=3.2+r*3.8,lit=H(c.i,r,8)<.4;bx(.05,1.5,.9,pw/2-.02,y+1,.2,lit?new THREE.MeshBasicMaterial({color:'#ffd18a'}):cfM('#0f1216',{roughness:.2,metalness:.6}));}
  /* cartel de neón del mercado negro y bombilla colgante con luz */
  const col=(cfPalOf(CW.code||'')||{}).neon&&cfPalOf(CW.code||'').neon[0]||'#ff3d8b';
  const nz=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.55),new THREE.MeshBasicMaterial({map:cfLabelTex('MERCADO','🕶️',col),transparent:true,side:THREE.DoubleSide}));nz.position.set(pw/2-.04,4.4,-1.2);nz.rotation.y=-Math.PI/2;al.add(nz);
  const bu=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),new THREE.MeshBasicMaterial({color:'#ffd9a0'}));bu.position.set(0,3.8,-1.8);al.add(bu);bx(.02,2,.02,0,4.8,-1.8,dark);
  const pl=new THREE.PointLight('#ffb870',1.4,10);pl.position.set(0,3.6,-1.8);al.add(pl);const pl2=new THREE.PointLight(col,.8,9);pl2.position.set(pw/2-.8,4.2,-1.2);al.add(pl2);
  /* arco de entrada oscuro + vapor */
  const stm=new THREE.Mesh(new THREE.PlaneGeometry(1.8,2.4),new THREE.MeshBasicMaterial({color:'#9aa4b0',transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}));stm.position.set(-.4,1.3,-3.0);al.add(stm);c.cfSteam=stm;
  CF.props.push({x:0,z:0,parts:[],kind:'alley'});
}
{const _wA=cfBuildWorld;cfBuildWorld=function(){const r=_wA.apply(this,arguments);try{CW.m.cells.filter(c=>c.t==='poi'&&c.id==='callejon').forEach(cfcAlley);cfcSanitize();}catch(e){console.warn('alley',e);}return r;};}


/* ====== Escenas de encargo 100 % en 3D: panel superpuesto con teclas, sin clics; salto con espacio ====== */
{const _p=es3Panel;es3Panel=function(h){_p.apply(this,arguments);const p=esEl('es3p');if(!p)return;
  const bs=[...p.querySelectorAll('button')];let n=0;
  /* Enter = botón principal; Q/Retroceso = «Volver»/«Cancelar»; opciones numeradas 1-9 (tienen prioridad sobre los chips del mundo) */
  const hb=bs.some(b=>/back$|cancel|close$|quit$/i.test(b.dataset.act||'')),fq={d:0};
  bs.forEach(b=>{if(b.querySelector('kbd'))return;const pri=b.classList.contains('pri'),bk=hb?/back$|cancel|close$|quit$/i.test(b.dataset.act||''):(!pri&&!fq.d++);let k;
    if(pri)k='Enter';else if(bk)k='Q';else k=String(++n);b.dataset.key=pri?'Enter':bk?'q':String(n);b.insertAdjacentHTML('afterbegin','<kbd>'+k+'</kbd>');});
  const sel=p.querySelector('select[data-act="esact"]');if(sel){const l=sel.closest('label');if(l)l.insertAdjacentHTML('afterbegin','<kbd>Tab</kbd>');}
  if(sel||bs.length)p.insertAdjacentHTML('beforeend','<div class="kh">'+TX('WASD moverte · Espacio saltar · F caminar/ratón','WASD move · Space jump · F walk/mouse','WASD bewegen · Leertaste springen · F gehen/Maus')+'</div>');};}
{const _c=es3Chips;es3Chips=function(){_c.apply(this,arguments);const b=esEl('es3bar');if(!b)return;[...b.querySelectorAll('button')].forEach((x,i)=>{x.insertAdjacentHTML('afterbegin','<kbd>'+(i+1)+'</kbd>');});};}
{const _k=es3Key;es3Key=function(e,down){
  if(ES.on&&ES.cv&&down&&!(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))){
    if(e.key===' '&&ES.walk&&!ES.nojump&&!ES.go&&(!MGX||MGX.fps||MGX.look)){e.preventDefault();if(!(ES.jy>(ES.fl||0)+.002)){ES.jv=4.6;ES.jy=(ES.fl||0)+.001;ES.jt=performance.now();}return;}
    if(e.key==='Enter'){const g=document.querySelector('#es3mg.on button[data-k="go"]');if(g){e.preventDefault();g.click();return;}}
    if(!MGX&&!ES.go){const p=esEl('es3p');
      if(p){
        if(e.key==='Enter'){const b=p.querySelector('button.pri');if(b){e.preventDefault();b.click();return;}}
        if(e.key==='q'||e.key==='Q'||e.key==='Backspace'){const b=p.querySelector('button[data-key="q"]');if(b){e.preventDefault();b.click();return;}}
        if(e.key==='Tab'){const sel=p.querySelector('select[data-act="esact"]');if(sel&&sel.options.length>1){e.preventDefault();sel.selectedIndex=(sel.selectedIndex+1)%sel.options.length;sel.dispatchEvent(new Event('change',{bubbles:true}));return;}}}
      if(/^[1-9]$/.test(e.key)&&p){const b=p.querySelector('button[data-key="'+e.key+'"]:not([disabled])');if(b){e.preventDefault();b.click();return;}if(p.querySelector('button[data-key="'+e.key+'"]')){e.preventDefault();return;}}
      if(/^[1-9]$/.test(e.key)){const bar=esEl('es3bar'),ch=bar&&bar.querySelectorAll('button');if(ch&&ch[+e.key-1]){e.preventDefault();ch[+e.key-1].click();return;}}
    }}
  return _k.apply(this,arguments);};}
/* salto, obstáculos bajos (<0,9 m) que se saltan o se trepan, en la ciudad */
function cfcObst(){CF.obs=[];if(!CF.props||!CF.root)return;CF.root.updateMatrixWorld(true);
  CF.props.forEach(p=>{if(!p.parts.length)return;const b=new THREE.Box3();p.parts.forEach(o=>b.expandByObject(o));if(!isFinite(b.min.x)||b.min.y>.6||b.max.y<.3)return;
    const w=b.max.x-b.min.x,d=b.max.z-b.min.z;if(w>6||d>6)return;CF.obs.push({x0:b.min.x-.22,x1:b.max.x+.22,z0:b.min.z-.22,z1:b.max.z+.22,h:b.max.y});});}
function cfcFloor(){let f=0;if(!CF.obs)return 0;for(const o of CF.obs){if(o.h>.92)continue;if(CF.px>o.x0+.2&&CF.px<o.x1-.2&&CF.pz>o.z0+.2&&CF.pz<o.z1-.2&&o.h>f)f=o.h;}return f;}
{const _of=cfOKFoot;cfOKFoot=function(x,z){if(!_of(x,z))return false;if(CF.treePts)for(const t of CF.treePts)if(Math.abs(x-t[0])<.55&&Math.abs(z-t[1])<.55&&Math.hypot(x-t[0],z-t[1])<.55)return false;if(CF.obs){const jy=CF.jy||0;for(const o of CF.obs){if(x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1){if(o.h>.92||jy<o.h-.38)return false;}}}return true;};}
{const _sa=cfcSanitize;cfcSanitize=function(){const r=_sa.apply(this,arguments);try{cfcObst();}catch(e){}return r;};}
{const _kd=cfKd;cfKd=function(e){if(CF.on&&e.key===' '&&!CF.menu&&!CF.car&&!(typeof cfBusy==='function'&&cfBusy())){const t=e.target;if(!(t&&/INPUT|SELECT|TEXTAREA|BUTTON/.test(t.tagName))){e.preventDefault();if(!(CF.jy>(CF.fl||0)+.002)){CF.jv=5.2;CF.jy=(CF.fl||0)+.001;}return;}}return _kd.apply(this,arguments);};}
{const _st=cfStep;cfStep=function(dt){const d=Math.min(.05,dt),F=cfcFloor();CF.fl=F;CF.jy=CF.jy||0;if(CF.jy<F)CF.jy=F;if(CF.jy>F+.001||CF.jv>0){CF.jv=(CF.jv||0)-14*d;CF.jy=Math.max(F,CF.jy+CF.jv*d);if(CF.jy===F)CF.jv=0;}CF.jc=(CF.jc||0)+(CF.jy-(CF.jc||0))*.4;
  const r=_st.apply(this,arguments);if(CF.jc>0&&CF.cam&&!CF.car)CF.cam.position.y+=CF.jc;return r;};}


/* ====== Minijuegos de panel sin ratón: números, flechas/Tab para moverse, Enter/Espacio para activar ====== */
function cfcDomMg(){return !MGX||!(MGX.fps||MGX.look||MGX.drive);}
function cfcMgItems(){const h=mgHost();if(!h||!h.classList.contains('on'))return [];return [...h.querySelectorAll('button:not([disabled]),input[type=range]')].filter(b=>b.offsetParent!==null&&b.dataset.k!=='go');}
function cfcMgMark(){const h=mgHost();if(!h)return;let n=0;h.querySelectorAll('button').forEach(b=>{if(b.disabled||b.offsetParent===null||b.dataset.k==='go'){b.removeAttribute('data-kn');return;}n++;if(n<=9)b.setAttribute('data-kn',n);else b.removeAttribute('data-kn');});}
{const _o=es3Open;es3Open=function(){const r=_o.apply(this,arguments);try{const h=mgHost();if(h&&!h.__kobs){h.__kobs=new MutationObserver(()=>{if(h.classList.contains('on')&&cfcDomMg())cfcMgMark();});h.__kobs.observe(h,{childList:true,subtree:true});}}catch(e){}return r;};}
{const _k2=es3Key;es3Key=function(e,down){
  if(ES.on&&down&&cfcDomMg()){const h=mgHost();if(h&&h.classList.contains('on')&&!(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='range')){
    const it=cfcMgItems();if(it.length){
      const cur=it.findIndex(b=>b.classList.contains('kf')),mv=d=>{if(cur>=0)it[cur].classList.remove('kf');const n=(cur<0?(d>0?0:it.length-1):(cur+d+it.length)%it.length);it[n].classList.add('kf');it[n].scrollIntoView&&it[n].scrollIntoView({block:'nearest'});};
      const rg=cur>=0&&it[cur].type==='range'?it[cur]:null;
      if(rg&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();rg.value=Math.max(0,Math.min(100,+rg.value+(e.key==='ArrowRight'?4:-4)));rg.dispatchEvent(new Event('input',{bubbles:true}));return;}
      if(e.key==='Tab'){e.preventDefault();mv(e.shiftKey?-1:1);return;}
      if(e.key==='ArrowDown'||e.key==='ArrowRight'||e.key==='s'||e.key==='d'){e.preventDefault();mv(1);return;}
      if(e.key==='ArrowUp'||e.key==='ArrowLeft'||e.key==='w'||e.key==='a'){e.preventDefault();mv(-1);return;}
      if(e.key==='Enter'||e.key===' '){const t=cur>=0?it[cur]:(it.find(b=>b.classList.contains('pri'))||(it.length===1?it[0]:null));if(t&&t.tagName==='BUTTON'){e.preventDefault();t.click();return;}}
      if(/^[1-9]$/.test(e.key)){const b=h.querySelector('button[data-kn="'+e.key+'"]');if(b){e.preventDefault();b.click();return;}}
    }}}
  return _k2.apply(this,arguments);};}

/* ====== Iconos de encargo/contrato: flotan sobre la cabeza del PNJ y solo se ven al acercarse ====== */
function cfcNpcIcons(){
  if(!CF.marks)return;const t=performance.now()/1000;
  CF.marks.forEach(o=>{
    if(!o.sp||!(o.kind==='job'||o.kind==='enc'||o.kind==='esite'))return;
    const d=Math.hypot(o.x-CF.px,o.z-CF.pz),npc=o.kind!=='esite',near=npc?9:34,far=npc?16:60,a=d<=near?1:d>=far?0:1-(d-near)/(far-near);
    const m=o.sp.material;m.depthTest=true;m.depthWrite=false;m.opacity=a;o.sp.visible=a>.02;
    if(npc){o.sp.position.set(o.guy?o.guy.position.x:o.x,2.5+Math.sin(t*2+o.x)*.07,o.guy?o.guy.position.z:o.z);const s=.62+Math.min(.5,d/40*.5);o.sp.scale.set(s,s,1);o.ring.visible=false;}
    else o.ring.visible=a>.02;
  });
}
{const _cs=cfStep;cfStep=function(dt){const r=_cs.apply(this,arguments);try{cfcNpcIcons();}catch(e){}return r;};}

/* Puerta de edificio con marco, hojas con paneles, tiradores y luz de color; se apoya sobre la fachada real (rayo contra el modelo) y queda empotrada */
function cfDoorMesh(col,bld,grp,seed){
  let zf=3.5;try{if(bld){grp.updateMatrixWorld(true);const o=new THREE.Vector3(0,1.8,10),d=new THREE.Vector3(0,0,-1);o.applyMatrix4(grp.matrixWorld);d.transformDirection(grp.matrixWorld);
    const rc=new THREE.Raycaster(o,d,0,12),hits=rc.intersectObject(bld,true).filter(h=>h.object.isMesh&&!h.object.material.transparent);if(hits.length){const lp=grp.worldToLocal(hits[0].point.clone());if(lp.z>1&&lp.z<9.5)zf=lp.z;}}}catch(e){}
  const g=new THREE.Group(),metal=hash2(seed,8,3)<.4,leaf=metal?cfM('#3b434d',{roughness:.5,metalness:.6}):cfM('#5b3b24',{roughness:.85}),pan=metal?cfM('#2c333b',{roughness:.6,metalness:.5}):cfM('#4a2f1c',{roughness:.9}),fr=cfM('#25282d',{roughness:.7,metalness:.4}),brass=cfM('#c9a24a',{roughness:.35,metalness:.8});
  const bx=(w,h,d,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);g.add(q);return q;};
  bx(2.7,3.4,.2,0,1.7,-.12,cfM('#0d0b09',{roughness:1}));                       /* hueco oscuro empotrado */
  bx(.26,3.75,.5,-1.4,1.87,.05,fr);bx(.26,3.75,.5,1.4,1.87,.05,fr);bx(3.06,.36,.58,0,3.72,.07,fr);   /* marco y dintel */
  g.userData.strip=bx(2.4,.07,.1,0,3.5,.28,new THREE.MeshBasicMaterial({color:col}));            /* friso luminoso del color del local */
  [-1,1].forEach(sd=>{bx(1.1,3.3,.1,sd*.57,1.65,.02,leaf);
    for(let r=0;r<2;r++)for(let c=0;c<1;c++)bx(.8,1.2,.04,sd*.57,.95+r*1.5,.09,pan);
    bx(.07,.34,.09,sd*.15,1.65,.14,brass);});
  bx(.04,3.3,.12,0,1.65,.07,cfM('#050505'));                                    /* junta entre hojas */
  bx(3.0,.14,.9,0,.07,.5,cfM('#8d949e',{roughness:.9}));                        /* escalón */
  g.position.set(0,.0,zf+.02);return g;}
