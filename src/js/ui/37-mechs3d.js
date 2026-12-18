/* ====== modelos 3D procedurales: mechs por chasis, vehículos e infantería ====== */
const ARCH={
 Locust:{lg:'b',hd:'nose',tw:.5,th:.42,td:.8,sc:.92},
 Stinger:{lg:'b',hd:'nose',tw:.55,th:.45,td:.7,jets:1},
 Wasp:{lg:'b',hd:'dome',tw:.55,th:.45,td:.7,jets:1},
 Commando:{lg:'h',hd:'box',tw:.7,th:.6,td:.55,pods:'srm1'},
 Jenner:{lg:'b',hd:'low',tw:.7,th:.5,td:.7,jets:1,wideArms:1},
 'Phoenix Hawk':{lg:'h',hd:'visor',tw:.7,th:.7,td:.5,jets:1},
 Wolverine:{lg:'h',hd:'dome',tw:.85,th:.75,td:.6,jets:1},
 'Shadow Hawk':{lg:'h',hd:'dome',tw:.8,th:.75,td:.55,jets:1,pods:'lrm1'},
 Griffin:{lg:'h',hd:'visor',tw:.75,th:.75,td:.5,jets:1,tall:1},
 Hunchback:{lg:'h',hd:'low',tw:.9,th:.8,td:.7,hump:1},
 Centurion:{lg:'h',hd:'dome',tw:.85,th:.75,td:.6,shield:1},
 Rifleman:{lg:'h',hd:'box',tw:.85,th:.75,td:.5,tall:1,twin:1},
 Thunderbolt:{lg:'h',hd:'nose',tw:1,th:.8,td:.7,round:1},
 Warhammer:{lg:'h',hd:'box',tw:.95,th:.85,td:.65,pods:'srm2'},
 Marauder:{lg:'b',hd:'box',tw:.9,th:.8,td:.55,big:1},
 Archer:{lg:'h',hd:'box',tw:1,th:.85,td:.65,pods:'lrm2'},
 Awesome:{lg:'h',hd:'low',tw:1.2,th:.9,td:.75,wide:1},
 Atlas:{lg:'h',hd:'skull',tw:1.1,th:1,td:.75},
 Spider:{lg:'b',hd:'dome',tw:.55,th:.45,td:.6,jets:1},
 Panther:{lg:'h',hd:'dome',tw:.75,th:.65,td:.55},
 Valkyrie:{lg:'h',hd:'visor',tw:.65,th:.65,td:.5,jets:1,tall:1},
 Trebuchet:{lg:'b',hd:'dome',tw:.85,th:.75,td:.6,pods:'lrm1',jets:1},
 Blackjack:{lg:'b',hd:'visor',tw:.8,th:.7,td:.5,twin:1},
 Catapult:{lg:'b',hd:'low',tw:.95,th:.8,td:.65,pods:'lrm2',jets:1},
 Dragon:{lg:'h',hd:'dome',tw:.85,th:.75,td:.6,tall:1},
 Crusader:{lg:'b',hd:'box',tw:1,th:.85,td:.65,pods:'srm2'},
 Orion:{lg:'h',hd:'box',tw:1,th:.85,td:.65},
 Stalker:{lg:'b',hd:'low',tw:1.05,th:.85,td:.7,wide:1},
 Victor:{lg:'h',hd:'low',tw:.95,th:.8,td:.65,hump:1,jets:1},
 Zeus:{lg:'h',hd:'box',tw:1,th:.85,td:.65},
 'Fire Moth':{lg:'b',hd:'nose',clan:1,tw:.5,th:.4,td:.8},
 'Kit Fox':{lg:'b',hd:'dome',clan:1,tw:.6,th:.5,td:.7},
 Adder:{lg:'h',hd:'visor',clan:1,tw:.7,th:.6,td:.55},
 'Mad Dog':{lg:'b',hd:'low',clan:1,tw:.9,th:.7,td:.6,pods:'lrm2'},
 Hellbringer:{lg:'b',hd:'nose',clan:1,tw:.8,th:.7,td:.7,long:1},
 'Ebon Jaguar':{lg:'b',hd:'low',clan:1,tw:.85,th:.7,td:.7,long:1},
 Stormcrow:{lg:'b',hd:'nose',clan:1,tw:.85,th:.7,td:.7,big:1},
 'Black Hawk':{lg:'b',hd:'nose',clan:1,tw:.8,th:.65,td:.65},
 Summoner:{lg:'b',hd:'low',clan:1,tw:.9,th:.8,td:.7,tall:1,big:1},
 'Timber Wolf':{lg:'b',hd:'low',clan:1,tw:.95,th:.75,td:.75,pods:'lrm2',big:1},
 Warhawk:{lg:'b',hd:'low',clan:1,tw:1.1,th:.85,td:.8,big:1,wide:1},
 'Dire Wolf':{lg:'b',hd:'low',clan:1,tw:1.15,th:.95,td:.85,big:1,wide:1}
};
function archOf(d){
  if(ARCH[d.n])return ARCH[d.n];
  const t=d.t,h=mhash(d.n||'x'),hd=['dome','box','visor','low','skull','nose'][h%6];
  return {lg:d.w>=6&&t<=65?'b':'h',hd,clan:d.clan?1:0,tw:.5+t/100*.65,th:.45+t/100*.5,td:.5+t/100*.25,jets:d.j>0?1:0,big:t>=70?1:0,wide:(h>>3&1)&&t>=60?1:0};
}
const T3={};
function m3(c,o){const k=c+(o?JSON.stringify(o):'');return T3[k]||(T3[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.62,metalness:.3,flatShading:true},o||{})));}
const BOXG=new THREE.BoxGeometry(1,1,1),CYLG=new THREE.CylinderGeometry(1,1,1,8),SPHG=new THREE.IcosahedronGeometry(1,1);
function bx(w,h,d,m,x,y,z){const o=new THREE.Mesh(BOXG,m);o.scale.set(w,h,d);o.position.set(x,y,z);return o;}
function sph(r,m,x,y,z,sx,sy,sz){const o=new THREE.Mesh(SPHG,m);o.scale.set(r*(sx||1),r*(sy||1),r*(sz||1));o.position.set(x,y,z);return o;}
/* cilindro con eje a lo largo de X (cañones) */
function mBar(r,len,m,x,y,z){const o=new THREE.Mesh(CYLG,m);o.rotation.z=Math.PI/2;o.scale.set(r,len,r);o.position.set(x+len/2,y,z);return o;}
function seg(a,b,w,d,m){const o=new THREE.Mesh(BOXG,m),v=new THREE.Vector3().subVectors(b,a),L=v.length();o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());o.scale.set(w,L,d);return o;}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function shadeC(c,k){const o=new THREE.Color(c),t=k<0?0:1;return o.lerp(new THREE.Color(t,t,t),Math.abs(k));}
function wcat3(k){const w=WPN[k]||{};return w.cl?'m':w.am?'b':'e';}

function mech3(u,base,wreck){
  const d=u.d,A=archOf(d),t=d.t,clan=!!(A.clan||d.clan),s=(.72+t/100*.55)*(A.sc||1),dead=l=>u.is&&u.is[l]<=0;
  const C0=wreck?'#26231f':base,C1=wreck?'#1c1a17':shadeC(base,-.38),C2=wreck?'#33302b':shadeC(base,.2),C3=wreck?'#111':shadeC(base,-.6);
  const M=m3(C0),Md=m3(C1),Ml=m3(C2),Mk=m3(C3,{roughness:.9,metalness:.1}),glass=m3(wreck?'#111':'#9fe3ff',{emissive:wreck?'#000':'#2a7aa8',emissiveIntensity:.8,metalness:.6,roughness:.2});
  const g=new THREE.Group(),body=new THREE.Group(),legs=new THREE.Group(),up=new THREE.Group();
  g.add(body);body.add(legs);body.add(up);
  const bird=A.lg==='b',Lh=(bird?1.02:.94)*s*(A.tall?1.12:1);
  const tw=A.tw*s*(A.wide?1.12:1),th=A.th*s,td=A.td*s,hz=Math.min(.36*s,tw*.32+.1*s);
  /* piernas */
  for(const [sg,l] of [[-1,'LL'],[1,'RL']]){
    const z=sg*hz;
    if(dead(l)){legs.add(bx(.2*s,.16*s,.2*s,Mk,0,.08*s,z));continue;}
    if(bird){
      const hip=V(-.02*s,Lh,z),knee=V(.36*s,Lh*.5,z*1.05),ank=V(-.14*s,.2*s,z*1.08);
      legs.add(seg(hip,knee,.27*s,.25*s,M),seg(knee,ank,.2*s,.2*s,Md),sph(.17*s,Ml,knee.x,knee.y,knee.z));
      legs.add(bx(.62*s,.12*s,.3*s,Md,.1*s,.07*s,z*1.08),bx(.2*s,.1*s,.26*s,Mk,-.2*s,.09*s,z*1.08));
    }else{
      const hip=V(0,Lh,z),knee=V(.08*s,Lh*.52,z*1.04),ank=V(-.06*s,.16*s,z*1.06);
      legs.add(seg(hip,knee,.3*s,.3*s,M),seg(knee,ank,.25*s,.25*s,Md),bx(.16*s,.24*s,.34*s,Ml,knee.x+.12*s,knee.y,knee.z));
      legs.add(bx(.55*s,.14*s,.34*s,Md,.12*s,.07*s,z*1.06));
    }
  }
  legs.add(bx(.55*s,.24*s,tw*.85,Md,0,Lh+.02*s,0));
  /* torso */
  up.position.y=Lh+.1*s;if(bird)up.rotation.z=-.1;
  const wst=bx(td*.78,th*.36,tw*.7,Md,0,th*.18,0);up.add(wst);
  const tor=A.round?new THREE.Mesh(CYLG,M):new THREE.Mesh(BOXG,M);
  if(A.round){tor.scale.set(td*.62,th*.66,tw*.5);}else{tor.scale.set(td,th*.66,tw);}
  tor.position.y=th*.67;up.add(tor);
  const slope=bx(td*.5,th*.32,tw*.9,Ml,td*.34,th*.78,0);slope.rotation.z=-.5;up.add(slope);
  up.add(bx(td*.06,th*.12,tw*.46,Mk,td*.5,th*.5,0));
  for(const sg of [-1,1])up.add(bx(td*.7,th*.22,tw*.16,Ml,0,th*.92,sg*(tw/2+.02*s)));
  if(clan){const pr=new THREE.Mesh(new THREE.ConeGeometry(1,1,4),Ml);pr.rotation.z=-Math.PI/2;pr.rotation.x=Math.PI/4;pr.scale.set(.42*s,.5*s,tw*.38);pr.position.set(td*.5+.12*s,th*.55,0);up.add(pr);}
  /* cabeza */
  const hy=th+.02*s,hx=.04*s;
  if(dead('H'))up.add(bx(.2*s,.15*s,.2*s,Mk,hx,hy+.07*s,0));
  else{const hd=A.hd;
    if(hd==='dome'){up.add(sph(.23*s,M,hx+.06*s,hy+.14*s,0,1,.8,1.05),bx(.1*s,.1*s,.26*s,glass,hx+.22*s,hy+.15*s,0));}
    else if(hd==='box'){up.add(bx(.3*s,.22*s,.34*s,M,hx,hy+.12*s,0),bx(.05*s,.08*s,.26*s,glass,hx+.17*s,hy+.14*s,0));}
    else if(hd==='skull'){up.add(bx(.34*s,.3*s,.4*s,M,hx,hy+.15*s,0),bx(.06*s,.07*s,.1*s,glass,hx+.19*s,hy+.2*s,.1*s),bx(.06*s,.07*s,.1*s,glass,hx+.19*s,hy+.2*s,-.1*s),bx(.2*s,.1*s,.3*s,Md,hx+.1*s,hy+.04*s,0));}
    else if(hd==='visor'){up.add(bx(.22*s,.16*s,.4*s,M,hx,hy+.1*s,0),bx(.04*s,.07*s,.36*s,glass,hx+.12*s,hy+.12*s,0));}
    else if(hd==='nose'){up.add(bx(.5*s,.22*s,.3*s,M,td*.3+.1*s,th*.52,0),bx(.06*s,.1*s,.24*s,glass,td*.3+.36*s,th*.57,0));}
    else{up.add(bx(.3*s,.16*s,.3*s,M,hx+.05*s,hy+.04*s,0),bx(.05*s,.07*s,.24*s,glass,hx+.21*s,hy+.06*s,0));}
  }
  /* armas por localización */
  const wp=d.wp||[],byL=l=>wp.filter(w=>w[1]===l).map(w=>w[0]);
  const gun=(k,x,y,z,sc2)=>{const W=WPN[k]||{dmg:2},c=wcat3(k),gr=new THREE.Group(),big=A.big?1.35:1,lg2=A.long?1.3:1;
    if(c==='b'){const L=(.42+(W.dmg||2)*.035)*s*lg2*(sc2||1),r=(.05+(W.dmg||2)*.004)*s*big;gr.add(mBar(r,L,Mk,0,0,0),mBar(r*1.5,.09*s,Md,L-.08*s,0,0));gr.add(bx(.2*s,.2*s*big,.16*s*big,Md,-.02*s,0,0));}
    else if(c==='e'){const heavy=(W.dmg||5)>=8,r=(heavy?.085:.04)*s*big,L=(heavy?.7:.4)*s*lg2*(sc2||1);gr.add(mBar(r,L,Md,0,0,0));if(heavy){gr.add(mBar(r*1.5,.06*s,Ml,L*.35,0,0),mBar(r*1.5,.06*s,Ml,L*.6,0,0));}
      gr.add(sph(r*1.1,m3(wreck?'#222':clan?'#6df0ff':'#ff6a5a',{emissive:wreck?'#000':clan?'#1aa7c4':'#c01c10',emissiveIntensity:1}),L,0,0));}
    else{const n=Math.min(20,W.cl||4),cols=n>=10?4:2,rows=Math.ceil(Math.min(n,20)/cols);gr.add(bx(.3*s,(.1+rows*.05)*s,(.1+cols*.05)*s,Md,0,0,0));
      for(let i=0;i<Math.min(n,20);i++)gr.add(bx(.02*s,.035*s,.035*s,Mk,.16*s,((i/cols|0)-(rows-1)/2)*.07*s,((i%cols)-(cols-1)/2)*.065*s));}
    gr.position.set(x,y,z);return gr;};
  /* brazos */
  for(const [sg,l] of [[-1,'LA'],[1,'RA']]){
    const sz=sg*(tw/2+.14*s*(A.big?1.2:1)),sh=V(0,th*.82,sz);
    if(dead(l)){up.add(bx(.14*s,.18*s,.14*s,Mk,0,th*.78,sz));continue;}
    const wk=byL(l),aw=(A.big?.2:.15)*s*(A.wideArms?1.2:1),el=V(.05*s,th*.82-.36*s,sz*1.02),ha=V(.26*s,th*.82-.58*s,sz*1.05);
    up.add(sph(.17*s,Ml,sh.x,sh.y,sh.z),seg(sh,el,aw,aw,M),seg(el,ha,aw*.9,aw*.9,Md));
    if(A.shield&&sg<0&&!wk.length)up.add(bx(.08*s,.9*s,.5*s,Md,.2*s,th*.55,sz*1.25));
    if(!wk.length){up.add(bx(.18*s,.16*s,.16*s,Md,ha.x+.04*s,ha.y-.03*s,ha.z));continue;}
    wk.slice(0,3).forEach((k,i)=>{const dz=(i-(wk.length-1)/2)*.12*s*(A.twin?1:.8),gg=gun(k,ha.x-.05*s,ha.y+.04*s+(wk.length>2&&i===1?.1*s:0),ha.z+dz);up.add(gg);if(A.twin&&wk.length===1){up.add(gun(k,ha.x-.05*s,ha.y+.04*s,ha.z+sg*.13*s));}});
  }
  /* armas de torso */
  const racks=(l)=>byL(l).filter(k=>wcat3(k)==='m'),sgn={LT:-1,RT:1};
  for(const l of ['LT','RT']){
    if(dead(l))continue;const sgl=sgn[l],rk=racks(l),forced=A.pods&&((A.pods.endsWith('2'))||(A.pods.endsWith('1')&&sgl>0));
    if(rk.length||forced){const n=rk.length?rk.reduce((a,k)=>a+(WPN[k].cl||2),0):(A.pods&&A.pods[0]==='l'?15:6),big=Math.min(1.4,.7+n/25);
      const grp=gun(rk[0]||(A.pods&&A.pods[0]==='l'?'LRM15':'SRM6'),.0,th+.1*s,sgl*(tw/2-.12*s),big);grp.scale.setScalar(big);grp.rotation.z=.15;up.add(grp);}
    for(const k of byL(l).filter(k=>wcat3(k)!=='m')){const gg=gun(k,td*.35,th*.5+(wcat3(k)==='b'?.18*s:0),sgl*tw*.32,.85);up.add(gg);}
  }
  for(const k of byL('CT')){const gg=gun(k,td*.5,th*.45,0,.7);up.add(gg);}
  for(const k of byL('H'))up.add(gun(k,hx+.18*s,hy+.1*s,.12*s,.5));
  if(A.hump){const hg=gun('AC10',-.05*s,th+.2*s,tw*.28,1.35);up.add(hg);up.add(bx(.45*s,.3*s,.5*s,Md,-.05*s,th+.12*s,tw*.12));}
  /* propulsores */
  if(d.j>0||A.jets){for(const sg of [-1,1]){const j=new THREE.Mesh(CYLG,Mk);j.scale.set(.07*s,.3*s,.07*s);j.position.set(-td*.55,th*.4,sg*tw*.3);up.add(j);}}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;}});
  if(u.prone||wreck){body.rotation.z=-Math.PI/2;body.position.y=.34*s;}
  g.userData={torso:up,s,h:(Lh+th+.4*s)};
  return g;
}
function veh3(u,base,wreck){
  const d=u.d,t=d.t,mv=d.mv,s=.8+t/100*.35,M=m3(wreck?'#26231f':base),Md=m3(wreck?'#1c1a17':shadeC(base,-.4)),Ml=m3(wreck?'#33302b':shadeC(base,.2)),Mk=m3('#15181e');
  const g=new THREE.Group(),W=.9*s,L=1.35*s;
  if(mv==='tr'){for(const sg of [-1,1]){g.add(bx(L*1.05,.26*s,.24*s,Mk,0,.16*s,sg*(W/2+.1*s)));g.add(bx(L*.96,.1*s,.2*s,m3('#2d323c'),0,.3*s,sg*(W/2+.1*s)));}g.add(bx(L,.3*s,W,M,0,.36*s,0));g.add(bx(L*.82,.12*s,W*.85,Ml,.04*s,.54*s,0));}
  else if(mv==='hv'){g.add(bx(L*1.1,.12*s,W*1.25,Md,0,.1*s,0));g.add(bx(L*.95,.28*s,W,M,0,.28*s,0));g.add(bx(.3*s,.1*s,W*.9,Ml,L*.45,.42*s,0));}
  else{for(const sg of [-1,1])for(const xx of [-.45,0,.45]){const w=new THREE.Mesh(CYLG,Mk);w.rotation.x=Math.PI/2;w.scale.set(.17*s,.12*s,.17*s);w.position.set(xx*L,.17*s,sg*(W/2+.05*s));g.add(w);}g.add(bx(L,.32*s,W,M,0,.34*s,0));}
  const tu=new THREE.Group();tu.position.set(-.05*s,.62*s,0);tu.add(bx(.55*s,.24*s,.5*s,Ml,0,0,0));
  for(const [k,l] of d.wp){if(l==='F')continue;const c=wcat3(k);if(c==='m')tu.add(bx(.3*s,.2*s,.3*s,Md,-.1*s,.2*s,.2*s));else tu.add(mBar(c==='b'?.06*s:.04*s,(c==='b'?.7:.45)*s,Mk,.25*s,.02*s,0));}
  g.add(tu);for(const [k,l] of d.wp){if(l==='F')g.add(mBar(.03*s,.3*s,Mk,L/2-.1*s,.42*s,.15*s));}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={s,h:1.2*s,torso:tu};return g;
}
const INF3PPL=['people_f_rifle_2','people_m_pistol_1','people_m_pistol_2','people_m_pistol_3'];
function inf3(u,base,wreck){
  const g=new THREE.Group(),n0=u.d.n0,cnt=Math.max(1,Math.min(7,Math.ceil(7*u.n/n0))),M=m3(base),Md=m3(shadeC(base,-.5)),sk=m3('#d8b08c');
  let sd=(u.id*9301+49297)%233280;const rd=()=>(sd=(sd*9301+49297)%233280)/233280;
  for(let i=0;i<cnt;i++){const a=rd()*6.28,r=Math.sqrt(rd())*.55,x=Math.cos(a)*r,z=Math.sin(a)*r,tr=new THREE.Group();
    const pm=(typeof fc3Model==='function')?fc3Model(INF3PPL[Math.floor(rd()*INF3PPL.length)],{h:u.d.hard?.78:.62}):null;
    if(pm)tr.add(pm);else tr.add(bx(.16,.3,.14,M,0,.3,0),sph(.07,sk,0,.5,0),sph(.08,Md,0,.53,0,1,.6,1),bx(.1,.1,.05,Md,-.1,.34,0),bx(.34,.05,.05,m3('#1a1d22'),.18,.34,.07));
    tr.position.set(x,wreck?.05:0,z);tr.rotation.y=rd()*6;if(wreck)tr.rotation.z=1.5;g.add(tr);}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});g.userData={s:1,h:.7,torso:null};return g;
}
function unit3(u,base,wreck){return u.kind==='veh'?veh3(u,base,wreck):u.kind==='inf'?inf3(u,base,wreck):mech3(u,base,wreck);}
