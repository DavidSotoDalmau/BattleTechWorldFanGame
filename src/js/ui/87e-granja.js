/* Granja a las afueras de la ciudad: una carretera sale del borde del mapa y se llega conduciendo.
   Allí vive el granjero que ofrece el contrato del campo de minas. */
/* granjero: persona realista de la comunidad de Meshy (CC0) con el esqueleto y las animaciones de los demás personajes (tools/rig-glb.py) */
CHAR_FILE.granjero='npc_granjero.glb';CHAR_FILE.ejecutiva='npc_ejecutiva.glb';CHAR_FILE.granjera='npc_granjera.glb';CHAR_FILE.oficinista='npc_oficinista.glb';CHAR_FILE.tactico='npc_tactico.glb';CHAR_FILE.resuelto='npc_resuelto.glb';CHAR_FILE.camisa='npc_camisa.glb';CHAR_FILE.polo='npc_polo.glb';
const CFG={on:false};
/* ¿dónde sale la carretera? : el tramo de calle más lejano del centro que da al exterior */
function cfgPlan(){
  const m=CW.m,hub=m.hub;let best=null;
  if(m.org&&m.org.exit){const x=m.org.exit,L=150;return{cx:x.cx,cz:x.cz,ux:x.ux,uz:x.uz,vx:-x.uz,vz:x.ux,L,fx:x.cx+x.ux*L,fz:x.cz+x.uz*L,rad:24,hw:4.2};}
  m.cells.forEach(c=>{if(!c.rd)return;for(let d=0;d<6;d++){if(m.at[hk(c.q+DIRS[d][0],c.r+DIRS[d][1])])continue;const dist=Math.hypot(c.wx-hub.wx,c.wz-hub.wz);if(!best||dist>best.dist)best={c,d,dist};}});
  if(!best)return null;
  const [ex,ez]=toPx(DIRS[best.d][0],DIRS[best.d][1]),l=Math.hypot(ex,ez),[cx,cz]=cfWorld(best.c),ux=ex/l,uz=ez/l;
  const L=150;return{cx,cz,ux,uz,vx:-uz,vz:ux,L,fx:cx+ux*L,fz:cz+uz*L,rad:24,hw:4.2};
}
const cfgP=(P,a,b)=>[P.cx+P.ux*a+P.vx*b,P.cz+P.uz*a+P.vz*b];
function cfgIn(P,x,z){
  const dx=x-P.cx,dz=z-P.cz,a=dx*P.ux+dz*P.uz,b=dx*P.vx+dz*P.vz;
  if(a>=-1&&a<=P.L&&Math.abs(b)<=P.hw)return true;
  return Math.hypot(x-P.fx,z-P.fz)<=P.rad;
}
const _cfOKG=cfOK;
cfOK=function(x,z){if(_cfOKG(x,z))return true;return !!(CFG.P&&cfgIn(CFG.P,x,z));};
/* modelos del conjunto (granero, casa, vacas) */
function cfgSet(f,a,b,ry,sz,ax){
  const P=CFG.P;try{const C=cfgSet.c||(cfgSet.c={}),t=C[f]||(C[f]=glbParse(mdBytes('set_'+f+'.glb'))),c=t.clone(true),bb=new THREE.Box3().setFromObject(c),s=bb.getSize(new THREE.Vector3()),
    k=sz/(ax==='w'?s.x:ax==='h'?s.y:Math.max(s.x,s.y,s.z)),ct=bb.getCenter(new THREE.Vector3()),g=new THREE.Group();
    c.scale.multiplyScalar(k);c.position.set(-ct.x*k,-bb.min.y*k,-ct.z*k);g.add(c);const [x,z]=cfgP(P,a,b);g.position.set(x,.05,z);g.rotation.y=ry||0;
    if(typeof GFX3==='object')GFX3.mats(c,CF.r);CF.root.add(g);return g;}catch(e){return null;}
}
function cfgBox(a,b,w,h,d,col,y){const P=CFG.P,[x,z]=cfgP(P,a,b),m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),cfM(col,{roughness:.9}));m.position.set(x,(y||0)+h/2,z);m.rotation.y=-Math.atan2(P.ux,P.uz)+Math.PI/2*0;m.rotation.y=Math.atan2(P.ux,P.uz);CF.root.add(m);return m;}
function cfgPlane(a,b,w,len,col,y,tex){const P=CFG.P,[x,z]=cfgP(P,a,b),m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),new THREE.MeshStandardMaterial(tex?{map:tex,roughness:1}:{color:col,roughness:1}));
  m.rotation.x=-Math.PI/2;m.rotation.z=-Math.atan2(P.ux,-P.uz)+Math.PI;m.position.set(x,y,z);CF.root.add(m);return m;}
function cfgBuild(){
  CFG.P=cfgPlan();const P=CFG.P;if(!P){CFG.on=false;return;}CFG.on=true;
  const yaw=Math.atan2(P.ux,P.uz);                       /* rotación para que el eje +z local mire hacia la granja */
  const grass=fc3Tex('grass',14,14);
  /* terreno: franja de hierba a ambos lados y patio de tierra */
  const gl=P.L-8;cfgPlane(18+gl/2,0,56,gl,0,.02,grass);
  const gd=new THREE.Mesh(new THREE.CircleGeometry(70,40),new THREE.MeshStandardMaterial({map:fc3Tex('grass',16,16),roughness:1}));gd.rotation.x=-Math.PI/2;gd.position.set(P.fx,.02,P.fz);CF.root.add(gd);
  const yd=new THREE.Mesh(new THREE.CircleGeometry(P.rad,36),new THREE.MeshStandardMaterial({color:'#8a6b44',roughness:1}));yd.rotation.x=-Math.PI/2;yd.position.set(P.fx,.05,P.fz);CF.root.add(yd);
  /* carretera con línea discontinua */
  const rt=br3Tex(64,256,(g,W,H)=>{g.fillStyle='#4d4c48';g.fillRect(0,0,W,H);g.fillStyle='#d8c878';for(let y=10;y<H;y+=64)g.fillRect(W/2-2,y,4,32);g.fillStyle='#777';g.fillRect(2,0,3,H);g.fillRect(W-5,0,3,H);});
  rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.repeat.set(1,P.L/8);
  const rd=cfgPlane(P.L/2,0,P.hw*2,P.L,0,.06,rt);rd.material.polygonOffset=true;rd.material.polygonOffsetFactor=-3;
  /* campos de cultivo */
  const fld=br3Tex(256,256,(g,W,H)=>{g.fillStyle='#5c4630';g.fillRect(0,0,W,H);for(let x=0;x<W;x+=16){g.fillStyle=(x/16)%2?'#6d8a3a':'#52702e';g.fillRect(x+2,0,10,H);}});fld.wrapS=fld.wrapT=THREE.RepeatWrapping;fld.repeat.set(1,1);
  [[-18],[18]].forEach(([b])=>cfgPlane(P.L+46,b,30,30,0,.07,fld));
  /* barreras de la entrada y cartel */
  const post=(a,b)=>cfgBox(a,b,.3,2.4,.3,'#6a4a2a');post(P.L-52,-5.2);post(P.L-52,5.2);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(6.4,1.6),new THREE.MeshBasicMaterial({map:cfLabelTex(TX('GRANJA','FARM','FARM'),'🌾','#e8c86a'),side:THREE.DoubleSide}));const [sx,sz]=cfgP(P,P.L-52,0);sg.position.set(sx,3.2,sz);sg.rotation.y=yaw;CF.root.add(sg);
  /* vallas a lo largo del último tramo */
  for(let a=P.L-50;a<P.L-26;a+=3){cfgBox(a,-5.4,.15,1.1,.15,'#7a5a36');cfgBox(a,5.4,.15,1.1,.15,'#7a5a36');}
  /* edificios fuera de la zona transitable: granero, casa, cobertizo */
  const gb=cfgSet('barn',P.L+6,-32,yaw+Math.PI/2,16,'w')||cfgBox(P.L+6,-32,14,8,12,'#a2352b'),gh=cfgSet('house',P.L+6,32,yaw-Math.PI/2,12,'w')||cfgBox(P.L+6,32,9,5,8,'#d8cfb8'),gs=cfgSet('shack',P.L-6,34,yaw-Math.PI/2,7,'w')||cfgBox(P.L-6,34,5,3,5,'#8a6a44');
  for(let i=0;i<4;i++)cfgSet('cow',P.L-14+i*4,-18-(i%2)*3,yaw+i,3.2,'w');
  /* silo y fardos */
  const [slx,slz]=cfgP(P,P.L+22,-30),silo=new THREE.Mesh(new THREE.CylinderGeometry(3,3,14,18),cfM('#9aa2a8',{roughness:.6,metalness:.3}));silo.position.set(slx,7,slz);CF.root.add(silo);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(3,18,10,0,7,0,Math.PI/2),cfM('#b43a2a',{roughness:.6}));dome.position.set(slx,14,slz);CF.root.add(dome);
  for(let i=0;i<5;i++){const [bx,bz]=cfgP(P,P.L-10+i*2.6,24+(i%2)*2),b=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.2,14),cfM('#cdb05c',{roughness:1}));b.rotation.z=Math.PI/2;b.position.set(bx,.65,bz);CF.root.add(b);}
  /* árboles de relleno junto a la carretera */
  for(let i=0;i<22;i++){const a=20+i*5.5,b=(i%2?1:-1)*(9+hash2(i,3,5)*9),[tx,tz]=cfgP(P,a,b),h=3+hash2(i,4,5)*3,tg=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.25,.3,h*.5,6),cfM('#5a3d22'));tr.position.y=h*.25;const cn=new THREE.Mesh(new THREE.IcosahedronGeometry(h*.3,0),cfM(i%3?'#2f6b34':'#3d7a38',{roughness:1}));cn.position.y=h*.8;tg.add(tr,cn);tg.position.set(tx,0,tz);CF.root.add(tg);}
  /* punto del granjero junto al patio y farolas de la entrada */
  const [fx,fz]=cfgP(P,P.L-6,-3);CFG.farmer=[fx,fz];
  const [lx,lz]=cfgP(P,P.L-14,0);const lp=new THREE.PointLight(0xffd9a0,.0,30,1.5);lp.position.set(lx,5,lz);CF.root.add(lp);
  /* ampliar el minimapa para que incluya la granja */
  const e=CF.ext,r=P.rad+60;CF.ext=[Math.min(e[0],P.fx-r,P.cx-8),Math.min(e[1],P.fz-r,P.cz-8),Math.max(e[2],P.fx+r,P.cx+8),Math.max(e[3],P.fz+r,P.cz+8)];
  cfMiniBase();
  const g=CF.mb.getContext('2d'),S2=CF.mbS,E=CF.ext,W=(x)=>(x-E[0])*S2,H=(z)=>(z-E[1])*S2;
  g.fillStyle='#2f6b3c';g.beginPath();g.arc(W(P.fx),H(P.fz),70*S2,0,7);g.fill();
  g.strokeStyle='#6a7078';g.lineWidth=P.hw*2*S2;g.beginPath();g.moveTo(W(P.cx),H(P.cz));g.lineTo(W(P.fx),H(P.fz));g.stroke();
  g.fillStyle='#8a6b44';g.beginPath();g.arc(W(P.fx),H(P.fz),P.rad*S2,0,7);g.fill();
}
const _cfBuildWorldG=cfBuildWorld;
cfBuildWorld=function(){_cfBuildWorldG();try{cfgBuild();}catch(e){CFG.on=false;CFG.P=null;}};
/* el cliente del contrato de minas espera en la granja */
const _cfBuildMarksG=cfBuildMarks;
cfBuildMarks=function(){_cfBuildMarksG();if(!CFG.on||!CFG.farmer)return;
  CF.marks.forEach(o=>{if(o.kind==='enc'&&o.enc&&o.enc.op==='minas'){o.x=CFG.farmer[0];o.z=CFG.farmer[1];if(o.guy)o.guy.position.set(o.x,0,o.z);if(o.sp)o.sp.position.set(o.x,o.y||3.6,o.z);if(o.ring)o.ring.position.set(o.x,.12,o.z);if(o.guy)o.guy.rotation.y=Math.atan2(-CFG.P.ux,-CFG.P.uz)+Math.PI;}});
};
