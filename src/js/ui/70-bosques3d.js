/* ================= bosques del mapa 3D con modelos ================= */
/* Cada casilla de bosque ligero (lw) o denso (hw) lleva un modelo según el bioma; hasta que carga, se ven los conos de siempre.
   [archivo, árboles sueltos (n>0: se colocan n copias pequeñas) o 0 = parche que llena la casilla] */
const FRS3={
  tem:{lw:[['tree-birch.glb',2]],hw:[['tree-grove.glb',0],['tree-pines.glb',0]]},
  alt:{lw:[['tree-pines.glb',0]],hw:[['tree-pines.glb',0],['tree-grove.glb',0]]},
  arc:{lw:[['tree-bare.glb',0],['tree-pines.glb',0]],hw:[['tree-pines.glb',0]]},
  des:{lw:[['tree-bare.glb',0]],hw:[['tree-bare.glb',0]]},
  vol:{lw:[['tree-bare.glb',0]],hw:[['tree-bare.glb',0]]},
  pan:{lw:[['tree-swamp.glb',0]],hw:[['tree-enchanted.glb',0],['tree-swamp.glb',0]]}
};
const frs3List=(t,b)=>((FRS3[b]||FRS3.tem)[t])||null;
function frs3Has(t,b){
  if(typeof mdOff==='function'&&mdOff())return false;
  const L=frs3List(t,b);if(!L)return false;
  let ok=true;for(const [f] of L)if(!bld3Tpl(f))ok=false;
  return ok;
}
function frs3Dims(f,t){let d=BLD3D[f];if(!d){t.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(t).getSize(new THREE.Vector3());d=BLD3D[f]={x:s.x,y:s.y,z:s.z};}return d;}
function frs3Put(o,f,tl,wd,vy,rot,ox,oz,y0){
  const d=frs3Dims(f,tl),s=wd/Math.max(d.x,d.z),c=tl.clone(true);c.scale.set(s,s*vy,s);c.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;}});
  const w=new THREE.Group();w.add(c);w.rotation.y=rot;const g=new THREE.Group();g.add(w);g.position.set(o.px+ox,y0,o.pz+oz);R3.map.add(g);
}
function frs3Build(hexes,biome){
  if(typeof mdOff==='function'&&mdOff())return;
  for(const o of hexes){
    if(o.t!=='lw'&&o.t!=='hw')continue;const L=frs3List(o.t,biome);if(!L||!frs3Has(o.t,biome))continue;
    const [f,n]=L[Math.floor(hash2(o.q,o.r,31)*L.length)%L.length],tl=bld3Tpl(f),hw=o.t==='hw',y0=R3.hf?R3.hf.hAt(o,0,0):o.h;
    if(n){for(let i=0;i<n+(hw?1:0);i++){const a=hash2(o.q,o.r,40+i)*6.283,r=.28+hash2(o.q,o.r,50+i)*.32;
        frs3Put(o,f,tl,.9+hash2(o.q,o.r,60+i)*.4,1,hash2(o.q,o.r,70+i)*6.283,Math.cos(a)*r,Math.sin(a)*r,R3.hf?R3.hf.hAt(o,Math.cos(a)*r,Math.sin(a)*r):y0);}}
    else frs3Put(o,f,tl,hw?1.75:1.4,hw?1.25:1,hash2(o.q,o.r,33)*6.283,0,0,y0);
  }
}
