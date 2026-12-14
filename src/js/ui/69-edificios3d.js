/* ================= edificios y ruinas del mapa 3D con modelos ================= */
/* Sustituyen a los bloques con ventanas: el modelo se ajusta a la casilla y se estira en altura según el nivel del edificio (la altura que cuenta para la línea de visión no cambia) */
const BLD3={bl:['bld-tenement-abandoned.glb'],bm:['bld-tenement-abandoned.glb','bld-brick-apartment.glb'],bh:['bld-brick-apartment.glb','bld-soviet-block.glb','bunker-open.glb'],bx:['bld-soviet-block.glb','bunker-1.glb'],ru:['bld-rust-ruins.glb']};
const BLD3W={},BLD3D={};
let BLD3T=0;
/* varios modelos de decorado terminan de cargar casi a la vez: el mapa se reconstruye una sola vez, cuando ya no queda ninguno pendiente. El decorado usa siempre la versión ligera (se repite decenas de veces) */
function bld3Later(){clearTimeout(BLD3T);BLD3T=setTimeout(()=>{if([...MD3.pend.keys()].some(k=>/\|bld$/.test(k))){bld3Later();return;}if(typeof R3!=='undefined'&&R3)R3.mapKey='';if(typeof B!=='undefined'&&B&&typeof draw==='function'){try{draw();}catch(e){}}},120);}
function bld3Tpl(f){
  const k=f+'|bld',t=MD3.tpl.get(k);
  if(t)return t;
  if(MD3.fails.has(k))return null;
  mdLoad(f,'bld');const p=MD3.pend.get(k);
  if(p&&!BLD3W[f]){BLD3W[f]=1;p.then(()=>{BLD3W[f]=0;bld3Later();});}
  return null;
}
const bld3Has=t=>!(typeof mdOff==='function'&&mdOff())&&!!(BLD3[t]&&BLD3[t].every(f=>MD3.tpl.has(f+'|bld')));
function bld3Place(o,list,hh,ruin){
  const f=list[Math.floor(hash2(o.q,o.r,17)*list.length)%list.length],t=bld3Tpl(f);if(!t)return null;
  let d=BLD3D[f];if(!d){t.updateMatrixWorld(true);const s=new THREE.Box3().setFromObject(t).getSize(new THREE.Vector3());d=BLD3D[f]={x:s.x,y:s.y,z:s.z};}
  const W=1.5,D=1.35,f0=Math.min(W/d.x,D/d.z),f90=Math.min(W/d.z,D/d.x),r90=f90>f0*1.05,fs=r90?f90:f0,nat=d.y*fs,vy=ruin?.6:clamp(hh/nat,.6,1.7);
  const c=t.clone(true);c.scale.set(fs,fs*vy,fs);c.traverse(x=>{if(x.isMesh){x.castShadow=x.receiveShadow=true;}});
  const w=new THREE.Group();w.add(c);w.rotation.y=(r90?Math.PI/2:0)+(hash2(o.q,o.r,23)>.5?Math.PI:0);
  const g=new THREE.Group();g.add(w);g.position.set(o.px,o.h,o.pz);g.userData.h=nat*vy;return g;
}
function bld3Model(o,hh){
  if(typeof mdOff==='function'&&mdOff())return null;
  const list=BLD3[o.t];return list?bld3Place(o,list,hh,false):null;
}
function bld3Ruins(hexes){
  if(typeof mdOff==='function'&&mdOff())return;
  for(const o of hexes)if(o.t==='ru'){const g=bld3Place(o,BLD3.ru,1,true);if(g)R3.map.add(g);}
}
