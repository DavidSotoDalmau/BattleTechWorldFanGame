/* ================= carreteras del mapa 3D con modelos ================= */
/* Las piezas van rectas, alineadas con los ejes del mapa (norte-sur / este-oeste), sin forzarlas a la forma del hexágono.
   Cada casilla mira por qué lados llega carretera (N, S, E, O) y elige: 1-2 opuestos = recta, 2 en ángulo = curva, 3 = T, 4 = cruce.
   Las piezas llevan sus propias marcas; sin modelo cargado se usan las rayas. */
const RD3={s:['road-straight.glb','road-straight-green.glb'],x:['road-cross.glb'],t:['road-t.glb'],c:['road-curve.glb']};
const RD3L={c:[90,0],t:[180,0,90],x:[-90,90,0,180]};   // lados (ángulo en grado, norte = -90) por los que sale cada pieza tal como viene en su archivo
function rd3Place(o,A,zc){
  if(typeof mdOff==='function'&&mdOff())return false;
  const W=[];if(A.N)W.push(-90);if(A.S)W.push(90);if(A.E)W.push(0);if(A.W)W.push(180);
  if(!W.length)return false;
  let key,th=0,len=1.4;
  if(W.length===1||(W.length===2&&Math.abs(W[0]-W[1])===180)){key='s';const horiz=W[0]===0||W[0]===180;th=horiz?Math.PI/2:0;len=horiz?2.2:2.4;}
  else{
    key=W.length===2?'c':W.length===3?'t':'x';
    if(key!=='x'){let ok=false;for(let k=0;k<4&&!ok;k++){const m=RD3L[key].map(a=>(((a-k*90)%360)+540)%360-180).sort((a,b)=>a-b),w=W.map(a=>((a+540)%360)-180).sort((a,b)=>a-b);if(m.length===w.length&&m.every((v,i)=>v===w[i])){th=k*Math.PI/2;ok=true;}}}
  }
  const list=RD3[key],f=list[key==='s'&&hash2(o.q,o.r,31)>.85?1:0],t=bld3Tpl(f);if(!t)return false;
  const d=frs3Dims(f,t),c=t.clone(true);
  if(key==='s'){const sz=len/d.z,sx=.62/d.x;c.scale.set(sx,sx,sz);}   // recta: largo completo, ancho estrecho (las piezas se solapan para no dejar huecos con los cruces)
  else{const s=len/Math.max(d.x,d.z);c.scale.set(s,s,s);}c.traverse(x=>{if(x.isMesh)x.receiveShadow=true;});
  const w=new THREE.Group();w.add(c);w.rotation.y=th;
  const z=o.pz+(zc!=null?zc-o.pz:0);
  const g=new THREE.Group();g.add(w);g.position.set(o.px,(R3.hf?R3.hf.hAt(o,0,z-o.pz):o.h)-.02+(key==='s'?hash2(o.q,o.r,5)*.005:.012),z);R3.map.add(g);return true;
}
