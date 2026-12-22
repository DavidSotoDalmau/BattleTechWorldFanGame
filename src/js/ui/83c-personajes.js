/* ====== PERSONAJES ANIMADOS (GLB con esqueleto) ======
   Lector mínimo de glTF con huesos y animaciones (el lector de modelos estáticos no los admite). Una plantilla se carga una vez
   (models/light/npc_civil.glb, incrustado) y cada persona es un clon con su propio esqueleto y su AnimationMixer. */
const CHAR={m:{}};  /* por modelo: {tpl,clips,pend,fail,wait} */
const CHAR_FILE={civil:'npc_civil.glb',mercader:'npc_mercader.glb',piloto:'npc_piloto.glb',veterano:'npc_veterano.glb',subastador:'npc_subastador.glb',tecnico:'npc_tecnico.glb',empleada:'npc_empleada.glb',guardiad:'npc_guardiad.glb',guardiai:'npc_guardiai.glb',inspectora:'npc_inspectora.glb',postora:'npc_postora.glb',postorp:'npc_postorp.glb',postorr:'npc_postorr.glb'};
const charM=k=>CHAR.m[k]||(CHAR.m[k]={tpl:null,clips:null,pend:false,fail:false,wait:[]});
function charParse(buf){
  const dv=new DataView(buf);let off=12,J=null,BIN=null;
  while(off<buf.byteLength){const len=dv.getUint32(off,true),ty=dv.getUint32(off+4,true),d=buf.slice(off+8,off+8+len);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(d));else if(ty===0x004E4942)BIN=d;off+=8+len;}
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
  const acc=i=>{const a=J.accessors[i],bv=J.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],es=T.BYTES_PER_ELEMENT*n,st=bv.byteStride||es,o=(bv.byteOffset||0)+(a.byteOffset||0);
    if(st===es)return new T(BIN.slice(o,o+a.count*es));const out=new T(a.count*n),src=new Uint8Array(BIN);for(let k=0;k<a.count;k++)out.set(new T(src.slice(o+k*st,o+k*st+es).buffer),k*n);return out;};
  const texs={},tex=(i,srgb)=>{if(i==null)return null;const k=i+'|'+srgb;if(texs[k])return texs[k];const t=J.textures[i],im=J.images[t.source],bv=J.bufferViews[im.bufferView];
    const img=new Image(),tx=new THREE.Texture(img);tx.flipY=false;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;if(srgb)tx.encoding=THREE.sRGBEncoding;
    img.onload=()=>{tx.needsUpdate=true;};img.src=URL.createObjectURL(new Blob([BIN.slice(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)],{type:im.mimeType||'image/jpeg'}));return(texs[k]=tx);};
  const skin=J.skins[0],isJ=new Set(skin.joints),objs=J.nodes.map((n,i)=>{const o=isJ.has(i)?new THREE.Bone():new THREE.Object3D();o.name='n'+i;
    if(n.matrix){const m=new THREE.Matrix4().fromArray(n.matrix);m.decompose(o.position,o.quaternion,o.scale);}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}return o;});
  J.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>objs[i].add(objs[c])));
  const root=new THREE.Group();J.scenes[J.scene||0].nodes.forEach(i=>root.add(objs[i]));
  const meshes=[];
  J.nodes.forEach((n,i)=>{if(n.mesh==null)return;for(const p of J.meshes[n.mesh].primitives){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(acc(p.attributes.POSITION),3));if(p.attributes.NORMAL)g.setAttribute('normal',new THREE.BufferAttribute(acc(p.attributes.NORMAL),3));else;
    if(p.attributes.TEXCOORD_0)g.setAttribute('uv',new THREE.BufferAttribute(acc(p.attributes.TEXCOORD_0),2));
    if(p.attributes.JOINTS_0==null){/* pieza rígida (p. ej. la paleta): malla normal colgada de su nodo */
      if(!p.attributes.NORMAL)g.computeVertexNormals();if(p.indices!=null)g.setIndex(new THREE.BufferAttribute(Uint32Array.from(acc(p.indices)),1));
      const m0=J.materials[p.material||0],pb0=m0.pbrMetallicRoughness||{},bc=pb0.baseColorFactor||[1,1,1,1];
      const M0=new THREE.MeshStandardMaterial({color:new THREE.Color(bc[0],bc[1],bc[2]),roughness:pb0.roughnessFactor==null?.7:pb0.roughnessFactor,metalness:pb0.metallicFactor==null?0:pb0.metallicFactor,side:THREE.DoubleSide});
      const rm=new THREE.Mesh(g,M0);rm.userData.rigid=1;objs[i].add(rm);continue;}
    const ja=acc(p.attributes.JOINTS_0),wa=J.accessors[p.attributes.WEIGHTS_0],wr=acc(p.attributes.WEIGHTS_0);
    g.setAttribute('skinIndex',new THREE.BufferAttribute(Uint16Array.from(ja),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(wa.componentType===5126?wr:Float32Array.from(wr,v=>v/(wa.componentType===5123?65535:255)),4));
    if(p.indices!=null)g.setIndex(new THREE.BufferAttribute(Uint32Array.from(acc(p.indices)),1));if(!p.attributes.NORMAL)g.computeVertexNormals();
    const m=J.materials[p.material||0],pb=m.pbrMetallicRoughness||{};
    const M=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:0,side:m.doubleSided?THREE.DoubleSide:THREE.FrontSide});
    if(pb.baseColorTexture)M.map=tex(pb.baseColorTexture.index,true);if(m.normalTexture){M.normalMap=tex(m.normalTexture.index,false);M.normalScale=new THREE.Vector2(.8,.8);}
    const sm=new THREE.SkinnedMesh(g,M);sm.frustumCulled=false;sm.name='skin'+i;root.add(sm);meshes.push([sm,i]);}});
  root.updateMatrixWorld(true);
  const ib=acc(skin.inverseBindMatrices),bones=skin.joints.map(j=>objs[j]),inv=skin.joints.map((_,k)=>new THREE.Matrix4().fromArray(ib,k*16));
  for(const [sm] of meshes)sm.bind(new THREE.Skeleton(bones,inv),sm.matrixWorld);
  const clips={};
  for(const a of J.animations||[]){const tr=[];
    for(const c of a.channels){const s=a.samplers[c.sampler],t=acc(s.input),v=acc(s.output),nm='n'+c.target.node+'.';
      if(c.target.path==='translation')tr.push(new THREE.VectorKeyframeTrack(nm+'position',t,v));else if(c.target.path==='rotation')tr.push(new THREE.QuaternionKeyframeTrack(nm+'quaternion',t,v));else if(c.target.path==='scale')tr.push(new THREE.VectorKeyframeTrack(nm+'scale',t,v));}
    clips[a.name]=new THREE.AnimationClip(a.name,-1,tr);}
  return {root,clips,height:1.9,J};
}
/* SkeletonUtils.clone mínimo */
function charClone(src){
  const sl=new Map(),cl=new Map(),clone=src.clone();
  const par=(a,b)=>{sl.set(b,a);cl.set(a,b);for(let i=0;i<a.children.length;i++)par(a.children[i],b.children[i]);};par(src,clone);
  clone.traverse(n=>{if(!n.isSkinnedMesh)return;const s=sl.get(n);n.skeleton=s.skeleton.clone();n.bindMatrix.copy(s.bindMatrix);n.skeleton.bones=s.skeleton.bones.map(b=>cl.get(b));n.bind(n.skeleton,n.bindMatrix);n.material=n.material.clone();});
  return clone;
}
/* carga la plantilla de un modelo una vez; llama a cb cuando está lista (o nunca si no hay modelo) */
function charLoad(k,cb){
  const m=charM(k);if(m.tpl){cb();return;}if(m.fail)return;m.wait.push(cb);if(m.pend)return;m.pend=true;
  setTimeout(()=>{try{const b=typeof mdBytes==='function'&&mdBytes(CHAR_FILE[k]);if(!b)throw 0;const r=charParse(b.buffer?b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength):b);m.tpl=r.root;m.clips=r.clips;m.J=r.J;try{if(typeof cc0Retarget==='function')Object.assign(m.clips,cc0Retarget(r.J));}catch(e){m.cc0err=String(e&&e.stack||e);}}catch(e){m.fail=true;m.wait=[];return;}
    const w=m.wait;m.wait=[];w.forEach(f=>{try{f();}catch(e){}});},30);
}
/* una persona animada: anim ∈ sit | crouch | walk | stand; tint multiplica la ropa/piel; devuelve el grupo con .userData.mix/.act */
function charSpawn(k,anim,tint,scale){
  const M=charM(k),g=new THREE.Group(),m=charClone(M.tpl),s=(scale||.93);m.scale.setScalar(s);g.add(m);
  if(tint)m.traverse(o=>{if(o.isSkinnedMesh&&o.material&&o.material.color)o.material.color.set(tint);});
  const mix=new THREE.AnimationMixer(m),acts={};for(const n in M.clips)acts[n]=mix.clipAction(M.clips[n]);
  g.userData.mix=mix;g.userData.acts=acts;g.userData.body=m;
  charPlay(g,anim,Math.random()*4);return g;
}
const CHAR_ANIM={arms:'Sit_on_Chair_Arms_Crossed',clap:'Sitting_Clap',sit:'Chair_Sit_Idle_M',crouch:'CrouchLookAroundBow',walk:'Walking',run:'Running',cheer:'Seated_Fist_Pump'};
function charPlay(g,anim,t0,once){
  const a=g.userData.acts,name=CHAR_ANIM[anim];let act=(anim==='cheer'&&a.levantar_paleta)||a[name]||(anim==='arms'||anim==='clap'||anim==='sit'?(a.Chair_Sit_Idle_M||a.idle_sentado||a.Sit_Cross_Legged):null);
  if(anim==='stand'&&a.idle_de_pie){act=a.idle_de_pie;act.reset();act.play();}
  else if(anim==='stand'&&a.cc0_idle){act=a.cc0_idle;act.reset();act.play();if(t0)act.time=t0%Math.max(.1,act.getClip().duration);}
  else if(anim==='stand'){act=a.Walking;act.reset();act.play();act.time=.26;act.paused=true;}
  else if(act){act.reset();act.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);act.clampWhenFinished=!!once;act.play();if(t0)act.time=t0%Math.max(.1,act.getClip().duration);}
  if(g.userData.cur&&g.userData.cur!==act)g.userData.cur.fadeOut(.25);if(act&&g.userData.cur!==act)act.fadeIn(.25);g.userData.cur=act;
}
