/* ================= fuego y humo del mapa 3D con modelos (árbol en llamas, nubes de humo) ================= */
const FX3={fire:['tree-fire.glb'],smoke:['smoke-inferno.glb','smoke-thunder.glb']};
/* devuelve un grupo con el modelo ajustado a la casilla (o null si aún no ha cargado: se usa entonces el hexágono de color) */
function fx3Make(kind,q,r){
  if(typeof mdOff==='function'&&mdOff())return null;
  const list=FX3[kind],f=list[Math.floor(hash2(q,r,41)*list.length)%list.length],t=bld3Tpl(f);if(!t)return null;
  let d=BLD3D[f];if(!d){t.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(t).getSize(new THREE.Vector3());d=BLD3D[f]={x:s.x,y:s.y,z:s.z};}
  const c=t.clone(true),fire=kind==='fire',tw=fire?1.0:1.5,th=fire?1.35:1.0,k=Math.min(tw/Math.max(d.x,d.z),th/d.y);
  c.scale.setScalar(k*(.9+.2*hash2(q,r,43)));
  c.traverse(x=>{if(!x.isMesh)return;x.castShadow=false;x.receiveShadow=false;
    const ms=(Array.isArray(x.material)?x.material:[x.material]).map(m=>{const n=m.clone();
      if(fire){n.emissive=new THREE.Color('#ff6a1a');n.emissiveIntensity=.55;}
      else{n.transparent=true;n.opacity=.62;n.depthWrite=false;}return n;});
    x.material=Array.isArray(x.material)?ms:ms[0];});
  const g=new THREE.Group();g.add(c);g.rotation.y=hash2(q,r,47)*Math.PI*2;return g;
}
