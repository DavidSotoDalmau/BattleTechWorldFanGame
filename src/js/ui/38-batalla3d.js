/* ====== BATALLA EN 3D (three.js): terreno en relieve, cámara orbital, selección por clic ====== */
const R3={r:null,sc:null,cam:null,ok:null,on:false,mapKey:null,U:new Map(),map:null,ovl:null,dyn:null,ray:null,sel:null};
const cssv=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#888';
const gHx=(m,q,r)=>{const l=m.lv&&m.lv[hk(q,r)],t=m.t[hk(q,r)]||'c';if(l&&t!=='wa')return l>0?.3+l*.8:Math.max(.05,.3+l*.45);return gH(t);};
const gH=t=>{const l=LV[t];return l?.3+l*1:t==='wa'?.12:t==='sw'?.22:t==='la'?.2:.3;};
const hexG=new THREE.CylinderGeometry(.98,.98,1,6).rotateY(Math.PI/2);
const arrG=(()=>{const sh=new THREE.Shape();sh.moveTo(.5,0);sh.lineTo(-.3,.32);sh.lineTo(-.3,-.32);sh.closePath();return new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2);})();
const ringG=new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2),discG=new THREE.CircleGeometry(.88,32).rotateX(-Math.PI/2);
const OV={};const ovm=(c,o)=>{const k=c+(o?JSON.stringify(o):'');return OV[k]||(OV[k]=new THREE.MeshBasicMaterial(Object.assign({color:c,transparent:true,depthWrite:false},o||{})));};
function hash2(x,y,i){let h=(x*374761393+y*668265263+i*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967296;}
function worldHex(x,z){const q=2/3*x,r=-1/3*x+Math.sqrt(3)/3*z;return cubeRound(q,-q-r,r);}
function winTex(rows){
  const c=document.createElement('canvas');c.width=64;c.height=64*rows;const x=c.getContext&&c.getContext('2d');if(!x)return null;
  x.fillStyle='#59616d';x.fillRect(0,0,64,64*rows);
  for(let j=0;j<rows*4;j++)for(let i=0;i<4;i++){const lit=hash2(i,j,rows)>.62;x.fillStyle=lit?'#ffd98a':'#1e2530';x.fillRect(6+i*15,5+j*16,9,9);}
  const t=new THREE.CanvasTexture(c);t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace);return t;
}
function init3(){
  if(R3.ok===false||typeof THREE==='undefined')return false;
  if(R3.r)return true;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});if(!r.getContext())throw 0;
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.domElement.id='cv3';r.domElement.setAttribute('aria-label','Campo de batalla en 3D');
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,.1,300);
    sc.add(new THREE.HemisphereLight(0xdfe8ff,0x3c3a40,.62));
    const dl=new THREE.DirectionalLight(0xfff2dd,.95);dl.castShadow=true;const ss=innerWidth<700?1024:2048;dl.shadow.mapSize.set(ss,ss);dl.shadow.bias=-.0006;sc.add(dl,dl.target);
    GFX3.setup(r,sc,{exp:.85});R3.r=r;R3.sc=sc;R3.cam=cam;R3.dl=dl;R3.dyn=new THREE.Group();R3.ovl=new THREE.Group();R3.map=new THREE.Group();sc.add(R3.map,R3.dyn,R3.ovl);
    R3.ray=new THREE.Raycaster();bind3(r.domElement);R3.ok=true;return true;
  }catch(e){R3.ok=false;R3.r=null;return false;}
}
function clearG(g){while(g.children.length){const c=g.children.pop();c.traverse&&c.traverse(o=>{if(o.geometry&&!o.geometry.userData.keep)o.geometry.dispose();if(o.material&&o.material.map&&o.material.map.userData&&o.material.map.userData.own)o.material.map.dispose();});}}
for(const g of [hexG,arrG,ringG,discG,BOXG,CYLG,SPHG])g.userData.keep=1;
const mapKey3=()=>{const m=B.map;let k=m.W+'x'+m.H+m.biome+'|';for(const q in m.t)k+=m.t[q];return k;};
/* terreno de tierra como malla continua: cada casilla tiene su altura en el centro y las esquinas promedian las casillas vecinas, así colinas y montañas suben en pendiente suave */
function buildLand3(land,colOf){
  const SQ3=Math.sqrt(3),key=(x,z)=>Math.round(x*50)+','+Math.round(z*50),corner=new Map(),byPos=new Map();
  for(const o of land)byPos.set(key(o.px,o.pz),o);
  const cpos=(o,i)=>[o.px+Math.cos(Math.PI/3*i),o.pz+Math.sin(Math.PI/3*i)];
  const tmpC=new THREE.Color();
  for(const o of land){o.col=new THREE.Color(colOf(o.t));o.col.offsetHSL(0,0,(hash2(o.x,o.y,1)-.5)*.05);
    for(let i=0;i<6;i++){const [x,z]=cpos(o,i),k=key(x,z);let c=corner.get(k);if(!c){c={x,z,sh:0,n:0,r:0,g:0,b:0,rug:0,idx:-1};corner.set(k,c);}c.sh+=o.h;c.n++;c.r+=o.col.r;c.g+=o.col.g;c.b+=o.col.b;if(o.t==='mt')c.rug=Math.max(c.rug,.16);else if(o.t==='hl')c.rug=Math.max(c.rug,.07);}}
  for(const c of corner.values()){c.h=c.sh/c.n+(c.rug?(hash2(Math.round(c.x*10),Math.round(c.z*10),5)-.5)*c.rug:0);}
  const pos=[],col=[],idx=[],faceHex=[];
  const addV=(x,y,z,c)=>{pos.push(x,y,z);col.push(c.r,c.g,c.b);return pos.length/3-1;};
  for(const o of land){
    const ci=addV(o.px,o.h,o.pz,o.col);o.ci=ci;
    const ids=[];for(let i=0;i<6;i++){const [x,z]=cpos(o,i),c=corner.get(key(x,z));if(c.idx<0){tmpC.setRGB(c.r/c.n,c.g/c.n,c.b/c.n);c.idx=addV(c.x,c.h,c.z,tmpC);}ids.push(c.idx);}
    for(let i=0;i<6;i++){idx.push(ci,ids[(i+1)%6],ids[i]);faceHex.push(o);}
  }
  const nTop=idx.length/3;
  /* faldones hasta el suelo en los bordes sin vecino de tierra */
  const dark=new THREE.Color('#2a2f2a');
  for(const o of land)for(let i=0;i<6;i++){
    const a=Math.PI/3*(i+.5),nx=o.px+SQ3*Math.cos(a),nz=o.pz+SQ3*Math.sin(a);if(byPos.has(key(nx,nz)))continue;
    const [x0,z0]=cpos(o,i),[x1,z1]=cpos(o,(i+1)%6),c0=corner.get(key(x0,z0)),c1=corner.get(key(x1,z1));
    const a0=addV(x0,c0.h,z0,dark),a1=addV(x1,c1.h,z1,dark),b0=addV(x0,0,z0,dark),b1=addV(x1,0,z1,dark);
    idx.push(a0,b0,b1,a0,b1,a1);faceHex.push(o,o);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,side:THREE.DoubleSide}));
  mesh.receiveShadow=true;mesh.castShadow=false;mesh.userData.hexOfFace=fi=>faceHex[fi]||null;
  const cornerH=(o,i)=>{const [x,z]=cpos(o,i);return corner.get(key(x,z)).h;};
  /* altura del terreno en un punto de la casilla (dx,dz relativos al centro): interpolación en el triángulo del sector */
  const hAt=(o,dx,dz)=>{let a=Math.atan2(dz,dx);if(a<0)a+=Math.PI*2;const k=Math.min(5,Math.floor(a/(Math.PI/3))),A=Math.PI/3*k,B=Math.PI/3*(k+1);
    const ax=Math.cos(A),az=Math.sin(A),bx=Math.cos(B),bz=Math.sin(B),det=ax*bz-az*bx,u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det,hA=cornerH(o,k),hB=cornerH(o,(k+1)%6);
    const uu=Math.max(0,Math.min(1.2,u)),vv=Math.max(0,Math.min(1.2,v));return o.h+uu*(hA-o.h)+vv*(hB-o.h);};
  return {mesh,cornerH,hAt};
}
/* marcas viales: rayas discontinuas en línea recta. Las calles verticales atraviesan los centros; las horizontales, que en la rejilla hexagonal hacen zigzag, se trazan rectas por el eje medio del zigzag; las calles de dos casillas de ancho llevan la raya por el centro */
function roadMarks(o,m,hxm,out){
  const nb=DIRS.map(d=>{const k=hk(o.q+d[0],o.r+d[1]);return m.t[k]==='rd'?hxm.get(k):null;}),y=o.h+.015,c='#e8e2c8';
  const dash=(x,z,len,ry)=>out.push({x,y,z,sx:len,sy:.012,sz:.07,ry,c});
  const isRd=(q,r)=>m.t[hk(q,r)]==='rd';
  const hasDiag=h=>[1,2,4,5].some(i=>isRd(h.q+DIRS[i][0],h.r+DIRS[i][1]));
  const vert=!!(nb[0]||nb[3]),sA=!!(nb[1]&&nb[4]),sB=!!(nb[2]&&nb[5]),zz=!sA&&!sB&&!!(nb[1]||nb[2]||nb[4]||nb[5]);
  const cnt=nb.filter(Boolean).length;
  if(!cnt)return;                              // ninguna carretera llega hasta aquí: nada
  // carreteras que llegan = grupos de vecinas contiguas (una calle ancha o una explanada cuentan como una sola)
  const arms=[];for(let i=0;i<6;i++)if(nb[i]&&!nb[(i+5)%6]){let j=i,len=1;while(nb[(j+1)%6]&&len<6){j++;len++;}arms.push(nb[(i+Math.floor((len-1)/2))%6]);}
  if(!arms.length)return;                      // explanada: sin pieza ni marcas
  if(typeof rd3Tile==='function'&&rd3Tile(o,nb))return;
  if(arms.length>=3){                          // tres o más: rotonda, con un radio hacia cada carretera
    for(let i=0;i<10;i++){const t=i/10*Math.PI*2;dash(o.px+Math.cos(t)*.42,o.pz+Math.sin(t)*.42,.24,-(t+Math.PI/2));}
    arms.forEach(n=>{const t=Math.atan2(n.pz-o.pz,n.px-o.px);for(const d of[.68,.9])dash(o.px+Math.cos(t)*d,o.pz+Math.sin(t)*d,.16,-t);});
    return;
  }
  if(cnt>2)return;                             // calle ancha o explanada: sin marcas
  if(cnt===1||(cnt===2&&!((nb[0]&&nb[3])||sA||sB||(nb[1]&&nb[5])||(nb[2]&&nb[4])))){   // final de calle o curva: rayas hacia cada vecina
    nb.forEach(n=>{if(!n)return;const t=Math.atan2(n.pz-o.pz,n.px-o.px);for(const d of[.3,.75])dash(o.px+Math.cos(t)*d,o.pz+Math.sin(t)*d,.3,-t);});return;}
  if(nb[0]&&nb[3]){for(const k of[-1,0,1])dash(o.px,o.pz+k*.577,.36,Math.PI/2);return;}
  if(sA||sB){                                  // calle en diagonal: raya recta en su propia dirección
    const n=sA?nb[1]:nb[2],ang=Math.atan2(n.pz-o.pz,n.px-o.px);
    for(const k of[-1,0,1])dash(o.px+Math.cos(ang)*k*.577,o.pz+Math.sin(ang)*k*.577,.36,-ang);return;
  }
  if(zz){
    // una sola raya recta por el centro de la banda de la calle horizontal (min/max de z de las casillas cercanas con vecinas diagonales)
    let lo=o.pz,hi=o.pz;for(const h of hxm.values()){if(h.t!=='rd'||Math.abs(h.px-o.px)>3.1||Math.abs(h.pz-o.pz)>2.8||!hasDiag(h))continue;if(h.pz<lo)lo=h.pz;if(h.pz>hi)hi=h.pz;}
    const zc=(lo+hi)/2;if(Math.abs(zc-o.pz)<=.8)for(const k of[-1,0,1])dash(o.px+k*.5,zc,.3,0);
    return;
  }
}
function buildMap3(){
  const m=B.map,pal=Object.assign({c:'#86995f',lw:'#86995f',hw:'#3f6a3a',ro:'#8a8478',wa:'#3b7fa6'},(BIOMES[m.biome]||{}).pal||{});
  const base={hl:'#7a8a62',mt:'#6a6560',la:'#a8400c',ic:'#a8d4e8',sw:'#3c5a3e',dp:'#b0a070',rd:'#5b616b',ru:'#7a7468',bl:'#59606a',bm:'#59606a',bh:'#59606a',bx:'#59606a'};
  const colOf=t=>pal[t]&&t!=='lw'?pal[t]:t==='lw'?pal.c:base[t]||pal.c;
  clearG(R3.map);
  const hexes=[];for(let x=0;x<m.W;x++)for(let y=0;y<m.H;y++){const {q,r}=fromOff(x,y),t=m.t[hk(q,r)]||'c',[px,pz]=toPx(q,r);if(t==='vd')continue;hexes.push({x,y,q,r,t,px,pz,h:gHx(m,q,r)});}
  const mk=(list,mat)=>{if(!list.length)return;const im=new THREE.InstancedMesh(hexG,mat,list.length),d=new THREE.Object3D(),c=new THREE.Color();
    list.forEach((o,i)=>{d.position.set(o.px,o.h/2,o.pz);d.scale.set(1,o.h,1);d.updateMatrix();im.setMatrixAt(i,d.matrix);c.set(colOf(o.t));c.offsetHSL(0,0,(hash2(o.x,o.y,1)-.5)*.05);im.setColorAt(i,c);});
    im.userData.hex=list;im.receiveShadow=true;im.castShadow=false;R3.map.add(im);return im;};
  const land=hexes.filter(o=>o.t!=='wa'&&o.t!=='la'),hf=buildLand3(land,colOf);R3.map.add(hf.mesh);
  const dyAt=(o,x,z)=>hf.hAt(o,x-o.px,z-o.pz)-o.h;R3.hf=hf;R3.hexIx=new Map(hexes.map(o=>[hk(o.q,o.r),o]));
  R3.hexMeshes=[hf.mesh,
    mk(hexes.filter(o=>o.t==='wa'),new THREE.MeshStandardMaterial({color:'#fff',roughness:.15,metalness:.4,transparent:true,opacity:.86})),
    mk(hexes.filter(o=>o.t==='la'),new THREE.MeshStandardMaterial({color:'#fff',roughness:.5,emissive:'#ff4a10',emissiveIntensity:.9}))].filter(Boolean);
  /* decoración instanciada */
  const inst=(geo,mat,items,cast)=>{if(!items.length)return;const im=new THREE.InstancedMesh(geo,mat,items.length),d=new THREE.Object3D();
    items.forEach((o,i)=>{d.position.set(o.x,o.y,o.z);d.rotation.set(o.rx||0,o.ry||0,0);d.scale.set(o.sx,o.sy,o.sz||o.sx);d.updateMatrix();im.setMatrixAt(i,d.matrix);im.setColorAt(i,new THREE.Color(o.c));});
    im.castShadow=cast!==false;im.receiveShadow=true;R3.map.add(im);};
  const fol=[],trunk=[],rocks=[],peaks=[],caps=[],stripes=[],rub=[];
  const hxm=new Map();for(const o of hexes)hxm.set(hk(o.q,o.r),o);
  const lite=(c,k)=>'#'+shadeC(c,k).getHexString();
  for(const o of hexes){const {x,y,px,pz,h,t}=o;
    if((t==='lw'||t==='hw')&&!(typeof frs3Has==='function'&&frs3Has(t,m.biome))){const n=t==='hw'?6:3,cl=t==='hw'?pal.hw:'#5c8a50';
      for(let i=0;i<n;i++){const a=hash2(x,y,i)*6.28,rr=Math.sqrt(hash2(x,y,i+9))*.62,tx=px+Math.cos(a)*rr,tz=pz+Math.sin(a)*rr,sc=(t==='hw'?1.1:.8)*(.8+hash2(x,y,i+3)*.5);
        const dy=dyAt(o,tx,tz);trunk.push({x:tx,y:h+dy+.14*sc,z:tz,sx:.05*sc,sy:.3*sc,sz:.05*sc,c:'#5a4128'});fol.push({x:tx,y:h+dy+.7*sc,z:tz,sx:.26*sc,sy:.8*sc,sz:.26*sc,c:lite(cl,(hash2(x,y,i+5)-.5)*.3)});}}
    else if(t==='ro'){for(let i=0;i<4;i++){const s=.14+hash2(x,y,i)*.16,rx=px+(hash2(x,y,i+4)-.5)*1.1,rz=pz+(hash2(x,y,i+8)-.5)*1.1;rocks.push({x:rx,y:h+dyAt(o,rx,rz)+s*.5,z:rz,sx:s,sy:s*.8,sz:s*1.1,ry:hash2(x,y,i)*3,c:lite(pal.ro,(hash2(x,y,i+2)-.5)*.3)});}}
    else if(t==='mt'){for(let i=0;i<4;i++){const s=.1+hash2(x,y,i)*.2,rx=px+(hash2(x,y,i+4)-.5)*1.1,rz=pz+(hash2(x,y,i+8)-.5)*1.1;rocks.push({x:rx,y:h+dyAt(o,rx,rz)+s*.4,z:rz,sx:s,sy:s*.9,sz:s*1.1,ry:hash2(x,y,i)*3,c:lite(base.mt,(hash2(x,y,i+2)-.5)*.3)});}}
    else if(t==='hl'){for(let i=0;i<2;i++){const s=.07+hash2(x,y,i)*.09,rx=px+(hash2(x,y,i+4)-.5)*1.1,rz=pz+(hash2(x,y,i+8)-.5)*1.1;rocks.push({x:rx,y:h+dyAt(o,rx,rz)+s*.4,z:rz,sx:s,sy:s*.8,sz:s*1.1,ry:hash2(x,y,i)*3,c:lite(base.hl,-.12)});}}
    else if(t==='rd'){roadMarks(o,m,hxm,stripes);}
    else if(t==='ru'&&!(typeof bld3Has==='function'&&bld3Has('ru'))){for(let i=0;i<7;i++){const s=.1+hash2(x,y,i)*.14;rub.push({x:px+(hash2(x,y,i+4)-.5)*1.2,y:h+s/2,z:pz+(hash2(x,y,i+8)-.5)*1.2,sx:s,sy:s*.7,sz:s*1.2,ry:hash2(x,y,i)*3,c:lite(base.ru,(hash2(x,y,i+2)-.5)*.4)});}}
  }
  const flat=(o)=>({roughness:.9,metalness:0,flatShading:true});
  inst(new THREE.ConeGeometry(1,1,6),new THREE.MeshStandardMaterial(flat()),fol);
  inst(CYLG,new THREE.MeshStandardMaterial(flat()),trunk);
  inst(SPHG,new THREE.MeshStandardMaterial(flat()),rocks);
  inst(new THREE.ConeGeometry(1,1,5),new THREE.MeshStandardMaterial(flat()),peaks);
  inst(SPHG,new THREE.MeshStandardMaterial(flat()),caps,false);
  inst(BOXG,new THREE.MeshStandardMaterial(flat()),stripes,false);
  inst(BOXG,new THREE.MeshStandardMaterial(flat()),rub);
  /* edificios */
  const wm={};
  for(const o of hexes){if(!BLD[o.t])continue;
    if(m.bd&&m.bd[hk(o.q,o.r)]&&m.bd[hk(o.q,o.r)].wall){   // muro de la base: bloque bajo de piedra con almenas
      {const wg=typeof wal3Place==='function'?wal3Place(o,m,hxm):null;if(wg){R3.map.add(wg);continue;}}
      const wl={bl:.55,bm:.8,bh:1.05,bx:1.3}[o.t],wc={bl:'#8f8878',bm:'#8c8068',bh:'#7f858d',bx:'#6b6e74'}[o.t];
      const w=new THREE.Mesh(BOXG,m3(wc));w.scale.set(1.45,wl,1.35);w.position.set(o.px,o.h+wl/2,o.pz);w.castShadow=w.receiveShadow=true;R3.map.add(w);
      for(let i=-1;i<=1;i++){const mr=new THREE.Mesh(BOXG,m3(wc));mr.scale.set(.32,.2,1.3);mr.position.set(o.px+i*.46,o.h+wl+.1,o.pz);mr.castShadow=true;R3.map.add(mr);}
      continue;}
    const lv=BLD[o.t].h,r=BLD[o.t].cf>=100,k=lv,mdl=typeof bld3Model==='function'?bld3Model(o,lv*.95+.3):null,hh=mdl?mdl.userData.h:lv*.95+.3;
    if(mdl)R3.map.add(mdl);
    if(!mdl){const tex=wm[k]||(wm[k]=winTex(lv)),fm=new THREE.MeshStandardMaterial({map:tex||null,color:tex?'#fff':'#6a717b',roughness:.8,metalness:.1,flatShading:true});
    if(tex)tex.userData.own=0;
    const b=new THREE.Mesh(BOXG,fm);b.scale.set(1.3,hh,1.2);b.position.set(o.px,o.h+hh/2,o.pz);b.castShadow=b.receiveShadow=true;R3.map.add(b);
    const roof=new THREE.Mesh(BOXG,m3(r?'#43484f':'#3c4249'));roof.scale.set(1.38,.1,1.28);roof.position.set(o.px,o.h+hh+.05,o.pz);roof.castShadow=true;R3.map.add(roof);}
    if(m.bd&&m.bd[hk(o.q,o.r)]&&m.bd[hk(o.q,o.r)].obj){
      const top=o.h+hh+.1,bl=(c,op)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,depthWrite:false});
      for(let i=0;i<6;i++){const sm=new THREE.Mesh(SPHG,bl('#4aa3ff',.55-i*.07));sm.scale.setScalar(.28+i*.14);sm.position.set(o.px+Math.sin(i*1.7)*.12*i,top+.3+i*.55,o.pz+Math.cos(i*1.3)*.1*i);R3.map.add(sm);}
      const beam=new THREE.Mesh(CYLG,bl('#7cc2ff',.35));beam.scale.set(.07,6,.07);beam.position.set(o.px,top+3,o.pz);R3.map.add(beam);
      const rg=new THREE.Mesh(ringG,bl('#7cc2ff',.9));rg.scale.set(1.35,1,1.2);rg.position.set(o.px,top+.04,o.pz);R3.map.add(rg);
      const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext&&cv.getContext('2d');
      if(x){x.font='bold 54px sans-serif';x.textAlign='center';x.fillStyle='#ffd166';x.strokeStyle='#000';x.lineWidth=5;x.strokeText('★',32,50);x.fillText('★',32,50);
        const st=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthTest:false}));st.scale.set(1,1,1);st.position.set(o.px,top+1.1,o.pz);st.renderOrder=15;R3.map.add(st);}
    }
    if(lv>=2&&!mdl){const an=new THREE.Mesh(CYLG,m3('#2b3038'));an.scale.set(.03,.5,.03);an.position.set(o.px+.35,o.h+hh+.3,o.pz-.2);R3.map.add(an);}
  }
  if(typeof bld3Ruins==='function')bld3Ruins(hexes);
  if(typeof frs3Build==='function')frs3Build(hexes,m.biome);
  /* rejilla y suelo (sigue el relieve en las casillas de tierra) */
  const pts=[];for(const o of hexes){const isL=o.t!=='wa'&&o.t!=='la';for(let i=0;i<6;i++){const a=Math.PI/3*i,b=Math.PI/3*(i+1),ha=isL?hf.cornerH(o,i):o.h,hb=isL?hf.cornerH(o,(i+1)%6):o.h;pts.push(o.px+Math.cos(a)*.99,ha+.02,o.pz+Math.sin(a)*.99,o.px+Math.cos(b)*.99,hb+.02,o.pz+Math.sin(b)*.99);}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  R3.map.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:'#000',transparent:true,opacity:.22})));
  const W=1.5*(m.W-1)+2,H=Math.sqrt(3)*(m.H+.5);R3.cx=W/2-1;R3.cz=H/2;R3.ext=Math.max(W,H);
  const gp=new THREE.Mesh(new THREE.PlaneGeometry(R3.ext*5,R3.ext*5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#1a2029'}));gp.position.set(R3.cx,-.02,R3.cz);R3.map.add(gp);
  const dl=R3.dl,e=R3.ext*.62;dl.position.set(R3.cx-e*.5,e*1.1,R3.cz+e*.6);dl.target.position.set(R3.cx,0,R3.cz);const sc=dl.shadow.camera;sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=1;sc.far=e*4;sc.updateProjectionMatrix();
  R3.mapKey=mapKey3();
}
function lblSprite(){const c=document.createElement('canvas');c.width=192;c.height=56;const t=new THREE.CanvasTexture(c),sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));sp.scale.set(1.9,.55,1);sp.renderOrder=20;sp.userData.cv=c;sp.userData.tex=t;return sp;}
function drawLbl(sp,u,hp,flags){
  const c=sp.userData.cv,x=c.getContext&&c.getContext('2d');if(!x)return;x.clearRect(0,0,192,56);
  const nm=u.d.n.length>20?u.d.n.slice(0,20):u.d.n;let fs=22;x.font='700 22px sans-serif';while(fs>13&&x.measureText(nm).width>182){fs--;x.font='700 '+fs+'px sans-serif';}x.textAlign='center';x.lineJoin='round';x.strokeStyle='rgba(0,0,0,.8)';x.lineWidth=5;x.strokeText(nm,96,20);x.fillStyle='#fff';x.fillText(nm,96,20);
  x.fillStyle='rgba(0,0,0,.65)';x.fillRect(36,30,120,10);x.fillStyle=hp>.66?cssv('--ok'):hp>.33?cssv('--warn'):cssv('--bad');x.fillRect(37,31,118*hp,8);
  x.font='700 18px sans-serif';if(u.heat>=8){x.fillStyle=cssv('--warn');x.beginPath();x.arc(170,35,7,0,7);x.fill();}
  if(flags.done){x.fillStyle='#fff';x.fillText('✓',20,40);}
  sp.userData.tex.needsUpdate=true;
}
/* copia de una geometría plana (ya en el plano XZ) adaptada al relieve de la casilla (q,r); sx = escala horizontal con la que se usará */
function drape(geo,q,r,sx,dy){
  const o=R3.hexIx&&R3.hexIx.get(hk(q,r));if(!o||!R3.hf||o.t==='wa'||o.t==='la')return geo;
  const g=geo.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+R3.hf.hAt(o,p.getX(i)*sx,p.getZ(i)*sx)-o.h+(dy||0));
  return g;
}
function drapeFan(q,r,sc){
  const o=R3.hexIx&&R3.hexIx.get(hk(q,r)),g=HEXFAN.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i)*sc,z=p.getZ(i)*sc;p.setXYZ(i,x,o&&R3.hf&&o.t!=='wa'&&o.t!=='la'?R3.hf.hAt(o,x,z)-o.h:0,z);}
  return g;
}
const ovDy=(q,r,x,z)=>{const o=R3.hexIx&&R3.hexIx.get(hk(q,r));return o&&R3.hf&&o.t!=='wa'&&o.t!=='la'?R3.hf.hAt(o,x,z)-o.h:0;};
const HEXFAN=(()=>{const pos=[0,0,0],idx=[];for(let i=0;i<6;i++){const a=Math.PI/3*i;pos.push(Math.cos(a),0,Math.sin(a));}for(let i=0;i<6;i++)idx.push(0,1+(i+1)%6,1+i);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.userData.keep=1;return g;})();
function syncU3(){
  const seen=new Set(),m=B.map,fr=cssv('--friend'),en=cssv('--enemy'),ui=B.ui;
  for(const u of B.units){
    if(u.retired||u.on||(u.dead&&u.kind==='inf'))continue;
    if(typeof vis==='function'&&!vis(u))continue;seen.add(u.id);
    let e=R3.U.get(u.id);const base=u.side==='p'?fr:en,wreck=!!u.dead;
    const lost=u.is?Object.keys(u.is).filter(l=>u.is[l]<=0).sort().join(''):'';
    const key=[u.d.n,u.d.v,base,lost,u.prone?1:0,wreck?1:0,u.kind==='inf'?u.n:0,typeof mdLivKey==='function'?mdLivKey(u):''].join('|');
    if(!e||e.key!==key){if(e){R3.dyn.remove(e.g);}
      const root=new THREE.Group(),mdl=unit3(u,base,wreck);root.add(mdl);
      if(!wreck){const disc=new THREE.Mesh(discG,ovm(base,{opacity:.28}));disc.position.y=.04;const rg=new THREE.Mesh(ringG,ovm(base,{opacity:.9}));rg.position.y=.045;const ar=new THREE.Mesh(arrG,ovm('#ffffff',{opacity:.9}));ar.position.set(1.12,.05,0);ar.scale.setScalar(.45);root.add(disc,rg,ar);root.userData.flat=[disc,rg,ar];}
      if(wreck){const f=new THREE.Mesh(new THREE.ConeGeometry(.2,.6,5),new THREE.MeshBasicMaterial({color:'#ff7a2a'}));f.position.set(0,.5,0);root.add(f);}
      const sp=wreck?null:lblSprite();if(sp)root.add(sp);
      root.traverse(o=>{o.userData.uid=u.id;});R3.dyn.add(root);e={g:root,mdl,sp,key,lk:'',hx:''};R3.U.set(u.id,e);}
    const [px,pz]=toPx(u.q,u.r),h=gHx(m,u.q,u.r)+(u.moved==='jump'&&!wreck&&!u.kind?.55:0);
    {const hxk=u.q+','+u.r,fl=e.g.userData.flat;if(fl&&e.hx!==hxk){e.hx=hxk;const od=[discG,ringG,arrG];
      fl.forEach((mm,i)=>{const og=mm.geometry;if(i<2){mm.geometry=drape(od[i],u.q,u.r,1,0);if(og!==od[i])og.dispose();}else mm.position.y=.05+ovDy(u.q,u.r,1.12,0);});}}
    e.g.position.set(px,h,pz);e.mdl.rotation.y=-((-90+60*u.f)*Math.PI/180);
    if(e.mdl.userData.torso&&!u.kind&&!u.prone)e.mdl.userData.torso.rotation.y=-(60*(torso(u)-u.f))*Math.PI/180;
    if(u.kind==='veh'&&e.mdl.userData.torso){let ta=(-90+60*u.f)*Math.PI/180;const dc=B.decl.find(d=>d.a===u.id);if(dc){const tg=U(dc.t);if(tg)ta=angTo(u,tg)*Math.PI/180;}e.mdl.userData.torso.rotation.y=-(ta-(-90+60*u.f)*Math.PI/180);}
    if(e.sp){const hp=Math.round(hpOf(u)*30)/30,fl={done:u.done&&B.phase==='move'&&u.side==='p'},lk=[hp,u.heat>=8,fl.done].join();e.sp.position.set(0,(e.mdl.userData.h||1)+.55,0);if(e.lk!==lk){e.lk=lk;drawLbl(e.sp,u,hp,fl);}}
    e.g.visible=true;e.uid=u.id;
  }
  for(const [id,e] of R3.U)if(!seen.has(id)){R3.dyn.remove(e.g);R3.U.delete(id);}
}
function ovl3(){
  clearG(R3.ovl);const ui=B.ui,m=B.map,th=hk;
  const tile=(q,r)=>gHx(m,q,r);
  if(ui.reach){const mu=ui.sel&&U(ui.sel);for(const [k,s] of ui.reach){const [x,z]=toPx(s.q,s.r),h=tile(s.q,s.r),col=ui.mode==='jump'||!mu?cssv('--friend'):MVCOL[mvClass(mu,s)];
    const hx=new THREE.Mesh(drapeFan(s.q,s.r,.93),ovm(col,{opacity:.4}));hx.position.set(x,h+.05,z);R3.ovl.add(hx);
    if(ui.mode!=='jump'){const ar=new THREE.Mesh(arrG,ovm(col,{opacity:.95}));ar.position.set(x,h+.09+ovDy(s.q,s.r,0,0),z);ar.rotation.y=-((-90+60*s.f)*Math.PI/180);ar.scale.setScalar(.8);R3.ovl.add(ar);}}}
  const lines=B.phase==='fire'?B.decl:B.phase==='phys'?B.pdecl:[];
  for(const d of lines){const a=U(d.a),t=U(d.t);if(!a||!t)continue;const [x1,z1]=toPx(a.q,a.r),[x2,z2]=toPx(t.q,t.r),y1=tile(a.q,a.r)+1.3,y2=tile(t.q,t.r)+1.2;
    const v=new THREE.Vector3(x2-x1,y2-y1,z2-z1),L=v.length(),o=new THREE.Mesh(CYLG,new THREE.MeshBasicMaterial({color:cssv('--warn')}));
    o.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());o.scale.set(.04,L,.04);R3.ovl.add(o);}
  if(B.airFx&&B.phase==='fire')for(const a of B.airFx){if(!inMap(m,a.q,a.r))continue;const [x,z]=toPx(a.q,a.r),hx=new THREE.Mesh(drapeFan(a.q,a.r,.95),ovm('#ff5a2a',{opacity:.45}));hx.position.set(x,tile(a.q,a.r)+.06,z);R3.ovl.add(hx);}
  try{
    if(typeof fireOnB==='function'&&fireOnB()){for(const k of smokeSet()){const [q,r]=k.split(',').map(Number),[x,z]=toPx(q,r),hx=new THREE.Mesh(drapeFan(q,r,.95),ovm('#444',{opacity:.3}));hx.position.set(x,tile(q,r)+.2,z);R3.ovl.add(hx);
        const sg=fx3Make('smoke',q,r);if(sg){sg.position.set(x,tile(q,r)+.75,z);R3.ovl.add(sg);}}
      for(const k in B.fx){const [q,r]=k.split(',').map(Number),[x,z]=toPx(q,r),hx=new THREE.Mesh(drapeFan(q,r,.9),ovm('#ff6a1a',{opacity:.6}));hx.position.set(x,tile(q,r)+.12,z);R3.ovl.add(hx);
        const fg=fx3Make('fire',q,r);if(fg){fg.position.set(x,tile(q,r)+.1,z);R3.ovl.add(fg);}}}
    if(m.wd)for(const k in m.wd){if(m.wd[k]<2)continue;const [q,r]=k.split(',').map(Number),[x,z]=toPx(q,r),hx=new THREE.Mesh(drapeFan(q,r,.97),ovm('#0a2a6a',{opacity:.38}));hx.position.set(x,tile(q,r)+.05,z);R3.ovl.add(hx);}
    if(m.mines)for(const k in m.mines){if(!m.mines[k].known)continue;const [q,r]=k.split(',').map(Number),[x,z]=toPx(q,r),hx=new THREE.Mesh(drapeFan(q,r,.6),ovm('#d22',{opacity:.55}));hx.position.set(x,tile(q,r)+.06,z);R3.ovl.add(hx);}
  }catch(e){}
  const su=ui.sel&&U(ui.sel);
  if(su&&isAlive(su)){const [x,z]=toPx(su.q,su.r),h=tile(su.q,su.r),a0=(-90+60*torso(su)-60)*Math.PI/180;
    const w=new THREE.Mesh(new THREE.CircleGeometry(14,24,-(a0+Math.PI*2/3),Math.PI*2/3).rotateX(-Math.PI/2),ovm(cssv('--brass'),{opacity:.12}));w.position.set(x,h+.06,z);R3.ovl.add(w);
    const rg=new THREE.Mesh(drape(ringG,su.q,su.r,1.12,0),ovm(cssv('--brass'),{opacity:1}));rg.scale.set(1.12,1,1.12);rg.position.set(x,h+.07,z);R3.ovl.add(rg);}
  const tg=ui.tgt&&U(ui.tgt);
  if(tg&&!tg.dead){const [x,z]=toPx(tg.q,tg.r),h=tile(tg.q,tg.r),rg=new THREE.Mesh(drape(ringG,tg.q,tg.r,1.2,0),ovm(cssv('--warn'),{opacity:1}));rg.scale.set(1.2,1,1.2);rg.position.set(x,h+.08,z);R3.ovl.add(rg);
    for(let i=0;i<4;i++){const g=i*Math.PI/2+Math.PI/4,tk=new THREE.Mesh(BOXG,ovm(cssv('--warn'),{opacity:1}));tk.scale.set(.3,.04,.07);tk.position.set(x+Math.cos(g)*1.05,h+.09,z+Math.sin(g)*1.05);tk.rotation.y=-g;R3.ovl.add(tk);}}
}
function size3(){if(!R3.on||!B)return;const p=R3.r.domElement.parentElement;if(!p)return;const w=p.clientWidth||B.cw||360,h=p.clientHeight||B.ch||400;R3.r.setSize(w,h,false);const d=R3.r.domElement;d.style.width=w+'px';d.style.height=h+'px';R3.cam.aspect=w/h;R3.cam.updateProjectionMatrix();}
function fit3(){
  if(!B)return;const ps=B.units.filter(u=>u.side==='p'&&!u.retired),c=B.cam3||(B.cam3={az:0,el:.95,d:14,tx:0,tz:0});
  const ax=ps.length?ps.reduce((a,u)=>a+toPx(u.q,u.r)[0],0)/ps.length:R3.cx||0,az=ps.length?ps.reduce((a,u)=>a+toPx(u.q,u.r)[1],0)/ps.length:R3.cz||0;
  c.tx=ax;c.tz=az;c.d=clamp((R3.ext||14)*.82,10,42);c.el=.98;
}
function render3(){
  if(!R3.on||!B||!R3.r)return;
  if(!B.cam3)fit3();
  if(R3.mapKey!==mapKey3())buildMap3();
  syncU3();ovl3();
  const c=B.cam3,cam=R3.cam;
  cam.position.set(c.tx+c.d*Math.sin(c.az)*Math.cos(c.el),c.d*Math.sin(c.el)+.3,c.tz+c.d*Math.cos(c.az)*Math.cos(c.el));cam.lookAt(c.tx,.3,c.tz);
  R3.sc.background=new THREE.Color(cssv('--bg'));R3.sc.fog=new THREE.Fog(cssv('--bg'),c.d*2.2,c.d*5);
  R3.r.render(R3.sc,cam);
}
function pick3(cx,cy){
  const d=R3.r.domElement,rc=d.getBoundingClientRect(),nd=new THREE.Vector2((cx-rc.left)/rc.width*2-1,-((cy-rc.top)/rc.height)*2+1);
  R3.ray.setFromCamera(nd,R3.cam);
  const gs=[];for(const u of B.units){const e=R3.U.get(u.id);if(e&&!u.dead&&!u.retired)gs.push(e.mdl);}
  const hu=R3.ray.intersectObjects(gs,true)[0],ht=R3.ray.intersectObjects(R3.hexMeshes||[],false)[0];
  if(hu&&(!ht||hu.distance<=ht.distance+3)){let o=hu.object;while(o&&o.userData.uid==null)o=o.parent;const u=o&&B.units.find(q=>q.id===o.userData.uid);if(u)return {q:u.q,r:u.r};}
  if(ht){const ud=ht.object.userData,hx=ud.hexOfFace?ud.hexOfFace(ht.faceIndex):ud.hex[ht.instanceId];if(hx)return {q:hx.q,r:hx.r};}
  return null;
}
function bind3(c){
  const ptr=new Map();let moved=0,pin=0,btn=0;
  c.addEventListener('contextmenu',e=>e.preventDefault());
  c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;btn=e.button;if(ptr.size===2){const [a,b]=[...ptr.values()];pin=Math.hypot(a.x-b.x,a.y-b.y);}});
  c.addEventListener('pointermove',e=>{
    if(!B||!B.cam3||!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId),cm=B.cam3,dx=e.clientX-o.x,dy=e.clientY-o.y;
    const pan=(dx,dy)=>{const k=cm.d*.0019;cm.tx+=-dx*k*Math.cos(cm.az)+dy*k*-Math.sin(cm.az);cm.tz+=dx*k*Math.sin(cm.az)+dy*k*-Math.cos(cm.az);};
    if(ptr.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>6){if(btn===2||btn===1||e.shiftKey)pan(dx,dy);else{cm.az-=dx*.007;cm.el=clamp(cm.el+dy*.005,.28,1.5);}draw();}ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});}
    else if(ptr.size===2){const p0=[...ptr.values()],before={x:(p0[0].x+p0[1].x)/2,y:(p0[0].y+p0[1].y)/2};ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});const [a,b]=[...ptr.values()],dd=Math.hypot(a.x-b.x,a.y-b.y);
      if(pin)cm.d=clamp(cm.d*pin/dd,5,45);pin=dd;pan((a.x+b.x)/2-before.x,(a.y+b.y)/2-before.y);moved=99;draw();}
  });
  const up=e=>{const was=ptr.size===1&&moved<=6&&ptr.has(e.pointerId)&&btn===0;ptr.delete(e.pointerId);if(ptr.size<2)pin=0;
    if(was&&B&&R3.on){const h=pick3(e.clientX,e.clientY);if(h)tapHex(h);}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);pin=0;});
  c.addEventListener('wheel',e=>{if(!B||!B.cam3)return;e.preventDefault();B.cam3.d=clamp(B.cam3.d*(e.deltaY<0?.89:1.12),5,45);draw();},{passive:false});
}
/* ---- integración con la batalla 2D ---- */
const _draw=draw,_resize=resizeCv,_zoom=zoomAt,_fit=fitView,_center=centerOn,_bb=buildBattle;
draw=function(){if(B&&B.m3&&R3.on){render3();return;}_draw();};
resizeCv=function(){_resize();if(R3.on){size3();render3();}};
zoomAt=function(f,fx,fy){if(B&&B.m3&&R3.on){B.cam3.d=clamp(B.cam3.d/f,5,45);draw();return;}_zoom(f,fx,fy);};
fitView=function(){_fit();if(B&&B.m3&&R3.on)fit3();};
centerOn=function(u){_center(u);if(B&&B.m3&&R3.on&&B.cam3){const [x,z]=toPx(u.q,u.r);B.cam3.tx=x;B.cam3.tz=z;}};
function set3(on){
  const cvw=$('#cvw');if(!cvw||!B)return;
  if(on&&init3()){
    B.m3=true;R3.on=true;R3.mapKey=null;clearG(R3.dyn);R3.U.clear();
    const d=R3.r.domElement;if(d.parentElement!==cvw)cvw.insertBefore(d,cvw.querySelector('.zoom'));d.style.display='block';cv.style.display='none';size3();fit3();
  }else{
    if(on)toast('WebGL no disponible: se usa la vista 2D.');
    B.m3=false;R3.on=false;if(R3.r)R3.r.domElement.style.display='none';cv.style.display='block';resizeCv();
  }
  const b=$('#b3d');if(b){b.textContent=B.m3?'2D':'3D';b.setAttribute('aria-label',B.m3?'Vista 2D':'Vista 3D');}
  draw();
}
buildBattle=function(){
  _bb();R3.on=false;
  const z=$('#cvw .zoom');if(z){const b=document.createElement('button');b.id='b3d';b.setAttribute('data-act','v3d');b.textContent='3D';z.appendChild(b);}
  let pref='1';try{pref=localStorage.getItem('bt3d')||'1';}catch(e){}
  B.m3=false;if(pref!=='0'&&R3.ok!==false&&typeof THREE!=='undefined')set3(true);
};
Object.assign(ACT,{v3d(){B.m3?set3(false):set3(true);try{localStorage.setItem('bt3d',B.m3?'1':'0');}catch(e){}}});
