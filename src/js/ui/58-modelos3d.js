/* ================= modelos glTF en la batalla 3D =================
   Dos niveles: "full" (archivos models/full/*.glb, cuando el juego se abre desde iniciar.bat/.sh o un servidor) y "light"
   (versión ligera incrustada en el HTML, funciona también en el artefacto publicado). Si no hay modelo, se usan las cajas de siempre. */
const MD3={tpl:new Map(),pend:new Map(),noFull:false,fails:new Set(),ver:0};
const MDYAW={mechs:Math.PI/2,vehicles:Math.PI,turrets:Math.PI};   // los modelos miran a +Z (mechs) o -X (resto); la batalla mira a +X
function mdOff(){try{return localStorage.getItem('bt_models3d')==='off';}catch(e){return false;}}
function mdBtn(){return `<div class="btns"><button class="btn" data-act="mdtoggle">${TX('Modelos 3D','3D models','3D-Modelle')}: ${mdOff()?TX('no','off','aus'):TX('sí','on','an')}</button></div>`;}
ACT.mdtoggle=function(){try{localStorage.setItem('bt_models3d',mdOff()?'on':'off');}catch(e){}MD3.ver++;if(typeof R3!=='undefined')for(const e of R3.U.values())e.key='';closeModal();if(typeof draw==='function')draw();};
function mdKey(u){
  if(!u||!u.d||typeof MODEL_MAP==='undefined')return null;
  if(u.kind==='veh'){const k=Object.keys(VEHS).find(x=>VEHS[x]===u.d);if(!k)return null;const c=u.d.mv==='tu'?'turrets':'vehicles';const f=(MODEL_MAP[c]||{})[k];return f?{f,c}:null;}
  if(u.kind==='inf')return null;
  const k=Object.keys(MECHS).find(x=>MECHS[x]===u.d);const f=k&&((MODEL_MAP.mechs||{})[k]||(u.d.custom&&u.d.skin)||null);return f?{f,c:'mechs'}:null;
}
/* ---- lector mínimo de GLB (mallas estáticas, texturas incrustadas, jerarquía de nodos) ---- */
function glbParse(buf){
  const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('glb');
  let off=12,J=null,BIN=null;
  while(off<buf.byteLength){const len=dv.getUint32(off,true),ty=dv.getUint32(off+4,true);const d=buf.slice(off+8,off+8+len);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(d));else if(ty===0x004E4942)BIN=d;off+=8+len;}
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const acc=i=>{const a=J.accessors[i],bv=J.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],es=T.BYTES_PER_ELEMENT*n,st=bv.byteStride||es,o=(bv.byteOffset||0)+(a.byteOffset||0);
    if(st===es)return new T(BIN.slice(o,o+a.count*es));const out=new T(a.count*n),src=new Uint8Array(BIN);for(let k=0;k<a.count;k++){const sl=src.slice(o+k*st,o+k*st+es);out.set(new T(sl.buffer),k*n);}return out;};
  const texs={};
  const tex=i=>{if(i==null)return null;if(texs[i])return texs[i];const t=J.textures[i],im=J.images[t.source],bv=J.bufferViews[im.bufferView];
    const blob=new Blob([BIN.slice(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)],{type:im.mimeType||'image/jpeg'});
    const img=new Image();const tx=new THREE.Texture(img);tx.flipY=false;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;
    img.onload=()=>{tx.needsUpdate=true;if(typeof MD3!=='undefined')MD3.redraw();};img.src=URL.createObjectURL(blob);return(texs[i]=tx);};
  const mats={};
  const mat=i=>{const k=i==null?-1:i;if(mats[k])return mats[k];const m=i==null?{}:J.materials[i],p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];
    const M=new THREE.MeshStandardMaterial({color:new THREE.Color(c[0],c[1],c[2]),roughness:p.roughnessFactor!=null?Math.max(.55,p.roughnessFactor):.7,metalness:Math.min(.3,p.metallicFactor||0)});
    if(p.baseColorTexture){M.map=tex(p.baseColorTexture.index);M.color.set(0xffffff);}
    if(c[3]<1){M.transparent=true;M.opacity=c[3];}if(m.emissiveFactor&&m.emissiveFactor.some(x=>x>0)){M.emissive=new THREE.Color(m.emissiveFactor[0],m.emissiveFactor[1],m.emissiveFactor[2]);}
    return(mats[k]=M);};
  const meshCache={};
  const mesh=i=>{if(meshCache[i])return meshCache[i];const g=new THREE.Group();for(const p of J.meshes[i].primitives){if(p.mode!=null&&p.mode!==4)continue;
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(acc(p.attributes.POSITION),3));
      if(p.attributes.NORMAL)geo.setAttribute('normal',new THREE.BufferAttribute(acc(p.attributes.NORMAL),3));
      if(p.attributes.TEXCOORD_0){const a=J.accessors[p.attributes.TEXCOORD_0];let u=acc(p.attributes.TEXCOORD_0);if(a.componentType!==5126){const s=a.componentType===5123?65535:255;u=Float32Array.from(u,v=>v/s);}geo.setAttribute('uv',new THREE.BufferAttribute(u,2));}
      if(p.indices!=null)geo.setIndex(new THREE.BufferAttribute(acc(p.indices),1));
      if(!p.attributes.NORMAL)geo.computeVertexNormals();geo.userData.keep=1;
      g.add(new THREE.Mesh(geo,mat(p.material)));}
    return(meshCache[i]=g);};
  const node=i=>{const n=J.nodes[i],o=new THREE.Group();
    if(n.matrix)o.matrix.fromArray(n.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale);
    else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
    if(n.mesh!=null)for(const c of mesh(n.mesh).children)o.add(new THREE.Mesh(c.geometry,c.material));
    for(const c of n.children||[])o.add(node(c));return o;};
  const root=new THREE.Group();for(const i of J.scenes[J.scene||0].nodes)root.add(node(i));return root;
}
/* normaliza: suelo en y=0, centrado, mira a +X, altura 1 (mechs) o mayor lado horizontal 1 (resto) */
function mdNorm(root,cat){
  const w=new THREE.Group(),inner=new THREE.Group();inner.rotation.y=MDYAW[cat];inner.add(root);w.add(inner);w.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(w),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
  const dim=cat==='mechs'?sz.y:Math.max(sz.x,sz.z),s=1/Math.max(dim,1e-6);
  const fit=new THREE.Group();fit.add(w);w.position.set(-c.x,-b.min.y,-c.z);fit.scale.setScalar(s);
  fit.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  const out=new THREE.Group();out.add(fit);out.userData.dim=cat==='mechs'?sz.y*s:Math.max(sz.x,sz.z)*s;return out;
}
MD3.redraw=function(){for(const e of(typeof R3!=='undefined'?R3.U.values():[]))e.key='';if(typeof B!=='undefined'&&B&&typeof draw==='function'){try{draw();}catch(x){}}};
function mdBytes(f){const l=typeof MODELS_LIGHT!=='undefined'&&MODELS_LIGHT[f];if(!l)return null;const s=atob(l),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
async function mdFetch(f){
  if(!MD3.noFull&&typeof location!=='undefined'&&/^https?:/.test(location.protocol)){
    try{const r=await fetch('models/full/'+f);if(r.ok&&/octet|gltf|binary/.test(r.headers.get('content-type')||'application/octet-stream'))return await r.arrayBuffer();MD3.noFull=true;}catch(e){MD3.noFull=true;}
  }
  return mdBytes(f);
}
function mdLoad(f,cat){
  const k=f+'|'+cat;if(MD3.tpl.has(k)||MD3.pend.has(k)||MD3.fails.has(k))return;
  MD3.pend.set(k,mdFetch(f).then(b=>{if(!b)throw 0;MD3.tpl.set(k,mdNorm(glbParse(b),cat));}).catch(()=>{MD3.fails.add(k);}).then(()=>{MD3.pend.delete(k);MD3.redraw();}));
}
/* instancia para una unidad, o null si aún no está cargado / no hay modelo */
function mdInst(u,ud){
  if(mdOff())return null;const m=mdKey(u);if(!m)return null;
  const k=m.f+'|'+m.c,t=MD3.tpl.get(k);if(!t){mdLoad(m.f,m.c);return null;}
  const s=ud.s||1,target=m.c==='mechs'?ud.h:m.c==='turrets'?1.2*s:1.5*s;
  const c=t.clone(true);c.scale.setScalar(target);
  const g=new THREE.Group();g.add(c);g.userData={s,h:m.c==='mechs'?ud.h:Math.max(ud.h*.5,target*.5),torso:null,model:1};return g;
}
{const _u3=unit3;unit3=function(u,base,wreck){const g=_u3(u,base,wreck);if(wreck||u.kind==='inf')return g;return mdInst(u,g.userData)||g;};}
/* precarga los modelos de la batalla */
{const _bb=buildBattle;buildBattle=function(){const r=_bb.apply(this,arguments);try{if(B&&!mdOff())for(const u of B.units){const m=mdKey(u);if(m)mdLoad(m.f,m.c);}}catch(e){}return r;};}
