/* ================= campaña planetaria sobre un planeta (globo 3D) =================
   Solo es una vista: las regiones (territorios de colores sobre el globo) pintan los mismos nodos de la campaña, y tocar una región
   selecciona su nodo. Las reglas no cambian. Sin WebGL (o con "Mapa plano") se sigue usando el mapa de nodos de siempre. */
const PG={ok:null,cid:null,sel:null,sig:'',goal:null,raf:0,drag:null,zoom:3.45};
const plg2d=()=>{try{return localStorage.getItem('bt_planet2d')==='1';}catch(e){return false;}};
const PGB={   // océano profundo, océano somero, litoral, llanura, altura, cumbre, hielo polar (0 = sin casquetes)
  tem:{o:'#1b4a78',s:'#2f78a0',sh:'#b9b07a',lo:'#4f7a46',hi:'#6a7a52',pk:'#8a8478',ice:1,atm:'#7fb4ff'},
  des:{o:'#256a80',s:'#3c9bb0',sh:'#e0cf95',lo:'#cfae6a',hi:'#a77c4a',pk:'#7f5d41',ice:0,atm:'#ffcf94'},
  arc:{o:'#2f5f88',s:'#6aa0c4',sh:'#d9e6ea',lo:'#cfdde3',hi:'#9fb8b0',pk:'#f2f7f9',ice:1,atm:'#bfe4ff'},
  vol:{o:'#20232d',s:'#3a3f4d',sh:'#3a302b',lo:'#4a3f38',hi:'#5a3a2c',pk:'#a8431f',ice:0,atm:'#ff9a6a'},
  pan:{o:'#24493f',s:'#3f7d6a',sh:'#76805a',lo:'#4e5f3a',hi:'#3f5a35',pk:'#5b5a46',ice:0,atm:'#9fe0b0'},
  alt:{o:'#235685',s:'#3d86b0',sh:'#b3b283',lo:'#4f7a46',hi:'#6a7a52',pk:'#b5bbc2',ice:1,atm:'#8fc2ff'}
};
const plgHex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const plgNodeDir=n=>{const lon=(n.x-50)*1.7*Math.PI/180,lat=(32-n.y)*1.6*Math.PI/180;return [Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon)];};
function plgHash(x,y,z,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
function plgNoise(x,y,z,s){
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz),H=plgHash,l=(a,b,t)=>a+(b-a)*t;
  return l(l(l(H(ix,iy,iz,s),H(ix+1,iy,iz,s),u),l(H(ix,iy+1,iz,s),H(ix+1,iy+1,iz,s),u),v),l(l(H(ix,iy,iz+1,s),H(ix+1,iy,iz+1,s),u),l(H(ix,iy+1,iz+1,s),H(ix+1,iy+1,iz+1,s),u),v),w);
}
function plgInit(){
  if(PG.ok===false||typeof THREE==='undefined')return false;
  if(PG.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true,alpha:true});if(!r.getContext())throw 0;
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    const cv=r.domElement;cv.setAttribute('aria-label','Planeta en 3D');cv.style.cssText='width:100%;height:100%;display:block;cursor:grab;touch-action:none';
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.1,50),grp=new THREE.Group();
    sc.add(new THREE.AmbientLight(0xffffff,.55));const dl=new THREE.DirectionalLight(0xfff4e2,1.35);dl.position.set(-2.2,2.4,3.2);sc.add(dl);sc.add(grp);
    GFX3.tone(r,1);Object.assign(PG,{r,cv,sc,cam,grp,ray:new THREE.Raycaster(),ok:true});plgBind(cv);return true;
  }catch(e){PG.ok=false;PG.r=null;return false;}
}
function plgBind(cv){
  cv.addEventListener('pointerdown',e=>{PG.drag={x:e.clientX,y:e.clientY,mv:0,id:e.pointerId};PG.goal=null;try{cv.setPointerCapture(e.pointerId);}catch(_){}cv.style.cursor='grabbing';});
  cv.addEventListener('pointermove',e=>{const d=PG.drag;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;d.mv+=Math.abs(dx)+Math.abs(dy);
    const k=.0055*PG.zoom/3,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(dy*k,dx*k,0,'XYZ'));PG.grp.quaternion.premultiply(q);});
  const up=e=>{const d=PG.drag;PG.drag=null;cv.style.cursor='grab';if(d&&d.mv<6&&e.type==='pointerup')plgPick(e);};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();PG.zoom=clamp(PG.zoom*(1+Math.sign(e.deltaY)*.08),2.3,5.6);},{passive:false});
}
function plgPick(e){
  const P=S&&S.plan;if(!P||!PG.mesh)return;const rc=PG.cv.getBoundingClientRect();
  PG.ray.setFromCamera(new THREE.Vector2((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height*2-1)),PG.cam);
  const h=PG.ray.intersectObject(PG.mesh)[0];if(!h)return;
  const p=PG.grp.worldToLocal(h.point.clone()).normalize();let best=-2,bi=-1;
  PG.dirs.forEach((d,i)=>{const dd=d[0]*p.x+d[1]*p.y+d[2]*p.z;if(dd>best){best=dd;bi=i;}});
  if(bi>=0&&best>Math.cos(.62))ACT.plsel({id:String(bi)});
}
/* planeta: terreno, regiones y nubes se generan una vez por campaña (a partir del contrato) */
function plgBuild(P){
  if(PG.cid===P.cid&&PG.mesh)return;
  if(PG.mesh){PG.grp.clear();[PG.tex,PG.bump,PG.cloudTex].forEach(t=>t&&t.dispose());}
  const c=S.contracts.find(x=>x.id===P.cid)||{sys:S.loc},sk=BIOFIX[c.sys]||['tem','des','arc','vol','pan','alt'][hashS(String(c.sys||'x'))%6],B=PGB[sk]||PGB.tem;
  const seed=(hashS(String(P.cid)+'g')&0xffff)+1,W=1024,H=512,NN=W*H,nodes=P.nodes,dirs=nodes.map(plgNodeDir),NC=dirs.length;
  const br=new Uint8Array(NN),bg=new Uint8Array(NN),bb=new Uint8Array(NN),land=new Uint8Array(NN),reg=new Uint8Array(NN),gap=new Float32Array(NN),bump=new Uint8Array(NN);
  const cO=plgHex(B.o),cS=plgHex(B.s),cSh=plgHex(B.sh),cL=plgHex(B.lo),cH=plgHex(B.hi),cP=plgHex(B.pk),SEA=.5,CAP=Math.cos(.6),mix=(a,b,t)=>a+(b-a)*t;
  for(let y=0;y<H;y++){
    const phi=(.5-(y+.5)/H)*Math.PI,cp=Math.cos(phi),sp=Math.sin(phi);
    for(let x=0;x<W;x++){
      const lam=2*Math.PI*((x+.5)/W)-Math.PI/2,dx=cp*Math.sin(lam),dy=sp,dz=cp*Math.cos(lam),i=y*W+x;
      /* relieve: ruido fractal + elevación extra alrededor de cada nodo (así los nodos caen sobre tierra) */
      let f=0,a=.5,fr=1.9;for(let o=0;o<4;o++){f+=a*plgNoise(dx*fr+7,dy*fr+3,dz*fr+11,seed+o);a*=.5;fr*=2.1;}
      let bn=0;for(let k=0;k<NC;k++){const d=dirs[k],dd=dx*d[0]+dy*d[1]+dz*d[2];if(dd>.8)bn+=Math.exp(-(1-dd)*26);}
      const e=f/.9375*.9+Math.min(bn,1)*.34;
      /* regiones: Voronoi esférico con el borde deformado por ruido */
      const wx=dx+(plgNoise(dx*4+1,dy*4,dz*4,seed+9)-.5)*.2,wy=dy+(plgNoise(dx*4,dy*4+5,dz*4,seed+10)-.5)*.2,wz=dz+(plgNoise(dx*4,dy*4,dz*4+9,seed+11)-.5)*.2,wl=Math.hypot(wx,wy,wz);
      let b1=-2,b2=-2,i1=255;for(let k=0;k<NC;k++){const d=dirs[k],dd=(wx*d[0]+wy*d[1]+wz*d[2])/wl;if(dd>b1){b2=b1;b1=dd;i1=k;}else if(dd>b2)b2=dd;}
      if(b1<CAP){reg[i]=255;gap[i]=9;}else{reg[i]=i1;gap[i]=Math.min(b1-b2,(b1-CAP)*.9);}
      let r,g,b,ld=0;
      if(e<SEA){const t=clamp((SEA-e)/.28,0,1);r=mix(cS[0],cO[0],t);g=mix(cS[1],cO[1],t);b=mix(cS[2],cO[2],t);bump[i]=0;}
      else{ld=1;const t=clamp((e-SEA)/.34,0,1);
        if(e<SEA+.018){r=cSh[0];g=cSh[1];b=cSh[2];}
        else if(t<.55){const u=t/.55;r=mix(cL[0],cH[0],u);g=mix(cL[1],cH[1],u);b=mix(cL[2],cH[2],u);}
        else{const u=(t-.55)/.45;r=mix(cH[0],cP[0],u);g=mix(cH[1],cP[1],u);b=mix(cH[2],cP[2],u);}
        const sh=.9+.2*plgNoise(dx*22,dy*22,dz*22,seed+5);r*=sh;g*=sh;b*=sh;bump[i]=clamp((e-SEA)*420,0,255);}
      if(B.ice&&Math.abs(phi)>1.18+(plgNoise(dx*5,dy*5,dz*5,seed+6)-.5)*.3){const t=clamp((Math.abs(phi)-1.18)*8,0,1);r=mix(r,238,t);g=mix(g,244,t);b=mix(b,248,t);}
      br[i]=r;bg[i]=g;bb[i]=b;land[i]=ld;
    }
  }
  /* nubes */
  const cc=document.createElement('canvas');cc.width=512;cc.height=256;const cx=cc.getContext('2d'),ci=cx.createImageData(512,256);
  for(let y=0;y<256;y++){const phi=(.5-(y+.5)/256)*Math.PI,cp=Math.cos(phi),sp=Math.sin(phi);for(let x=0;x<512;x++){const lam=2*Math.PI*((x+.5)/512)-Math.PI/2,dx=cp*Math.sin(lam),dz=cp*Math.cos(lam);
    const n=plgNoise(dx*2.6+31,sp*2.6,dz*2.6,seed+20)*.6+plgNoise(dx*6+5,sp*6,dz*6,seed+21)*.4,k=(y*512+x)*4;ci.data[k]=ci.data[k+1]=ci.data[k+2]=255;ci.data[k+3]=clamp((n-.52)*520,0,200);}}
  cx.putImageData(ci,0,0);
  const tc=document.createElement('canvas');tc.width=W;tc.height=H;const tx=tc.getContext('2d'),img=tx.createImageData(W,H);
  const bc=document.createElement('canvas');bc.width=W;bc.height=H;const bxx=bc.getContext('2d'),bi=bxx.createImageData(W,H);
  for(let i=0;i<NN;i++){bi.data[i*4]=bi.data[i*4+1]=bi.data[i*4+2]=bump[i];bi.data[i*4+3]=255;}bxx.putImageData(bi,0,0);
  const srgb=t=>{if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  const tex=srgb(new THREE.CanvasTexture(tc)),bumpT=(t=>{t.encoding=THREE.LinearEncoding;return t;})(new THREE.CanvasTexture(bc)),cloudT=srgb(new THREE.CanvasTexture(cc));
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.MeshStandardMaterial({map:tex,bumpMap:bumpT,bumpScale:.35,roughness:.92,metalness:0}));
  const clouds=new THREE.Mesh(new THREE.SphereGeometry(1.018,64,48),new THREE.MeshStandardMaterial({map:cloudT,transparent:true,depthWrite:false,roughness:1,opacity:.5}));
  const atm=new THREE.Mesh(new THREE.SphereGeometry(1.09,64,48),new THREE.ShaderMaterial({transparent:true,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(B.atm)}},
    vertexShader:'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 c;varying vec3 n;void main(){float i=pow(max(0.,.74-n.z),2.4);gl_FragColor=vec4(c*i*1.6,i);}'}));
  /* arcos de las rutas y marcadores */
  const lineM=new THREE.LineBasicMaterial({color:0xd8dee8,transparent:true,opacity:.5}),slerp=(a,b,t)=>{const o=Math.acos(clamp(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1)),s=Math.sin(o)||1,A=Math.sin((1-t)*o)/s,Bq=Math.sin(t*o)/s;return [a[0]*A+b[0]*Bq,a[1]*A+b[1]*Bq,a[2]*A+b[2]*Bq];};
  const pins=new THREE.Group(),labels=[],stemG=new THREE.CylinderGeometry(.004,.004,1,6),headG=new THREE.SphereGeometry(1,16,12);
  nodes.forEach((n,i)=>{
    for(const a of n.adj)if(a>i){const pts=[];for(let k=0;k<=18;k++){const p=slerp(dirs[i],dirs[a],k/18),l=Math.hypot(p[0],p[1],p[2]);pts.push(new THREE.Vector3(p[0]/l*1.006,p[1]/l*1.006,p[2]/l*1.006));}pins.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),lineM));}
    const d=new THREE.Vector3(...dirs[i]),m=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x222222,roughness:.5}),
      stem=new THREE.Mesh(stemG,new THREE.MeshStandardMaterial({color:0x20262e,roughness:.7})),head=new THREE.Mesh(headG,m),h=n.t==='cap'?.034:.026;
    stem.scale.set(1,.05,1);stem.position.copy(d).multiplyScalar(1.025);stem.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d);
    head.scale.setScalar(h);head.position.copy(d).multiplyScalar(1.05+h*.4);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:srgb(new THREE.CanvasTexture(document.createElement('canvas'))),depthWrite:false,transparent:true}));
    sp.center.set(.5,0);sp.scale.set(.62,.18,1);sp.position.copy(d).multiplyScalar(1.1);sp.renderOrder=5;
    pins.add(stem,head,sp);labels.push({sp,head,m,n});
  });
  const ring=new THREE.Mesh(new THREE.RingGeometry(.052,.064,40),new THREE.MeshBasicMaterial({color:0xffd24d,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  mesh.add(ring);clouds.userData.spin=1;
  Object.assign(PG,{cid:P.cid,mesh,clouds,atm,pins,ring,labels,dirs,tc,tx,img,tex,bump:bumpT,cloudTex:cloudT,br,bg,bb,land,reg,gap,W,H,NN,sig:'',sel:null});
  PG.grp.add(mesh,clouds,atm,pins);
  const d0=new THREE.Vector3(...dirs[P.sel]);PG.grp.quaternion.setFromUnitVectors(d0,new THREE.Vector3(0,0,1));PG.sel=P.sel;
}
/* colores de las regiones según el dueño (se repinta cuando cambia algo) */
function plgPaint(P){
  const sig=P.nodes.map(n=>n.own).join('')+P.sel;if(sig===PG.sig)return;PG.sig=sig;
  const {img,br,bg,bb,land,reg,gap,NN}=PG,D=img.data,T={p:[74,144,194,.46,.15],e:[205,86,70,.46,.15],n:[130,140,152,.12,.04]},own=P.nodes.map(n=>T[n.own]||T.n);
  for(let i=0;i<NN;i++){
    let r=br[i],g=bg[i],b=bb[i];const k=reg[i];
    if(k!==255){const t=own[k],a=land[i]?t[3]:t[4];r+=(t[0]-r)*a;g+=(t[1]-g)*a;b+=(t[2]-b)*a;
      const gp=gap[i];if(gp<.014){const q=1-gp/.014;
        if(k===P.sel||false){r+=(255-r)*q*.9;g+=(210-g)*q*.9;b+=(77-b)*q*.9;}else if(land[i]){r*=1-q*.55;g*=1-q*.55;b*=1-q*.55;}else{r+=(210-r)*q*.2;g+=(220-g)*q*.2;b+=(230-b)*q*.2;}}}
    const j=i*4;D[j]=r;D[j+1]=g;D[j+2]=b;D[j+3]=255;
  }
  PG.tx.putImageData(img,0,0);PG.tex.needsUpdate=true;
}
function plgLabel(n,P,vis,cv){
  cv.width=384;cv.height=112;const g=cv.getContext('2d');g.clearRect(0,0,384,112);
  const ls=plLanceAt(n.id),fs=plForcesAt(n.id),items=[];
  ls.slice(0,3).forEach(l=>items.push(['#1f5f8f','#9fd0f0',l.n[0]]));if(ls.length>3)items.push(['#1f5f8f','#9fd0f0','+']);
  if(fs.length)items.push(['#7a2418','#ff8a76',vis.has(n.id)?String(fs.reduce((a,f)=>a+bfAlive(f.els).length,0)):'?']);
  const bw=44,gp=6,tot=items.length*bw+Math.max(0,items.length-1)*gp;let x=192-tot/2;
  g.font='bold 28px sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(const [f,s,t] of items){g.fillStyle=f;g.strokeStyle=s;g.lineWidth=3;g.beginPath();g.roundRect?g.roundRect(x,6,bw,40,8):g.rect(x,6,bw,40);g.fill();g.stroke();g.fillStyle='#fff';g.fillText(t,x+bw/2,27);x+=bw+gp;}
  const txt=PGL[n.t]+' '+n.n;g.font='bold 34px sans-serif';const w=Math.min(372,g.measureText(txt).width+34),col={p:'#4a90c2',e:'#c25a4a',n:'#7d8794'}[n.own];
  g.globalAlpha=vis.has(n.id)?1:.55;g.fillStyle='rgba(8,12,18,.78)';g.strokeStyle=col;g.lineWidth=4;g.beginPath();g.roundRect?g.roundRect(192-w/2,56,w,48,14):g.rect(192-w/2,56,w,48);g.fill();g.stroke();
  g.fillStyle=P.sel===n.id?'#ffd24d':'#fff';g.fillText(txt,192,81,w-20);
}
function plgSync(P){
  const vis=plVisible();plgPaint(P);
  for(const L of PG.labels){const n=L.n,col={p:0x4a90c2,e:0xc25a4a,n:0x7d8794}[n.own];L.m.color.setHex(col);L.m.emissive.setHex(col);L.m.emissiveIntensity=.35;
    plgLabel(n,P,vis,L.sp.material.map.image);L.sp.material.map.needsUpdate=true;}
  PG.ring.position.set(...PG.dirs[P.sel]);PG.ring.position.multiplyScalar(1.004);PG.ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...PG.dirs[P.sel]));
  if(P.sel!==PG.sel){PG.goal=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...PG.dirs[P.sel]),new THREE.Vector3(0,0,1));PG.sel=P.sel;}
}
function plgLoop(){
  if(!PG.cv||!PG.cv.isConnected){PG.raf=0;return;}
  const box=PG.cv.parentNode,w=box.clientWidth||320,h=box.clientHeight||340;
  if(PG.w!==w||PG.h!==h){PG.w=w;PG.h=h;PG.r.setSize(w,h,false);PG.cam.aspect=w/h;PG.cam.updateProjectionMatrix();}
  if(PG.goal&&!PG.drag){PG.grp.quaternion.slerp(PG.goal,.12);if(PG.grp.quaternion.angleTo(PG.goal)<.002){PG.grp.quaternion.copy(PG.goal);PG.goal=null;}}
  if(!PG.cam.position.z||PG.cam.position.z<1)PG.cam.position.z=PG.zoom;PG.cam.position.z+=(PG.zoom-PG.cam.position.z)*.2;
  if(PG.clouds)PG.clouds.rotation.y+=.0004;
  if(PG.ring)PG.ring.material.opacity=.65+.35*Math.sin(Date.now()/260);
  PG.r.render(PG.sc,PG.cam);PG.raf=requestAnimationFrame(plgLoop);
}
function plgMount(){
  const P=S&&S.plan;if(!P)return;const svg=document.querySelector('#mroot svg[viewBox="0 0 100 64"]');if(!svg)return;
  const tog=`<div class="rowh" style="margin:2px 0 6px"><span class="sub">${TX('Arrastra para girar · rueda para acercar · toca una región','Drag to rotate · wheel to zoom · tap a region','Ziehen zum Drehen · Rad zum Zoomen · Region antippen')}</span><button class="btn sm" data-act="plglobe">${plg2d()?TX('Ver planeta','Planet view','Planetenansicht'):TX('Mapa plano','Flat map','Flache Karte')}</button></div>`;
  if(plg2d()||!plgInit()){if(PG.ok!==false)svg.insertAdjacentHTML('afterend',tog.replace(/<span.*?<\/span>/,'<span></span>'));return;}
  try{plgBuild(P);}catch(e){PG.ok=false;PG.mesh=null;return;}
  const box=document.createElement('div'),c=S.contracts.find(x=>x.id===P.cid)||{sys:S.loc};
  box.style.cssText='position:relative;width:100%;max-width:640px;height:340px;border-radius:8px;overflow:hidden;border:1px solid #2a3340;background:radial-gradient(ellipse at 50% 40%,#101a28,#04070b)';
  box.innerHTML=`<div style="position:absolute;left:10px;top:8px;z-index:1;pointer-events:none;font-size:12px;color:#cfd8e3;text-shadow:0 1px 3px #000"><b>${esc((SYS[c.sys]&&SYS[c.sys].n)||'')}</b></div>`;
  box.appendChild(PG.cv);svg.replaceWith(box);box.insertAdjacentHTML('afterend',tog);
  plgSync(P);if(!PG.raf)PG.raf=requestAnimationFrame(plgLoop);
}
{const _pr=plRender;plRender=function(){const r=_pr.apply(this,arguments);try{plgMount();}catch(e){}return r;};}
ACT.plglobe=function(){try{localStorage.setItem('bt_planet2d',plg2d()?'0':'1');}catch(e){}plRender();};
