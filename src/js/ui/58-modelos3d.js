/* ================= modelos glTF en la batalla 3D =================
   Dos niveles: "full" (archivos models/full/*.glb, cuando el juego se abre desde iniciar.bat/.sh o un servidor) y "light"
   (versión ligera incrustada en el HTML, funciona también en el artefacto publicado). Si no hay modelo, se usan las cajas de siempre. */
const MD3={tpl:new Map(),pend:new Map(),noFull:false,fails:new Set(),ver:0};
const MDYAW={mechs:Math.PI/2,vehicles:Math.PI,turrets:Math.PI,aero:Math.PI};   // los modelos miran a +Z (mechs) o -X (resto); la batalla mira a +X
function mdOff(){try{return localStorage.getItem('bt_models3d')==='off';}catch(e){return false;}}
function mdBtn(){return `<div class="btns"><button class="btn" data-act="mdtoggle">${TX('Modelos 3D','3D models','3D-Modelle')}: ${mdOff()?TX('no','off','aus'):TX('sí','on','an')}</button></div>`;}
ACT.mdtoggle=function(){try{localStorage.setItem('bt_models3d',mdOff()?'on':'off');}catch(e){}MD3.ver++;if(typeof R3!=='undefined')for(const e of R3.U.values())e.key='';closeModal();if(typeof draw==='function')draw();};
/* modelo de reserva: lo que no tiene modelo propio recibe uno al azar (fijo por chasis) entre los de peso parecido; vehículos: del mismo tipo (aerodeslizador/oruga) */
const MDFB=new Map();
function mdHash(str){let h=2166136261;for(const ch of String(str)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function mdWClass(t){return t<=35?0:t<=55?1:t<=75?2:3;}
function mdFallback(kind,key,d){
  const ck=kind+':'+key;if(MDFB.has(ck))return MDFB.get(ck);
  let pool=[];const M=(typeof MODEL_MAP==='object'&&MODEL_MAP)||{};
  if(kind==='mechs'){
    const cls=mdWClass(d.t);
    for(const [k,f] of Object.entries(M.mechs||{})){const m=MECHS[k];if(m&&mdWClass(m.t)===cls)pool.push(f);}
    if(!pool.length){let best=1e9;for(const [k,f] of Object.entries(M.mechs||{})){const m=MECHS[k];if(!m)continue;const dd=Math.abs(m.t-d.t);if(dd<best){best=dd;pool=[f];}else if(dd===best)pool.push(f);}}
  }else{
    let cand=Object.entries(M.vehicles||{}).filter(([k])=>VEHS[k]&&VEHS[k].mv===d.mv&&!VEHS[k].fix&&!VEHS[k].radar);
    if(!cand.length)cand=Object.entries(M.vehicles||{}).filter(([k])=>VEHS[k]&&VEHS[k].mv==='tr'&&!VEHS[k].fix&&!VEHS[k].radar);
    const best=Math.min(...cand.map(([k])=>Math.abs(VEHS[k].t-d.t)));
    pool=cand.filter(([k])=>Math.abs(VEHS[k].t-d.t)<=best+15).map(([,f])=>f);
  }
  pool=[...new Set(pool)].sort();
  const f=pool.length?pool[mdHash(d.n||key)%pool.length]:null;MDFB.set(ck,f);return f;
}
function mdKey(u){
  if(!u||!u.d||typeof MODEL_MAP==='undefined')return null;
  if(u.kind==='veh'&&u.dsc){const f=(MODEL_MAP.ships||{})[u.dsc];return f?{f,c:'ships'}:null;}
  if(u.kind==='veh'){const k=Object.keys(VEHS).find(x=>VEHS[x]===u.d);if(!k)return null;const c=u.d.mv==='tu'?'turrets':'vehicles';let f=(MODEL_MAP[c]||{})[k];if(!f&&c==='vehicles'&&!u.d.fix)f=mdFallback('veh',k,u.d);return f?{f,c}:null;}
  if(u.kind==='inf')return null;
  const k=Object.keys(MECHS).find(x=>MECHS[x]===u.d);let f=k&&((MODEL_MAP.mechs||{})[k]||(u.d.custom&&u.d.skin)||null);
  if(k&&!f&&!u.d.custom)f=mdFallback('mechs',k,u.d);return f?{f,c:'mechs'}:null;
}
/* ---- lector mínimo de GLB (mallas estáticas, texturas incrustadas, jerarquía de nodos) ---- */
/* Suaviza las normales de mallas ruidosas (las de imagen-a-3D salen "arrugadas"): suelda por posición, promedia con los vecinos
   (solo los de ángulo parecido, para no redondear aristas vivas) y repite. */
function md3SmoothNormals(geo,iters){
  const P=geo.attributes.position,I=geo.index;if(!P||!I||P.count<400||P.count>260000||geo.attributes.skinIndex)return;
  const n=P.count,key=new Map(),rep=new Int32Array(n);let w=0;const pa=P.array;
  for(let i=0;i<n;i++){const k=Math.round(pa[i*3]*2e3)+','+Math.round(pa[i*3+1]*2e3)+','+Math.round(pa[i*3+2]*2e3);let r=key.get(k);if(r===undefined){r=w++;key.set(k,r);}rep[i]=r;}
  const ia=I.array,nt=ia.length/3,N=new Float32Array(w*3);
  /* normales de cara ponderadas por área, sumadas por vértice soldado */
  const fn=new Float32Array(nt*3);
  for(let t=0;t<nt;t++){const a=ia[t*3],b=ia[t*3+1],c=ia[t*3+2],ux=pa[b*3]-pa[a*3],uy=pa[b*3+1]-pa[a*3+1],uz=pa[b*3+2]-pa[a*3+2],vx=pa[c*3]-pa[a*3],vy=pa[c*3+1]-pa[a*3+1],vz=pa[c*3+2]-pa[a*3+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;fn[t*3]=x;fn[t*3+1]=y;fn[t*3+2]=z;
    for(const q of [a,b,c]){const r=rep[q]*3;N[r]+=x;N[r+1]+=y;N[r+2]+=z;}}
  const nrm=A=>{for(let i=0;i<A.length;i+=3){const l=Math.hypot(A[i],A[i+1],A[i+2])||1;A[i]/=l;A[i+1]/=l;A[i+2]/=l;}};nrm(N);
  /* adyacencia entre vértices soldados */
  const adj=Array.from({length:w},()=>[]);
  for(let t=0;t<nt;t++){const a=rep[ia[t*3]],b=rep[ia[t*3+1]],c=rep[ia[t*3+2]];adj[a].push(b,c);adj[b].push(a,c);adj[c].push(a,b);}
  let cur=N;for(let it=0;it<(iters||3);it++){const nx=new Float32Array(w*3);
    for(let v=0;v<w;v++){let x=cur[v*3]*2,y=cur[v*3+1]*2,z=cur[v*3+2]*2;const L=adj[v];
      for(let k=0;k<L.length;k++){const u=L[k]*3;if(cur[u]*cur[v*3]+cur[u+1]*cur[v*3+1]+cur[u+2]*cur[v*3+2]>.55){x+=cur[u];y+=cur[u+1];z+=cur[u+2];}}
      nx[v*3]=x;nx[v*3+1]=y;nx[v*3+2]=z;}
    nrm(nx);cur=nx;}
  /* sin duplicar vértices: cada vértice original toma la normal suavizada de su posición, salvo en aristas vivas (se conserva la propia) */
  const old=geo.attributes.normal,out=new Float32Array(n*3);
  for(let i=0;i<n;i++){const r=rep[i]*3,ox=old?old.array[i*3]:cur[r],oy=old?old.array[i*3+1]:cur[r+1],oz=old?old.array[i*3+2]:cur[r+2];
    const d=ox*cur[r]+oy*cur[r+1]+oz*cur[r+2];if(d>.6){out[i*3]=cur[r];out[i*3+1]=cur[r+1];out[i*3+2]=cur[r+2];}else{out[i*3]=ox;out[i*3+1]=oy;out[i*3+2]=oz;}}
  geo.setAttribute('normal',new THREE.BufferAttribute(out,3));
}

function glbParse(buf){
  const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('glb');
  let off=12,J=null,BIN=null;
  while(off<buf.byteLength){const len=dv.getUint32(off,true),ty=dv.getUint32(off+4,true);const d=buf.slice(off+8,off+8+len);if(ty===0x4E4F534A)J=JSON.parse(new TextDecoder().decode(d));else if(ty===0x004E4942)BIN=d;off+=8+len;}
  const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
  const acc=i=>{const a=J.accessors[i],bv=J.bufferViews[a.bufferView],T=CT[a.componentType],n=NC[a.type],es=T.BYTES_PER_ELEMENT*n,st=bv.byteStride||es,o=(bv.byteOffset||0)+(a.byteOffset||0);
    let out;if(st===es)out=new T(BIN.slice(o,o+a.count*es));else{out=new T(a.count*n);const src=new Uint8Array(BIN);for(let k=0;k<a.count;k++){const sl=src.slice(o+k*st,o+k*st+es);out.set(new T(sl.buffer),k*n);}}
    /* posiciones cuantizadas (int16 normalizado, con escala y traslación en el nodo): solo en las versiones ligeras */
    if(a.normalized&&T===Int16Array&&i===J.meshes[0].primitives[0].attributes.POSITION)return Float32Array.from(out,v=>Math.max(v/32767,-1));
    return out;};
  const texs={},texList=[];
  const tex=i=>{if(i==null)return null;if(texs[i])return texs[i];const t=J.textures[i],im=J.images[t.source],bv=J.bufferViews[im.bufferView];
    const blob=new Blob([BIN.slice(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength)],{type:im.mimeType||'image/jpeg'});
    const img=new Image();const tx=new THREE.Texture(img);tx.encoding=THREE.sRGBEncoding;tx.flipY=false;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.anisotropy=4;
    img.onload=()=>{tx.needsUpdate=true;if(typeof MD3!=='undefined'){MD3.redraw();if(MD3.onTex)MD3.onTex();}};img.src=URL.createObjectURL(blob);(texList.push(tx));return(texs[i]=tx);};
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
      if(!p.attributes.NORMAL)geo.computeVertexNormals();try{md3SmoothNormals(geo);}catch(e){}geo.userData.keep=1;
      let mm=mat(p.material);if(p.attributes.COLOR_0){const ca=J.accessors[p.attributes.COLOR_0];let cc=acc(p.attributes.COLOR_0);if(ca.componentType===5121)cc=Float32Array.from(cc,v=>v/255);else if(ca.componentType===5123)cc=Float32Array.from(cc,v=>v/65535);geo.setAttribute('color',new THREE.BufferAttribute(cc,ca.type==='VEC4'?4:3));mm=mm.clone();mm.vertexColors=true;}
      g.add(new THREE.Mesh(geo,mm));}
    return(meshCache[i]=g);};
  const node=i=>{const n=J.nodes[i],o=new THREE.Group();
    if(n.matrix)o.matrix.fromArray(n.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale);
    else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);}
    if(n.mesh!=null)for(const c of mesh(n.mesh).children)o.add(new THREE.Mesh(c.geometry,c.material));
    for(const c of n.children||[])o.add(node(c));return o;};
  const root=new THREE.Group();for(const i of J.scenes[J.scene||0].nodes)root.add(node(i));Object.defineProperty(root.userData,'texs',{value:texList,enumerable:false});return root;
}
/* normaliza: suelo en y=0, centrado, mira a +X, altura 1 (mechs) o mayor lado horizontal 1 (resto) */
function mdNormShip(root,key){
  /* los modelos de nave están en metros reales; los mechs del juego son ~1,5 veces más altos de lo que tocaría, así que 1 unidad del mapa = 8 m para que dentro quepan mechs (un hex ≈ 14 m en pantalla). El morro del Leopard (aerodino) se orienta a +X */
  const w=new THREE.Group(),inner=new THREE.Group();inner.rotation.y=key==='LEO'?-Math.PI/2:0;inner.add(root);w.add(inner);w.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(w),c=b.getCenter(new THREE.Vector3());w.position.set(-c.x,-b.min.y,-c.z);
  const fit=new THREE.Group();fit.add(w);fit.scale.setScalar(1/8);fit.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  const out=new THREE.Group();out.add(fit);out.userData.dim=(b.max.y-b.min.y)/8;Object.defineProperty(out.userData,'texs',{value:root.userData.texs,enumerable:false});return out;
}
function mdNorm(root,cat,shipKey,file){
  if(cat==='ships')return mdNormShip(root,shipKey);
  const yf=(typeof MODEL_MAP==='object'&&MODEL_MAP.yaw_file)||{};
  const w=new THREE.Group(),inner=new THREE.Group();inner.rotation.y=file in yf?yf[file]*Math.PI/180:(MDYAW[cat]||0);inner.add(root);w.add(inner);w.updateMatrixWorld(true);
  const b=new THREE.Box3().setFromObject(w),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
  const dim=cat==='mechs'?sz.y:Math.max(sz.x,sz.z),s=1/Math.max(dim,1e-6);
  const fit=new THREE.Group();fit.add(w);w.position.set(-c.x,-b.min.y,-c.z);fit.scale.setScalar(s);
  fit.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  const out=new THREE.Group();out.add(fit);out.userData.dim=cat==='mechs'?sz.y*s:Math.max(sz.x,sz.z)*s;Object.defineProperty(out.userData,'texs',{value:root.userData.texs,enumerable:false});return out;
}
MD3.redraw=function(){for(const e of(typeof R3!=='undefined'?R3.U.values():[]))e.key='';if(typeof AT!=='undefined'&&AT&&typeof atDraw==='function'){try{atDraw();}catch(x){}}if(typeof B!=='undefined'&&B&&typeof draw==='function'){try{draw();}catch(x){}}};
function mdBytes(f){const l=typeof MODELS_LIGHT!=='undefined'&&MODELS_LIGHT[f];if(!l)return null;const s=atob(l),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;}
async function mdFetch(f,cat){
  if(cat!=='bld'&&!MD3.noFull&&typeof location!=='undefined'&&/^https?:/.test(location.protocol)){
    try{const r=await fetch('models/full/'+f);if(r.ok&&/octet|gltf|binary/.test(r.headers.get('content-type')||'application/octet-stream'))return await r.arrayBuffer();MD3.noFull=true;}catch(e){MD3.noFull=true;}
  }
  return mdBytes(f);
}
function mdLoad(f,cat,shipKey){
  const k=f+'|'+cat;if(MD3.tpl.has(k)||MD3.pend.has(k)||MD3.fails.has(k))return;
  MD3.pend.set(k,mdFetch(f,cat).then(b=>{if(!b)throw 0;try{MD3.tpl.set(k,mdNorm(glbParse(b),cat,shipKey,f));}catch(e){const l=mdBytes(f);if(!l)throw e;MD3.tpl.set(k,mdNorm(glbParse(l),cat,shipKey,f));}}).catch(()=>{MD3.fails.add(k);}).then(()=>{MD3.pend.delete(k);MD3.redraw();}));
}
/* instancia para una unidad, o null si aún no está cargado / no hay modelo */
function mdInst(u,ud){
  if(mdOff())return null;const m=mdKey(u);if(!m)return null;
  const k=m.f+'|'+m.c,t=MD3.tpl.get(k);if(!t){mdLoad(m.f,m.c,u.dsc);return null;}
  const s=ud.s||1,target=m.c==='mechs'?ud.h:m.c==='turrets'?1.2*s:1.5*s;
  const c=t.clone(true);mdLiveryApply(c,livOf(u));if(m.c!=='ships')c.scale.setScalar(target);
  if(m.c==='vehicles'&&(u.d.mv==='hv'||u.mv==='hv'))c.position.y+=.28*s;   // aerodeslizador: flota sobre el suelo
  if(typeof GFX3==='object'&&R3&&R3.r)GFX3.mats(c,R3.r);const g=new THREE.Group();g.add(c);g.userData={s,h:m.c==='mechs'?ud.h:m.c==='ships'?(t.userData.dim||4):Math.max(ud.h*.5,target*.5),torso:null,model:1};return g;
}
/* restos: los mechs y vehículos destruidos se pintan como montones de chatarra (modelos a partir de los STL «Knee Deep in the Dead Mechs») */
function mdWreckInst(u,ud){
  if(mdOff()||typeof MODEL_MAP==='undefined'||!MODEL_MAP.wrecks||!MODEL_MAP.wrecks.length)return null;
  const L=MODEL_MAP.wrecks,h=mdHash((u.d&&u.d.n||'')+'|'+(u.id||0)),f=L[h%L.length],k=f+'|wrecks',t=MD3.tpl.get(k);
  if(!t){mdLoad(f,'wrecks');return null;}
  const tons=(u.d&&u.d.t)||40,target=u.kind==='veh'?.75+tons/100*.9:.95+tons/100*1.05;
  const c=t.clone(true);c.scale.setScalar(target);c.rotation.y=((h>>>5)%360)*Math.PI/180;
  const g=new THREE.Group();g.add(c);g.userData={s:ud.s||1,h:Math.max(.4,target*.35),torso:null,model:1,wreck:1};return g;
}
{const _u3=unit3;unit3=function(u,base,wreck){const g=_u3(u,base,wreck);if(u.kind==='inf')return g;if(wreck)return mdWreckInst(u,g.userData)||g;return mdInst(u,g.userData)||g;};}
/* precarga los modelos de la batalla */
{const _as=atStart;atStart=function(){const r=_as.apply(this,arguments);try{if(MODEL_MAP.aero)for(const f of new Set(Object.values(MODEL_MAP.aero)))mdLoad(f,'aero');}catch(e){}return r;};}
{const _bb=buildBattle;buildBattle=function(){const r=_bb.apply(this,arguments);try{if(B&&!mdOff())for(const u of B.units){const m=mdKey(u);if(m)mdLoad(m.f,m.c,u.dsc);}}catch(e){}return r;};}

/* ================= libreas: patrón + colores sobre las texturas ================= */
const LIVP=()=>[['',TX('Original','Original','Original')],['blot',TX('Manchas (bosque)','Blotches (woodland)','Flecken (Wald)')],['tiger',TX('Rayas (desierto)','Stripes (desert)','Streifen (Wüste)')],['dig',TX('Digital','Digital','Digital')],['band',TX('Franjas','Bands','Bänder')],['chev',TX('Chevron','Chevron','Chevron')],['spot',TX('Moteado','Spotted','Gesprenkelt')]];
const LIVN={blot:1,tiger:2,dig:3,band:4,chev:5,spot:6};
const LIVF={LA:{pat:'chev',c1:'#27486e',c2:'#c9a24a'},FS:{pat:'band',c1:'#8a2323',c2:'#d4b04a'},DC:{pat:'tiger',c1:'#7a1818',c2:'#1d1d1d'},CC:{pat:'dig',c1:'#1f6a45',c2:'#d4b04a'},FWL:{pat:'blot',c1:'#5a2d78',c2:'#8c8c96'},
  CJF:{pat:'spot',c1:'#3f7d3a',c2:'#1a1a1a'},CW:{pat:'dig',c1:'#6b6f75',c2:'#c9ccd1'},CGB:{pat:'blot',c1:'#dfe6ec',c2:'#35577a'},CSV:{pat:'tiger',c1:'#4a4f2a',c2:'#b88a2c'},CCC:{pat:'spot',c1:'#9b7a3c',c2:'#4d3a1d'}};
const LIVPIRATA={pat:'band',c1:'#7a2a2a',c2:'#222222'};
function livHash(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;}
const LIVBANDAS=[{pat:'band',c1:'#1c1c1c',c2:'#a32020'},{pat:'blot',c1:'#5b3a1e',c2:'#8c7a4a'},{pat:'dig',c1:'#2d4a3a',c2:'#18241c'},{pat:'tiger',c1:'#b39a5c',c2:'#3a2d1c'},{pat:'chev',c1:'#2a3f6b',c2:'#d9d4c0'},{pat:'spot',c1:'#6b2a6b',c2:'#202020'},{pat:'band',c1:'#d0d0d0',c2:'#2a2a2a'},{pat:'blot',c1:'#7a1f1f',c2:'#2a2a2a'},{pat:'dig',c1:'#8a8f98',c2:'#3c4048'},{pat:'tiger',c1:'#2f6b57',c2:'#d2b25f'}];
function livFaction(code,seed){
  /* piratas, mercenarios y enemigos sin facción: cada banda (contrato) lleva su propia librea */
  if(!code||code==='IS'||code==='PIR'||code==='UND'||code==='ABN'||code==='MRC')return LIVBANDAS[livHash(String(code||'')+'|'+String(seed==null?'':seed))%LIVBANDAS.length];
  if(LIVF[code])return LIVF[code];
  const pats=['blot','tiger','dig','band','chev','spot'],col=(typeof FAC!=='undefined'&&FAC[code]&&FAC[code].c)||'#888888',k=new THREE.Color(col).multiplyScalar(.4);
  return {pat:pats[livHash(code)%6],c1:col,c2:'#'+k.getHexString()};
}
function livOf(u){
  if(!u||u.kind==='inf')return null;
  if(u.side==='p'){const l=typeof S!=='undefined'&&S&&S.livery;return l&&l.pat?l:null;}
  return typeof B!=='undefined'&&B&&B.efac?livFaction(B.efac,B.eseed):null;
}
function mdLivKey(u){const l=livOf(u);return l?l.pat+l.c1+l.c2:'';}
const LIVGLSL=`
float bh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float btMask(int k,vec3 p){
 if(k==1)return step(.5,bn(p*7.)*.65+bn(p*15.)*.35);
 if(k==2)return step(0.,sin((p.y+bn(p*4.)*.35)*34.));
 if(k==3)return step(.5,bh(floor(p*22.)));
 if(k==4)return step(0.,sin(p.y*26.));
 if(k==5)return step(0.,sin((abs(p.z)*2.2+p.y)*30.));
 if(k==6)return step(.62,bn(p*11.));
 return 0.;}`;
function mdLivMat(m,liv,M){
  const n=m.clone(),U={uPat:{value:LIVN[liv.pat]||0},uC1:{value:new THREE.Color(liv.c1)},uC2:{value:new THREE.Color(liv.c2)},uM:{value:M.clone()}};
  n.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uM;varying vec3 vBt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBt=(uM*vec4(position,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uPat;uniform vec3 uC1;uniform vec3 uC2;varying vec3 vBt;\n'+LIVGLSL).replace('#include <map_fragment>','#include <map_fragment>\n{float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));vec3 paint=mix(uC1,uC2,btMask(int(uPat+.5),vBt));diffuseColor.rgb=mix(diffuseColor.rgb,paint*(.3+1.15*lum),.8);}');};
  n.customProgramCacheKey=()=>'btliv';return n;
}
function mdLiveryApply(c,liv){
  if(!liv||!liv.pat)return;c.updateMatrixWorld(true);
  c.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material))o.material=mdLivMat(o.material,liv,o.matrixWorld);});
}
ACT.livset=function(d,el){
  S.livery=S.livery||{pat:'',c1:'#4a6a3a',c2:'#2a2a2a'};
  if(d.f==='reset'){S.livery={pat:'',c1:S.livery.c1,c2:S.livery.c2};}
  else{S.livery[d.f]=el.value;if(d.f==='pat'&&!S.livery.pat)S.livery.pat='';}
  save();MD3.redraw();if(typeof dRender==='function'&&typeof DV!=='undefined')dRender();
};
function liveryCard(){
  const l=S.livery||{pat:'',c1:'#4a6a3a',c2:'#2a2a2a'};
  setTimeout(mdLivPreview,30);
  return `<div class="card"><h3>${TX('Librea de la compañía','Company livery','Kompanie-Lackierung')}</h3><div class="sub">${TX('Patrón y colores de tus mechs con modelo 3D. Los enemigos llevan la librea de su facción.','Pattern and colors for your 3D-model mechs. Enemies wear their faction livery.','Muster und Farben deiner Mechs mit 3D-Modell. Gegner tragen die Lackierung ihrer Fraktion.')}</div>
  <div class="rowc" style="margin:8px 0;gap:10px;align-items:center"><select data-act="livset" data-f="pat" data-chg="1">${LIVP().map(([k,n])=>`<option value="${k}" ${l.pat===k?'selected':''}>${n}</option>`).join('')}</select>
  <label class="sub">${TX('Color 1','Color 1','Farbe 1')} <input type="color" value="${l.c1}" data-act="livset" data-f="c1" data-chg="1"></label>
  <label class="sub">${TX('Color 2','Color 2','Farbe 2')} <input type="color" value="${l.c2}" data-act="livset" data-f="c2" data-chg="1"></label></div>
  <img id="livprev" alt="" style="width:160px;height:160px;display:none;border-radius:8px;background:rgba(127,127,127,.12)"></div>`;
}
/* ---- instantáneas del modelo (vista previa de librea y sprites de cazas) ---- */
const MDSNAP={r:null,cache:new Map()};
function mdSnap(file,cat,liv,size,view){
  const k=file+'|'+cat,t=MD3.tpl.get(k);if(!t){mdLoad(file,cat);return null;}
  if((t.userData.texs||[]).some(x=>!x.image||!x.image.complete||!x.image.naturalWidth))return null;   // texturas aún sin cargar: no cachear una imagen negra
  const ck=[k,liv?liv.pat+liv.c1+liv.c2:'',size,view].join('|');if(MDSNAP.cache.has(ck))return MDSNAP.cache.get(ck);
  try{
    if(!MDSNAP.r){MDSNAP.r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});}
    const r=MDSNAP.r;r.setSize(size,size,false);r.setClearColor(0x000000,0);GFX3.tone(r,1);
    const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x667080,1.15));const dl=new THREE.DirectionalLight(0xffffff,1.1);dl.position.set(2,5,3);sc.add(dl);
    const c=t.clone(true);mdLiveryApply(c,liv);sc.add(c);
    let cam;
    if(view==='top'){cam=new THREE.OrthographicCamera(-.62,.62,.62,-.62,.1,20);cam.position.set(0,6,0);cam.up.set(1,0,0);cam.lookAt(0,0,0);}
    else{cam=new THREE.OrthographicCamera(-.75,.75,.75,-.75,.1,20);cam.position.set(1.3,1,1.3);cam.lookAt(0,.5,0);}
    r.render(sc,cam);
    const cv=document.createElement('canvas');cv.width=cv.height=size;cv.getContext('2d').drawImage(r.domElement,0,0,size,size);
    MDSNAP.cache.set(ck,cv);return cv;
  }catch(e){return null;}
}
MD3.onTex=()=>{try{mdLivPreview();}catch(e){}if(typeof AT!=='undefined'&&AT&&typeof atDraw==='function'){try{atDraw();}catch(e){}}};
function mdLivPreview(){
  const img=document.getElementById('livprev');if(!img||typeof S==='undefined'||!S)return;
  const key=(S.mechs||[]).map(m=>mdKey({d:MECHS[m.key]})).find(Boolean)||{f:'Custom100.glb',c:'mechs'};
  const l=S.livery&&S.livery.pat?S.livery:null;
  const cv=mdSnap(key.f,key.c,l,160,'3q');
  if(cv){img.src=cv.toDataURL();img.style.display='block';}
  else if(!mdOff()){const kk=key.f+'|'+key.c;const pd=MD3.pend.get(kk);if(pd)pd.then(()=>setTimeout(mdLivPreview,50));}
}
/* sprite de caza para el mapa 2D de AeroTech; false = usa el dibujo clásico */
function mdFighter(cx,X,Y,f,side,sz,key){
  if(mdOff()||typeof MODEL_MAP==='undefined'||!MODEL_MAP.aero)return false;const file=MODEL_MAP.aero[key];if(!file)return false;
  let liv=null;if(side==='p'){liv=S.livery&&S.livery.pat?S.livery:null;}else{const j=AT&&AT.job;liv=j&&(j.ef||j.fac)?livFaction(j.ef||j.fac,j.id):livFaction('PIR',j&&j.id);}
  const cv=mdSnap(file,'aero',liv,96,'top');if(!cv)return false;
  cx.save();cx.translate(X,Y);cx.strokeStyle=side==='p'?'#5d9be0':'#e0675c';cx.globalAlpha=.8;cx.lineWidth=2;cx.beginPath();cx.arc(0,0,sz*.95,0,7);cx.stroke();cx.globalAlpha=1;
  cx.rotate(f*Math.PI/3);cx.drawImage(cv,-sz*1.05,-sz*1.05,sz*2.1,sz*2.1);cx.restore();return true;
}
