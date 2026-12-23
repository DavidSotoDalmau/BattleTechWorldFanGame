/* Edificios 3D realistas (Meshy, CC0) por estilo cultural: bld_<estilo><n>.glb, reducidos con tools/bake-glb.py.
   Sustituyen al generador procedural en los edificios principales; si falta el modelo se usa el procedural. */
const BLD_N={pagoda:3,castle:4,colon:4,dome:3,tower:4,block:3};
const BLD_YAW={};   /* corrección de giro (rad) para que la fachada mire a +z: bld_<estilo><n> */
const BLD_TPL={};
function cfBldTpl(key){
  if(key in BLD_TPL)return BLD_TPL[key];
  let r=null;
  try{const f='bld_'+key+'.glb',b=mdBytes(f);if(!b)throw 0;const root=glbParse(b),g=new THREE.Group();g.add(root);g.rotation.y=BLD_YAW[key]||0;g.updateMatrixWorld(true);
    const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3());root.position.set(-ct.x,-bb.min.y,-ct.z);g.updateMatrixWorld(true);
    if(typeof GFX3==='object'&&CF.r)GFX3.mats(g,CF.r);r={g,sz};}catch(e){r=null;}
  return BLD_TPL[key]=r;
}
const _cfBuildingR=cfBuilding;
cfBuilding=function(style0,w,d,h,code,rnd,real){
  const style=style0;
  if(real&&CF.orgOn){if((CF.realN||0)>=80||rnd()>.25)real=false;else CF.realN=(CF.realN||0)+1;}
  if(real&&BLD_N[style]){
    const t=cfBldTpl(style+(1+Math.floor(rnd()*BLD_N[style])%BLD_N[style]));
    if(t){if(t.reg!==CF.root){t.reg=CF.root;t.g.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>{if(m&&m.map&&!m.userData.nl){m.userData.nl=1;m.emissiveMap=m.map;m.emissive=new THREE.Color(0xffffff);m.emissiveIntensity=0;CF.win.push({set emissiveIntensity(v){m.emissiveIntensity=v*.2;}});}else if(m&&m.userData.nl)CF.win.push({set emissiveIntensity(v){m.emissiveIntensity=v*.2;}});});});}
      const s=t.sz,grp=new THREE.Group();let k=Math.min(w*1.2/s.x,d*1.2/s.z);
      if(style==='tower')k=Math.min(k,h*1.3/s.y);else k=Math.min(k,(h*1.5+6)/s.y);
      const c=t.g.clone(true);c.scale.setScalar(k);grp.add(c);grp.userData.real=1;return grp;}
  }
  return _cfBuildingR(style0,w,d,h,code,rnd);
};
