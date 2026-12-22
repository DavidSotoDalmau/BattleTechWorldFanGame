/* ====== Animaciones CC0 (Universal Animation Library, Quaternius) reproyectadas a los esqueletos de nuestros personajes ======
   El pack (83d-anim-cc0-data.js) guarda rotaciones locales del esqueleto UAL (T-pose). Al cargar cada modelo se calcula, hueso a hueso,
   la rotación equivalente en su esqueleto (Mixamo de 54/75 huesos o el de 24 huesos Hips/Spine02) y se añaden clips 'cc0_<nombre>'. */
const CC0={fam:{}};
const CC0_SPEED={walk:1.15,walkf:1.15,jog:2.6,sprint:4.2};   /* m/s a los que el clip no patina (velocidad de referencia) */
const CC0_ONCE={interact:1,hit:1,death:1};
const CC0_MAP=(()=>{const m={pelvis:'Hips',spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',neck_01:'Neck',Head:'Head'};
  for(const [s,S] of [['l','Left'],['r','Right']]){m['clavicle_'+s]=S+'Shoulder';m['upperarm_'+s]=S+'Arm';m['lowerarm_'+s]=S+'ForeArm';m['hand_'+s]=S+'Hand';m['thigh_'+s]=S+'UpLeg';m['calf_'+s]=S+'Leg';m['foot_'+s]=S+'Foot';m['ball_'+s]=S+'ToeBase';}return m;})();
const CC0_CHILD={pelvis:'spine_01',spine_01:'spine_02',spine_02:'spine_03',spine_03:'neck_01',neck_01:'Head'};
['l','r'].forEach(s=>{CC0_CHILD['clavicle_'+s]='upperarm_'+s;CC0_CHILD['upperarm_'+s]='lowerarm_'+s;CC0_CHILD['lowerarm_'+s]='hand_'+s;CC0_CHILD['hand_'+s]='middle_01_'+s;CC0_CHILD['thigh_'+s]='calf_'+s;CC0_CHILD['calf_'+s]='foot_'+s;CC0_CHILD['foot_'+s]='ball_'+s;CC0_CHILD['ball_'+s]='ball_leaf_'+s;});
function cc0Data(){
  if(CC0.d)return CC0.d;const A=CC0A,m=A.meta,s=atob(A.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  const dv=new DataView(u.buffer),na=m.animated.length;let off=0;const clips={};
  for(const c of m.clips){const q=new Float32Array(c.nf*na*4),P=new Float32Array(c.nf*3);for(let i=0;i<q.length;i++,off+=2)q[i]=dv.getInt16(off,true)/32767;for(let i=0;i<P.length;i++,off+=2)P[i]=dv.getInt16(off,true)/4000;clips[c.name]={dur:c.dur,nf:c.nf,q,P};}
  /* reposo del origen: rotaciones y matrices mundo */
  const B=m.bones,W=[],Wm=[],idx={};B.forEach((b,i)=>{idx[b.n]=i;});
  B.forEach((b,i)=>{const q=new THREE.Quaternion().fromArray(b.q),mt=new THREE.Matrix4().compose(new THREE.Vector3().fromArray(b.t),q,new THREE.Vector3().fromArray(b.s));
    Wm[i]=b.p<0?mt:Wm[b.p].clone().multiply(mt);W[i]=b.p<0?q.clone():W[b.p].clone().multiply(q);});
  return(CC0.d={m,clips,B,W,Wm,idx,na});
}
/* J: json glTF del modelo destino; devuelve {nombre:AnimationClip} (vacío si el esqueleto no se reconoce) */
function cc0Retarget(J){
  const D=cc0Data(),{m,B,W:Ws,Wm:Wsm,idx}=D,N=J.nodes,out={};
  const byName={};N.forEach((n,i)=>{byName[n.name]=i;});
  let pre=null;if(byName['mixamorig:Hips']!=null)pre='mixamorig:';else if(byName['Hips']!=null&&byName['Spine02']!=null)pre='';else return out;
  const fam2=pre==='',ren={};for(const k in CC0_MAP)ren[k]=CC0_MAP[k];if(fam2){ren.spine_01='Spine02';ren.spine_02='Spine01';ren.spine_03='Spine';ren.neck_01='neck';}
  const dn=k=>byName[pre+ren[k]];
  const par={};N.forEach((n,i)=>(n.children||[]).forEach(c=>{par[c]=i;}));
  const roots=[];N.forEach((n,i)=>{if(par[i]==null)roots.push(i);});
  const order=[];(function walk(i){order.push(i);(N[i].children||[]).forEach(walk);})(J.scenes[J.scene||0].nodes[0]);
  /* sólo el subárbol de la escena */
  const loc=i=>{const n=N[i],q=new THREE.Quaternion(),t=new THREE.Vector3(),s=new THREE.Vector3(1,1,1);if(n.matrix){new THREE.Matrix4().fromArray(n.matrix).decompose(t,q,s);}else{if(n.rotation)q.fromArray(n.rotation);if(n.translation)t.fromArray(n.translation);if(n.scale)s.fromArray(n.scale);}return{q,t,s};};
  const Wdr={},Wdm={},L={};
  for(const i of order){const l=loc(i);L[i]=l;const mt=new THREE.Matrix4().compose(l.t,l.q,l.s),p=par[i];Wdm[i]=(p!=null&&Wdm[p])?Wdm[p].clone().multiply(mt):mt;Wdr[i]=(p!=null&&Wdr[p])?Wdr[p].clone().multiply(l.q):l.q.clone();}
  const pos=M=>new THREE.Vector3().setFromMatrixPosition(M);
  /* correcciones de pose de reposo: A lleva la dirección del hueso origen a la del destino */
  const Ainv={},map={};
  for(const k in CC0_MAP){const d=dn(k);if(d==null)continue;map[k]=d;Ainv[k]=new THREE.Quaternion();
    const ck=CC0_CHILD[k];if(!ck)continue;let cd=ck.startsWith('middle_01')||ck.startsWith('ball_leaf')?byName[pre+(ck.startsWith('middle')?(ck.endsWith('_l')?'LeftHandMiddle1':'RightHandMiddle1'):'')]:dn(ck);
    if(cd==null||ck.startsWith('ball_leaf'))continue;
    const ds=pos(Wsm[idx[ck]]).sub(pos(Wsm[idx[k]])).normalize(),dd=pos(Wdm[cd]).sub(pos(Wdm[d])).normalize();
    if(ds.lengthSq()&&dd.lengthSq())Ainv[k]=new THREE.Quaternion().setFromUnitVectors(ds,dd).invert();}
  const hipsD=map.pelvis,hipsParent=par[hipsD],pInv=hipsParent!=null?Wdm[hipsParent].clone().invert():new THREE.Matrix4();
  const ratio=pos(Wdm[hipsD]).y/Math.max(.01,pos(Wsm[idx.pelvis]).y);
  const restSrcPelvis=pos(Wsm[idx.pelvis]),ppar=B[idx.pelvis].p,parM=ppar>=0?Wsm[ppar]:new THREE.Matrix4();
  const Wsinv=B.map((b,i)=>Ws[i].clone().invert());
  const keys=Object.keys(map);
  for(const cn in D.clips){const c=D.clips[cn],once=!!CC0_ONCE[cn],nf=once?c.nf:c.nf-1,fps=m.fps;
    const qa=keys.map(()=>new Float32Array(nf*4)),times=new Float32Array(nf),hp=new Float32Array(nf*3);
    const Wa=new Array(B.length),qs=new THREE.Quaternion(),wd=new THREE.Quaternion(),R=new THREE.Quaternion(),Pw={},prev=[];
    for(let f=0;f<nf;f++){times[f]=f/fps;
      for(let i=0;i<B.length;i++){const ai=m.animated.indexOf(i);if(ai>=0)qs.fromArray(c.q,(f*D.na+ai)*4);else qs.fromArray(m.bones[i].q);Wa[i]=(B[i].p<0?new THREE.Quaternion():Wa[B[i].p].clone()).multiply(qs);}
      for(const i of order){const p=par[i];Pw[i]=(p!=null&&Pw[p])?Pw[p].clone().multiply(L[i].q):L[i].q.clone();}  /* base: reposo (se sobrescribe en los mapeados) */
      const base={};
      for(const i of order){const p=par[i];const pw=(p!=null&&base[p])?base[p]:null;let w;const k=keys.find(x=>map[x]===i);
        if(k){wd.copy(Wa[idx[k]]).multiply(Wsinv[idx[k]]);w=wd.clone().multiply(Ainv[k]).multiply(Wdr[i]);}
        else w=pw?pw.clone().multiply(L[i].q):L[i].q.clone();
        base[i]=w;
        if(k){const lq=(pw?pw.clone().invert():new THREE.Quaternion()).multiply(w),ki=keys.indexOf(k);
          if(f>0){const o=prev[ki];if(lq.x*o[0]+lq.y*o[1]+lq.z*o[2]+lq.w*o[3]<0){lq.x*=-1;lq.y*=-1;lq.z*=-1;lq.w*=-1;}}
          prev[ki]=[lq.x,lq.y,lq.z,lq.w];qa[ki].set(prev[ki],f*4);}}
      /* traslación de la cadera */
      const P=new THREE.Vector3().fromArray(c.P,f*3),pm=new THREE.Matrix4().compose(P,new THREE.Quaternion().fromArray(B[idx.pelvis].q),new THREE.Vector3().fromArray(B[idx.pelvis].s)),pa=pos(parM.clone().multiply(pm));
      const dw=pa.sub(restSrcPelvis).multiplyScalar(ratio),tgt=pos(Wdm[hipsD]).add(dw).applyMatrix4(pInv);hp[f*3]=tgt.x;hp[f*3+1]=tgt.y;hp[f*3+2]=tgt.z;}
    const tr=keys.map((k,ki)=>new THREE.QuaternionKeyframeTrack('n'+map[k]+'.quaternion',times,qa[ki]));tr.push(new THREE.VectorKeyframeTrack('n'+hipsD+'.position',times,hp));
    out['cc0_'+cn]=new THREE.AnimationClip('cc0_'+cn,once?c.dur:nf/fps,tr);}
  return out;
}
