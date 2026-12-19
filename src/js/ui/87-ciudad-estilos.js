/* ====== CIUDAD JUGABLE · ESTILOS DE EDIFICIO ======
   Año +3000: cada Casa mezcla su herencia cultural con arquitectura ultrafuturista.
   Kurita: pagodas y tejados de teja con neón y torres de cristal; Liao: pagodas rojas y doradas; Steiner: castillos con torres de cristal;
   Davion: columnatas neoclásicas; Marik: cúpulas y minaretes; Tierra y Liga Estelar: mezcla; periferia: bloques industriales. */
const CF_STYLES={
  DC:['pagoda','pagoda','tower','pagoda','block'],CC:['pagoda','tower','pagoda','dome'],LA:['castle','tower','castle','block'],FS:['colon','tower','colon','castle'],
  FWL:['dome','tower','dome','colon'],SOL:['tower','colon','dome','pagoda','castle'],CS:['tower','colon','tower'],TH:['tower','castle','colon'],
  def:['block','tower','block','dome']
};
const CF_PAL={
  DC:{wall:'#e8dcc4',roof:'#2b3b55',trim:'#9b2226',neon:['#ff2a6d','#05d9e9','#ffb703']},
  CC:{wall:'#e8d4b0',roof:'#a3242b',trim:'#c9a227',neon:['#ff3b3b','#ffd23f','#05d9e9']},
  LA:{wall:'#9a968c',roof:'#2d4a7a',trim:'#c9a227',neon:['#4aa3ff','#ffffff','#7cf5ff']},
  FS:{wall:'#e9e2cf',roof:'#8a6a2a',trim:'#c9a227',neon:['#ffd23f','#ff9e3b','#7cf5ff']},
  FWL:{wall:'#e9dcc0',roof:'#2f7f86',trim:'#d9b24a',neon:['#7a5cff','#05d9e9','#ff6ad5']},
  SOL:{wall:'#dcdde2',roof:'#47607a',trim:'#b6bcc6',neon:['#05d9e9','#7cff6a','#ffffff']},
  def:{wall:'#b9b3a6',roof:'#4a4f58',trim:'#8a8f98',neon:['#ff9e3b','#05d9e9','#7cff6a']}
};
const cfFacBase=()=>{if(!cfFacBase.t){const mk=lit=>fc3Canvas(128,128,(g,w,h)=>{g.fillStyle=lit?'#000':'#d4d7dc';g.fillRect(0,0,w,h);
    for(let y=0;y<4;y++)for(let x=0;x<3;x++){g.fillStyle=lit?(hash2(x,y,9)<.7?'#fff':'#3a3a3a'):'#2b3442';g.fillRect(10+x*38,10+y*30,24,18);}});cfFacBase.t={map:mk(false),em:mk(true)};}return cfFacBase.t;};
function cfFacmat(col){CF.facm=CF.facm||{};if(!CF.facm[col]){const f=cfFacBase(),m=new THREE.MeshStandardMaterial({map:f.map,color:col,roughness:.7,metalness:.15,emissive:'#ffcf8a',emissiveMap:f.em,emissiveIntensity:0});CF.win.push(m);CF.facm[col]=m;}return CF.facm[col];}
const cfM=(col,o)=>{const k=col+(o?JSON.stringify(o):'');CF.mats=CF.mats||{};return CF.mats[k]||(CF.mats[k]=new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:.8,metalness:.1},o||{})));};
const cfNeon=col=>{CF.neon=CF.neon||{};return CF.neon[col]||(CF.neon[col]=new THREE.MeshBasicMaterial({color:col}));};
/* caja con UV por metros: las ventanas conservan su tamaño sea cual sea la fachada */
function cfBox(w,h,d,mat,x,y,z,tw,th){
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,fw=[d,d,w,w,w,w],fh=[h,h,d,d,h,h],TW=tw||9,TH=th||12;
  for(let i=0;i<uv.count;i++){const f=i>>2;uv.setXY(i,uv.getX(i)*fw[f]/TW,uv.getY(i)*fh[f]/TH);}
  const m=new THREE.Mesh(g,mat);m.position.set(x||0,y||0,z||0);return m;
}
const cfCyl=(r1,r2,h,mat,x,y,z,seg)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg||12),mat);m.position.set(x||0,y||0,z||0);return m;};
const cfHip=(rw,rd,h,mat,y)=>{const m=new THREE.Mesh(new THREE.ConeGeometry(1,h,4),mat);m.rotation.y=Math.PI/4;m.scale.set(rw*Math.SQRT1_2,1,rd*Math.SQRT1_2);m.position.y=y+h/2;return m;};
const cfStyleOf=code=>{const L=CF_STYLES[code]||CF_STYLES.def;return L;};
const cfPalOf=code=>CF_PAL[code]||CF_PAL.def;

/* ---- generadores: origen en el centro de la huella, suelo en y=0, fachada principal hacia +z ---- */
const CF_GEN={
  tower(g,s,P,rnd){
    const n=2+(rnd()*2|0),tint=['#cfd8e4','#bcd0e0','#d9d4ee','#c8e0d8'][rnd()*4|0];let y=0,cw=s.w,cd=s.d;
    for(let i=0;i<n;i++){const sh=s.h/n*(i?.85:1.15);g.add(cfBox(cw,sh,cd,cfFacmat(tint),0,y+sh/2,0));
      const nc=P.neon[(rnd()*3)|0];g.add(cfBox(cw+.25,.28,cd+.25,cfNeon(nc),0,y+sh,0));
      if(i<n-1)g.add(cfBox(cw*.8,.5,cd*.8,cfM('#2a2f38',{metalness:.6}),0,y+sh+.15,0));y+=sh;cw*=.76;cd*=.76;}
    g.add(cfCyl(.12,.18,s.h*.18+3,cfM('#8a8f98',{metalness:.8}),0,y+(s.h*.18+3)/2,0,6));
    const bc=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),new THREE.MeshBasicMaterial({color:'#ff2a2a'}));bc.position.y=y+s.h*.18+3;g.add(bc);CF.bulbs.push(bc);
    if(rnd()<.5){const ring=new THREE.Mesh(new THREE.TorusGeometry(cw*.7+1,.12,6,28),new THREE.MeshBasicMaterial({color:P.neon[1],transparent:true,opacity:.7}));ring.rotation.x=Math.PI/2;ring.position.y=y-1.5;g.add(ring);CF.spin.push(ring);}
  },
  pagoda(g,s,P,rnd){
    const w=s.w,d=s.d,tiers=2+(rnd()*2|0),wood=cfM(P.trim,{roughness:.6}),wall=cfM(P.wall,{roughness:.9}),roof=cfM(P.roof,{roughness:.55,metalness:.25});
    g.add(cfBox(w,1.4,d,cfM('#8b8478',{roughness:1}),0,.7,0));
    let y=1.4,cw=w*.86,cd=d*.86;
    for(let t=0;t<tiers;t++){const th=3.2+(t===0?1.2:0);
      g.add(cfBox(cw,th,cd,wall,0,y+th/2,0));
      for(const sx of[-1,1])for(const sz of[-1,1])g.add(cfCyl(.22,.22,th,wood,sx*cw/2,y+th/2,sz*cd/2,8));
      g.add(cfBox(cw+.1,.3,cd+.1,wood,0,y+th,0));
      if(t===0){g.add(cfBox(cw*.42,th*.78,.12,cfM('#3a2a20'),0,y+th*.4,cd/2+.08));g.add(cfBox(cw*.9,.8,.1,cfM('#1b2433'),0,y+th*.9,cd/2+.06));}
      const rh=2.2,rw=cw*1.28,rd=cd*1.28;g.add(cfHip(rw,rd,rh,roof,y+th));
      for(const sx of[-1,1])for(const sz of[-1,1]){const up=new THREE.Mesh(new THREE.ConeGeometry(.25,.9,5),roof);up.position.set(sx*rw*.5,y+th+.15,sz*rd*.5);up.rotation.z=-sx*.9;up.rotation.x=sz*.9;g.add(up);}
      for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),new THREE.MeshBasicMaterial({color:'#ff4a2a'}));l.position.set(sx*cw*.5,y+th-.5,cd/2+.35);g.add(l);}
      y+=th+rh*.55;cw*=.74;cd*=.74;}
    const fin=cfCyl(.05,.16,2.4,cfM('#d9b24a',{metalness:.9,roughness:.25}),0,y+1.2,0,8);g.add(fin);
    const sg=cfBox(.2,3.2,1.0,cfNeon(P.neon[0]),w/2+.3,3.6,d/2-1.2);g.add(sg);
    if(rnd()<.6){const t2=cfBox(w*.4,s.h*.5,d*.4,cfFacmat('#bcd0e0'),-w*.35,s.h*.25+1.4,-d*.4);g.add(t2);g.add(cfBox(w*.4+.2,.25,d*.4+.2,cfNeon(P.neon[1]),-w*.35,s.h*.5+1.4,-d*.4));}
  },
  castle(g,s,P,rnd){
    const w=s.w,d=s.d,h=s.h*.6,st=cfM(P.wall,{roughness:1,map:fc3Tex('concrete',3,3)}),cap=cfM(P.roof,{roughness:.6});
    g.add(cfBox(w*.84,h,d*.84,st,0,h/2,0,5,5));
    for(const sx of[-1,1])for(const sz of[-1,1]){const th=h*1.3;g.add(cfCyl(1.5,1.7,th,st,sx*w*.45,th/2,sz*d*.45,14));const c=new THREE.Mesh(new THREE.ConeGeometry(2.1,3.4,14),cap);c.position.set(sx*w*.45,th+1.7,sz*d*.45);g.add(c);}
    for(let i=-3;i<=3;i++){g.add(cfBox(.9,.9,.5,st,i*w*.11,h+.4,d*.42));g.add(cfBox(.9,.9,.5,st,i*w*.11,h+.4,-d*.42));}
    g.add(cfBox(3,4.2,.5,cfM('#2a1d14'),0,2.1,d*.42+.3));
    g.add(cfBox(2.2,s.h*.6,2.2,cfFacmat('#bcd0e0'),0,h+s.h*.3,0));g.add(cfBox(2.5,.3,2.5,cfNeon(P.neon[0]),0,h+s.h*.6,0));
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.4),new THREE.MeshStandardMaterial({color:P.roof,side:THREE.DoubleSide}));fl.position.set(w*.3,h*.7,d*.43+.4);g.add(fl);
  },
  colon(g,s,P,rnd){
    const w=s.w,d=s.d,mw=cfM(P.wall,{roughness:.55}),gold=cfM(P.trim,{metalness:.8,roughness:.3});
    g.add(cfBox(w,1.0,d,cfM('#cfc8b6'),0,.5,0));g.add(cfBox(w*.9,5.6,d*.8,mw,0,3.8,-d*.06));
    for(let i=0;i<6;i++)g.add(cfCyl(.42,.46,5.6,mw,-w*.4+i*w*.16,3.8,d*.38,14));
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(w*.5,w*.5,.9,3),mw);ped.rotation.x=Math.PI/2;ped.rotation.z=Math.PI/2;ped.scale.set(.3,1,.5);ped.position.set(0,7.3,d*.36);
    ped.rotation.set(Math.PI/2,0,0);ped.scale.set(1,.6,.35);ped.position.set(0,7.8,d*.38);g.add(ped);
    g.add(cfBox(w*.92,.4,d*.9,gold,0,6.8,0));
    g.add(cfBox(w*.42,s.h*.9,d*.42,cfFacmat('#cfd8e4'),0,s.h*.45+6.6,-d*.22));g.add(cfBox(w*.46,.3,d*.46,cfNeon(P.neon[0]),0,s.h*.9+6.6,-d*.22));
    g.add(cfCyl(.1,.1,3,cfNeon(P.neon[2]),0,s.h*.9+8,-d*.22,6));
  },
  dome(g,s,P,rnd){
    const r=Math.min(s.w,s.d)/2*.9,cream=cfM(P.wall,{roughness:.8});
    g.add(cfCyl(r,r*1.04,5.5,cream,0,2.75,0,28));
    const dm=new THREE.Mesh(new THREE.SphereGeometry(r*1.02,28,14,0,Math.PI*2,0,Math.PI/2),cfM(P.roof,{metalness:.75,roughness:.25}));dm.position.y=5.5;g.add(dm);
    g.add(cfCyl(.12,.12,3.2,cfM('#d9b24a',{metalness:.9}),0,5.5+r+1.4,0,6));
    for(const sx of[-1,1])for(const sz of[-1,1]){g.add(cfCyl(.55,.7,s.h*.7,cream,sx*r*.95,s.h*.35,sz*r*.95,10));const c=new THREE.Mesh(new THREE.ConeGeometry(.85,2.2,10),cfM(P.roof,{metalness:.6}));c.position.set(sx*r*.95,s.h*.7+1.1,sz*r*.95);g.add(c);g.add(cfCyl(.7,.7,.25,cfNeon(P.neon[(sx+sz+2)%3]),sx*r*.95,s.h*.62,sz*r*.95,10));}
    const ar=new THREE.Mesh(new THREE.TorusGeometry(1.7,.25,8,16,Math.PI),cfM(P.trim,{metalness:.7}));ar.position.set(0,2.6,r*1.0);g.add(ar);
    g.add(cfBox(2.6,2.6,.2,cfM('#1a2430'),0,1.3,r+.02));
    g.add(cfBox(1.8,s.h*.9+5,1.8,cfFacmat('#d9d4ee'),-r*.2,(s.h*.9+5)/2,-r*1.15));
  },
  block(g,s,P,rnd){
    const con=cfM(P.wall,{roughness:1,map:fc3Tex('concrete',2,2)});let y=0;const n=2+(rnd()*2|0);
    for(let i=0;i<n;i++){const hh=s.h/n*(.7+rnd()*.5),ww=s.w*(1-i*.14),dd=s.d*(1-i*.1);g.add(cfBox(ww,hh,dd,i%2?cfFacmat('#b8c0c8'):con,(rnd()-.5)*1.2,y+hh/2,(rnd()-.5)*1.2,6,8));y+=hh;}
    for(let i=0;i<2;i++){g.add(cfCyl(1.3,1.3,3.4,cfM('#7a8086',{metalness:.5}),-s.w*.3+i*2.8,y+1.7,s.d*.2,14));}
    g.add(cfBox(.3,3.6,.3,cfM('#3a3f46'),s.w*.3,y+1.8,0));g.add(cfBox(2.2,.9,.12,cfNeon(P.neon[(rnd()*3)|0]),s.w*.25,y+3.2,.2));
    for(let i=0;i<3;i++){const pv=cfBox(1.6,.08,2.4,cfM('#1e3a5f',{metalness:.7,roughness:.25}),-s.w*.3+i*1.8,y+.3,-s.d*.25);pv.rotation.x=-.3;g.add(pv);}
    g.add(cfBox(.14,s.h*.6,.14,cfM('#6a6f76',{metalness:.6}),-s.w*.5,s.h*.3,s.d*.5));
  }
};
/* un edificio: estilo, huella y altura; devuelve un grupo con la fachada hacia +z */
function cfBuilding(style,w,d,h,code,rnd){const g=new THREE.Group();(CF_GEN[style]||CF_GEN.tower)(g,{w,d,h},cfPalOf(code),rnd);return g;}
