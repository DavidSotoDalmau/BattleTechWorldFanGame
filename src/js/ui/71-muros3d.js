/* ================= muros de las bases con modelos ================= */
/* El tipo de muro (ligero, medio, pesado, reforzado) decide el modelo y la altura; la pieza se orienta siguiendo el muro (hacia sus vecinos). Sin modelo cargado se ve el bloque con almenas de siempre */
const WAL3={bl:['wall-brick-barbed.glb','wall-stair.glb','wall-pr-short.glb'],bm:['wall-stone.glb','wall-concrete.glb','wall-pr-straight.glb'],bh:['wall-ironclad.glb','wall-fortress.glb'],bx:['wall-fortress.glb','wall-bastion.glb']};
const WAL3H={bl:.55,bm:.8,bh:1.05,bx:1.3};
function wal3Place(o,m,hxm){
  if(typeof mdOff==='function'&&mdOff())return null;
  const L=WAL3[o.t];if(!L)return null;
  const f=L[Math.floor(hash2(o.q,o.r,13)*L.length)%L.length],t=bld3Tpl(f);if(!t)return null;
  const ns=DIRS.map(d=>{const k=hk(o.q+d[0],o.r+d[1]);return m.bd&&m.bd[k]&&m.bd[k].wall?hxm.get(k):null;}).filter(Boolean);
  let ang=hash2(o.q,o.r,7)*Math.PI;
  if(ns.length>=2){let best=-1,pa=null;for(let i=0;i<ns.length;i++)for(let j=i+1;j<ns.length;j++){const d=Math.hypot(ns[i].px-ns[j].px,ns[i].pz-ns[j].pz);if(d>best){best=d;pa=[ns[i],ns[j]];}}ang=Math.atan2(pa[1].pz-pa[0].pz,pa[1].px-pa[0].px);}
  else if(ns.length===1)ang=Math.atan2(ns[0].pz-o.pz,ns[0].px-o.px);
  const d=frs3Dims(f,t),longX=d.x>=d.z,len=Math.max(d.x,d.z),th=longX?d.z:d.x;let sc=1.75/len;if(th*sc>1.1)sc=1.1/th;
  const vy=clamp(WAL3H[o.t]/(d.y*sc),.6,1.8),c=t.clone(true);c.scale.set(sc,sc*vy,sc);c.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;}});
  const w=new THREE.Group();w.add(c);w.rotation.y=-ang+(longX?0:Math.PI/2);
  const g=new THREE.Group();g.add(w);g.position.set(o.px,R3.hf?R3.hf.hAt(o,0,0):o.h,o.pz);R3.lastWal=[o.px,o.pz];return g;
}
