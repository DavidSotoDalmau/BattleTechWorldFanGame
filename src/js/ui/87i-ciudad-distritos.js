/* ====== Distritos 3D: oficinas y apartamentos en el centro, casas aisladas en barrios ricos, chabolas, industria, casco antiguo ====== */
const CFC_DN={centro:['Distrito financiero','Business district','Geschäftsviertel'],casco:['Casco antiguo','Old town','Altstadt'],industrial:['Zona industrial','Industrial zone','Industriegebiet'],
  lujo:['Barrio residencial de lujo','Wealthy suburb','Villenviertel'],barrio:['Barrio residencial','Residential area','Wohngebiet'],humilde:['Barrio humilde','Slums','Armenviertel'],
  comercial:['Zona comercial','Shopping district','Einkaufsviertel'],residencial:['Bloques de apartamentos','Apartment blocks','Wohnblöcke']};
Object.assign(CFC_DN,{museos:['Distrito de museos','Museum district','Museumsviertel'],sol_ou:['Los suburbios (The Reaches)','The Reaches (suburbs)','Die Vororte (The Reaches)'],
  sol_ko:['Kobe · Barrios bajos','Kobe · Slums','Kobe · Slums'],sol_ko2:['Kobe · Distrito del Loto Blanco','Kobe · White Lotus District','Kobe · Weißer-Lotus-Viertel'],
  sol_iz:['Zona Internacional','International Zone','Internationale Zone'],sol_bh:['Black Hills · Colinas y barrios bajos','Black Hills','Black Hills'],
  sol_ca:['Cathay','Cathay','Cathay'],sol_mo:['Montenegro · Fábricas en ruinas','Montenegro · Ruined factories','Montenegro · Fabrikruinen'],sol_si:['Silesia','Silesia','Silesia']});
const cfcDnName=k=>{const a=CFC_DN[k];return a?TX(a[0],a[1],a[2]):'';};
const cfcTint=(P,age,rnd)=>{const old=['#c9b9a2','#b6a18a','#c8a98c','#a99a86'],nw=['#e2e8ef','#d3dce6','#dde6e0','#e6e0ee'];const L=age>.55?old:nw;return L[Math.floor(rnd()*L.length)%L.length];};
const cfcShade=(h,k)=>new THREE.Color(h).multiplyScalar(k).getStyle();
Object.assign(CF_GEN,{
  apt(g,s,P,rnd){const {w,d,h}=s,tint=cfcTint(P,s.age||0,rnd),dark=cfM('#2a2f38',{metalness:.5,roughness:.6});
    g.add(cfBox(w,h,d,cfFacmat(tint),0,h/2,0,6,12));g.add(cfBox(w+.3,.5,d+.3,dark,0,h+.25,0));
    g.add(cfBox(w*.96,3.1,.12,cfM('#1a2230',{metalness:.5,roughness:.3}),0,1.6,d/2+.05));g.add(cfBox(w*.9,.22,.14,cfNeon(P.neon[(rnd()*3)|0]),0,3.3,d/2+.1));
    if((s.age||0)<.55){for(let y=6;y<h-1;y+=3){g.add(cfBox(w*.82,.14,1.1,dark,0,y,d/2+.55));g.add(cfBox(w*.82,.5,.05,cfM('#8aa0b0',{roughness:.2,metalness:.6}),0,y+.3,d/2+1.08));}}
    else{g.add(cfCyl(.9,.9,1.8,cfM('#6a5a48'),w*.25,h+1.3,-d*.15,10));g.add(cfCyl(.95,.05,.5,cfM('#3a3028'),w*.25,h+2.4,-d*.15,10));g.add(cfBox(.4,1.6,.4,cfM('#7a6a5a'),-w*.3,h+1.3,d*.1));}
    g.add(cfBox(1.6,1,1.4,cfM('#8a9098'),-w*.2,h+1,0));},
  house(g,s,P,rnd){const {w,d}=s,wall=cfM(['#e6d9c3','#d8c7a8','#c9d3c0','#dcc3b0','#cfd6dc'][(rnd()*5)|0],{roughness:.9}),h=3.0+rnd()*1.2,roof=cfM(['#8a3b2e','#5a4a40','#6a5040','#3e4650'][(rnd()*4)|0],{roughness:.7});
    g.add(cfBox(w,h,d,wall,0,h/2,0));g.add(cfHip(w*1.18,d*1.18,2.2+rnd()*.8,roof,h));
    g.add(cfBox(.9,1.9,.1,cfM('#4a3322'),w*.18,.95,d/2+.04));
    for(const x of[-.3,.1]){g.add(cfBox(.9,.9,.1,cfM('#ffd9a0',{emissive:'#ffcf8a',emissiveIntensity:.35}),x*w,h*.6,d/2+.04));}
    g.add(cfBox(.5,1.5,.5,cfM('#8a6a58'),-w*.28,h+1.7,-d*.2));
    if(rnd()<.6)g.add(cfBox(w*.5,2.4,d*.5,cfM('#bdb3a2',{roughness:1}),w*.72,1.2,d*.12));},
  villa(g,s,P,rnd){const {w,d}=s,white=cfM('#f0f0ec',{roughness:.6}),wood=cfM('#8a6a48',{roughness:.7}),glass=cfM('#243344',{metalness:.7,roughness:.15,emissive:'#4a7aa0',emissiveIntensity:.25});
    g.add(cfBox(w*.8,3.2,d*.6,white,0,1.6,0));g.add(cfBox(w*.56,3.0,d*.5,white,w*.1,4.7,-d*.04));g.add(cfBox(w*.84,.3,d*.64,wood,0,3.3,0));g.add(cfBox(w*.6,.3,d*.54,wood,w*.1,6.3,-d*.04));
    g.add(cfBox(w*.5,2.4,.12,glass,-w*.08,1.4,d*.3+.05));g.add(cfBox(w*.36,2.2,.12,glass,w*.1,4.6,d*.21+.05));
    g.add(cfBox(w*.3,2.6,d*.34,cfM('#cfc8b8'),-w*.5,1.3,d*.1));
    const pool=new THREE.Mesh(new THREE.BoxGeometry(w*.5,.12,d*.3),new THREE.MeshStandardMaterial({color:'#3fb6d8',emissive:'#1a7fa8',emissiveIntensity:.7,roughness:.1}));pool.position.set(w*.18,.1,d*.46);g.add(pool);
    g.add(cfBox(w*.56,.16,d*.34,cfM('#d8d6cc'),w*.18,.06,d*.46));},
  shack(g,s,P,rnd){const {w,d,h}=s,wall=cfM(['#8a7a62','#6a7a80','#8a5a48','#7a8a6a','#9a8a50'][(rnd()*5)|0],{roughness:1}),roof=cfM(['#7a4a30','#4a6a72','#5a5a60','#8a3a2a'][(rnd()*4)|0],{roughness:.6,metalness:.4});
    g.add(cfBox(w,h,d,wall,0,h/2,0));const r=cfBox(w*1.15,.14,d*1.15,roof,0,h+.25,0);r.rotation.z=(rnd()-.5)*.25;g.add(r);
    g.add(cfBox(.7,1.5,.08,cfM('#2a2018'),(rnd()-.5)*w*.4,.75,d/2+.04));if(rnd()<.5)g.add(cfBox(.6,.6,.08,cfM('#ffcf8a',{emissive:'#ffcf8a',emissiveIntensity:.5}),w*.28,h*.65,d/2+.04));
    if(rnd()<.4){g.add(cfCyl(.02,.02,2.4,cfM('#555'),w*.3,h+1.4,0,4));}},
  warehouse(g,s,P,rnd){const {w,d,h}=s,wall=cfM(['#8a929a','#7a8088','#9a8a70'][(rnd()*3)|0],{roughness:.8,metalness:.3}),roof=cfM('#5a6068',{roughness:.6,metalness:.5});
    g.add(cfBox(w,h,d,wall,0,h/2,0));for(let i=0;i<3;i++){const t=cfBox(w/3.1,1.4,d*1.02,roof,-w/3+i*w/3,h+.7,0);t.rotation.z=.18;g.add(t);}
    g.add(cfBox(w*.34,h*.62,.14,cfM('#4a5058',{metalness:.5}),-w*.18,h*.31,d/2+.05));g.add(cfBox(w*.2,.35,.16,cfNeon(P.neon[(rnd()*3)|0]),w*.2,h*.8,d/2+.06));
    g.add(cfCyl(.7,.7,h*1.5,cfM('#6a5a50'),w*.38,h*.75+h*.4,-d*.3,10));g.add(cfCyl(1.6,1.6,h*.8,cfM('#aeb4b8',{metalness:.6,roughness:.4}),-w*.55,h*.4,-d*.1,14));}
});
/* disposición de cada parcela según su uso; devuelve true si la ha construido */
/* modelos 3D reales (Meshy, CC0) para los edificios de distrito; si falta alguno se usa el generador procedural */
const CFC_MDL={apt:['bld-brick-apartment','bld-soviet-block','bld_block1','bld-brick-apartment'],aptp:['bld-tenement-abandoned','bld-soviet-block'],shop:['bld_block2','bld_block1'],house:['bld_house1'],villa:['bld_house1'],shack:['bld_shack1'],warehouse:['bld_block3','bld_block2']};
const CFC_TPL={};
function cfcTpl(f){if(f in CFC_TPL)return CFC_TPL[f];let r=null;
  try{const b=mdBytes(f+'.glb');if(!b)throw 0;const root=glbParse(b),g=new THREE.Group();g.add(root);g.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3());root.position.set(-ct.x,-bb.min.y,-ct.z);g.updateMatrixWorld(true);
    if(typeof GFX3==='object'&&CF.r)GFX3.mats(g,CF.r);r={g,sz};}catch(e){r=null;}
  return CFC_TPL[f]=r;}
function cfcModel(grp,name,w,d,h,c,rnd){
  const L=CFC_MDL[name==='apt'&&(c.rich||.5)<.3?'aptp':name];if(!L)return false;
  if(CF.orgOn){if((CF.realN||0)>=80||rnd()>.25)return false;CF.realN=(CF.realN||0)+1;}
  const t=cfcTpl(L[Math.floor(rnd()*L.length)%L.length]);if(!t)return false;
  if(t.reg!==CF.root){t.reg=CF.root;t.g.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(!m)return;if(m.map&&!m.userData.nl){m.userData.nl=1;m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=0;}if(m.userData.nl)CF.win.push({set emissiveIntensity(v){m.emissiveIntensity=v*.2;}});});});}
  const s=t.sz,k=Math.min(w/s.x,d/s.z),tall=name==='apt'||name==='shop'||name==='warehouse'?Math.max(.75,Math.min(2.3,h/(s.y*k))):1,c2=t.g.clone(true);
  c2.scale.set(k,k*tall,k);grp.add(c2);grp.userData.real=1;return true;}
function cfcBuildRes(c,grp,mk,rnd,code,styles,dt){
  const u=c.use;if(!u||u==='old')return false;const P=cfPalOf(code),dc=c.dc||0,H=(a,b,k)=>hash2(c.i,a*7+b,k),add=(st,w,d,h,x,z,age,ry)=>{const b=cfBuilding(st,w,d,h,code,rnd,false);if(age!=null)b.userData.age=age;b.position.set(x,0,z);if(ry)b.rotation.y=ry;grp.add(b);return b;};
  const gen=(name,w,d,h,x,z,ry)=>{const b=new THREE.Group();if(!cfcModel(b,name,w,d,h,c,rnd))CF_GEN[name](b,{w,d,h,age:c.age},P,rnd);b.position.set(x,0,z);if(ry)b.rotation.y=ry;grp.add(b);return b;};
  if(u==='office'){const h=30+rnd()*38*(1-dc*.8),st=rnd()<.7?'tower':(styles[0]||'tower');const b=cfBuilding(st==='tower'?'tower':st,8.4,7.6,h,code,rnd,true);b.position.set(0,0,-.6);grp.add(b);
    if(rnd()<.5)gen('apt',4.4,4.4,10+rnd()*8,-5.8,3.4);return true;}
  if(u==='apt'){const h=15+rnd()*16*(c.rich>.6?1.2:1)*(1-dc*.5),two=rnd()<.45;if(two){gen('apt',6.6,7.6,h,-3.4,-.7);gen('apt',6.2,7.2,h*(.7+rnd()*.3),3.5,-.7);}else gen('apt',9.4,8.4,h,0,-.7);return true;}
  if(u==='shop'){const h=8+rnd()*7;gen('apt',9.4,8.2,h,0,-.7);return true;}
  if(u==='house'||u==='villa'){const lux=u==='villa';
    if(lux){gen('villa',10,8.6,7,0,-.6);}
    else{const n=2+(rnd()<.5?1:0),pos=n===2?[[-3.7,-1.2],[3.7,-1.2]]:[[-3.8,-1.8],[3.8,-1.8],[0,2.6]];pos.forEach(([x,z])=>gen('house',5.2+rnd()*1.2,5+rnd()*1,0,x,z,(rnd()-.5)*.25));}
    const [cx,cz]=[c.wx*CFK,c.wz*CFK];for(let k=0;k<(lux?4:4);k++){const a=H(k,1,11)*6.28,r=4.6+H(k,2,12)*3,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
      const tr=new THREE.Group();tr.add(cfCyl(.2,.28,2.6,cfM('#5a3f28'),0,1.3,0,6));const f=new THREE.Mesh(new THREE.IcosahedronGeometry(1.4,0),cfM('#2f7a3a',{roughness:1}));f.position.y=3.4;f.scale.y=1.2;tr.add(f);tr.position.set(x,.3,z);CF.root.add(tr);}
    return true;}
  if(u==='slum'){const n=5+(rnd()*3|0);for(let k=0;k<n;k++){const a=H(k,3,21)*6.28,r=k?H(k,4,22)*5.2:0,x=Math.cos(a)*r*1.1,z=Math.sin(a)*r*.9-.6,w=2.4+rnd()*2.4,d=2.4+rnd()*2.2,h=2.6+rnd()*(k%3?2.2:4.5);gen('shack',w,d,h,x,z,rnd()*3.14);}return true;}
  if(u==='ind'){const h=4.5+rnd()*2;gen('warehouse',11,8.2,h,0,-.4);return true;}
  return false;
}
/* suelo propio de cada distrito + aviso de entrada */
{const _w=cfBuildWorld;cfBuildWorld=function(){const r=_w.apply(this,arguments);CF.cityMsg=0;CF.dnLast=null;try{const m=CW.m,L={lawn:[],dirt:[],ind:[]};
  m.cells.forEach(c=>{if(c.t!=='res')return;if(c.use==='villa'||c.use==='house')L.lawn.push(c);else if(c.use==='slum')L.dirt.push(c);else if(c.use==='ind')L.ind.push(c);});
  cfTiles(L.lawn,new THREE.MeshStandardMaterial({map:fc3Tex('grass',5,5),color:'#cfe8c4',roughness:1}),.31,.05);
  cfTiles(L.dirt,new THREE.MeshStandardMaterial({color:'#6a5a46',roughness:1}),.31,.05);
  cfTiles(L.ind,new THREE.MeshStandardMaterial({color:'#44484e',roughness:.95}),.31,.05);}catch(e){console.warn('distritos',e);}return r;};}
{const _s=cfStep;cfStep=function(dt){const r=_s.apply(this,arguments);try{if(CW&&CW.m&&CF.on&&!CF.car){const c=cfCell(CW.m,CF.px,CF.pz),k=c&&c.dn;if(!CF.cityMsg&&CW.m.refName){CF.cityMsg=1;if(typeof cfMsg==='function')cfMsg('🏙️ '+CW.m.refName,2600);}else if(k&&k!==CF.dnLast){CF.dnLast=k;if(typeof cfMsg==='function')cfMsg('📍 '+cfcDnName(k),2200);}}}catch(e){}return r;};}
